// SPDX-License-Identifier: MIT
// spatel — Shaan Patel's live model + harness CLI inside shaanOS.
// Connects from the in-browser Linux guest to the Raspberry Pi 5 WebSocket
// harness (wss://term.shaan4d.xyz/ws with Tailscale Funnel failover) using
// pure Python 3 stdlib (zero pip dependencies).
import type { TerminalApp } from "../types.ts";

const SPATEL_CLI = `#!/usr/bin/env python3
import base64
import hashlib
import json
import os
import select
import socket
import ssl
import struct
import sys
import urllib.parse

ENDPOINTS = [
    os.environ.get("SPATEL_WS_URL", "").strip(),
    "wss://term.shaan4d.xyz/ws",
    "wss://raspberrypi.taila980b4.ts.net/spatel-terminal",
]
ENDPOINTS = [u for u in ENDPOINTS if u]

GOLD = "\\x1b[38;2;223;208;178m"
MUTED = "\\x1b[38;2;138;134;126m"
CORAL = "\\x1b[38;2;226;125;114m"
RESET = "\\x1b[0m"
BOLD = "\\x1b[1m"


class SimpleWS:
    def __init__(self, url: str, origin: str = "https://shaan4d.xyz", timeout: float = 8.0):
        parsed = urllib.parse.urlparse(url)
        self.host = parsed.hostname or ""
        self.port = parsed.port or (443 if parsed.scheme == "wss" else 80)
        self.path = (parsed.path or "/") + (f"?{parsed.query}" if parsed.query else "")
        raw = socket.create_connection((self.host, self.port), timeout=timeout)
        if parsed.scheme == "wss":
            ctx = ssl.create_default_context()
            self.sock = ctx.wrap_socket(raw, server_hostname=self.host)
        else:
            self.sock = raw
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET {self.path} HTTP/1.1\\r\\n"
            f"Host: {self.host}\\r\\n"
            f"Upgrade: websocket\\r\\n"
            f"Connection: Upgrade\\r\\n"
            f"Sec-WebSocket-Key: {key}\\r\\n"
            f"Sec-WebSocket-Version: 13\\r\\n"
            f"Origin: {origin}\\r\\n\\r\\n"
        )
        self.sock.sendall(req.encode())
        resp = b""
        while b"\\r\\n\\r\\n" not in resp:
            chunk = self.sock.recv(1024)
            if not chunk:
                raise ConnectionError("WebSocket handshake closed")
            resp += chunk
        if b"101" not in resp.split(b"\\r\\n", 1)[0]:
            raise ConnectionError(f"Handshake rejected: {resp.split(b'\\r\\n', 1)[0].decode(errors='replace')}")
        self.buf = resp.split(b"\\r\\n\\r\\n", 1)[1]

    def _read_exact(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise EOFError("Connection closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def recv(self) -> tuple[int, bytes]:
        b1, b2 = self._read_exact(2)
        opcode = b1 & 0x0F
        masked = (b2 & 0x80) != 0
        length = b2 & 0x7F
        if length == 126:
            length = struct.unpack("!H", self._read_exact(2))[0]
        elif length == 127:
            length = struct.unpack("!Q", self._read_exact(8))[0]
        mask = self._read_exact(4) if masked else b""
        payload = self._read_exact(length)
        if masked:
            payload = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        if opcode == 0x9:  # ping -> pong
            self.send_frame(0xA, payload)
            return self.recv()
        return opcode, payload

    def send_frame(self, opcode: int, payload: bytes) -> None:
        mask = os.urandom(4)
        header = bytearray([0x80 | opcode])
        n = len(payload)
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", n))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", n))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def send_text(self, text: str) -> None:
        self.send_frame(0x1, text.encode("utf-8"))

    def close(self) -> None:
        try:
            self.send_frame(0x8, b"")
            self.sock.close()
        except Exception:
            pass


def connect() -> SimpleWS:
    last_err = None
    for url in ENDPOINTS:
        try:
            return SimpleWS(url)
        except Exception as e:
            last_err = e
    raise RuntimeError(f"Could not connect to spatel harness ({last_err})")


def handle_event(raw: str) -> bool:
    try:
        msg = json.loads(raw)
    except Exception:
        sys.stdout.write(raw)
        sys.stdout.flush()
        return False
    kind = msg.get("type")
    if kind == "ansi":
        sys.stdout.write(msg.get("data", ""))
        sys.stdout.flush()
    elif kind == "clear":
        sys.stdout.write("\\x1b[2J\\x1b[H")
        sys.stdout.flush()
    elif kind == "busy" and not msg.get("busy", False):
        return True
    return False


def main() -> int:
    one_shot = " ".join(sys.argv[1:]).strip()
    try:
        ws = connect()
    except Exception as e:
        sys.stderr.write(f"{CORAL}spatel:{RESET} {e}\\n")
        return 1

    ws.sock.setblocking(False)
    if one_shot:
        ws.send_text(json.dumps({"type": "cmd", "line": one_shot}))
    else:
        sys.stdout.write(f"{GOLD}{BOLD}spatel{RESET} {MUTED}connected to shaan4d.xyz harness — type 'help' or 'exit'{RESET}\\n")
        sys.stdout.flush()

    try:
        while True:
            rlist = [ws.sock] if one_shot else [ws.sock, sys.stdin]
            readable, _, _ = select.select(rlist, [], [], 0.25)
            if ws.sock in readable:
                ws.sock.setblocking(True)
                try:
                    op, payload = ws.recv()
                except EOFError:
                    break
                finally:
                    ws.sock.setblocking(False)
                if op == 0x8:
                    break
                if op == 0x1:
                    done = handle_event(payload.decode("utf-8", errors="replace"))
                    if one_shot and done:
                        break
            if not one_shot and sys.stdin in readable:
                line = sys.stdin.readline()
                if not line or line.strip() in ("exit", "quit"):
                    break
                ws.send_text(json.dumps({"type": "cmd", "line": line.rstrip("\\r\\n")}))
    except KeyboardInterrupt:
        pass
    finally:
        ws.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
`;

const SHAAN_README = `# shaanOS (shaan4d.xyz)

Welcome to Shaan Patel's browser-powered Linux environment, running a real
Linux 7.x kernel in WebAssembly (unkernel).

## Quick commands
- \`spatel\`                — interactive chat with Shaan's fine-tuned model + harness
- \`spatel "who is shaan?"\` — one-shot query to the Raspberry Pi 5 harness
- \`spatel search kailas\`   — BM25 search across essays & research claims
- \`spatel verify arc-membrane\` — live SHA-256 + Ed25519 manifest verification

Everything you change in this Linux environment persists in your browser's
IndexedDB. Install any package with \`apt\` (Debian) or \`apk\` (Alpine).
`;

export default {
	id: "spatel",
	title: "spatel AI",
	desc: "Chat with Shaan's live model + harness (shaanpatel-cv-pico on RPi5)",
	icon: { svg: '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 17l5-5-5-5M11 19h9"/>' },
	colors: ["#dfd0b2", "#262118"],
	needs: { net: true },
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/spatel": { content: SPATEL_CLI, mode: 0o755 },
		"~/shaan4d/README.md": SHAAN_README,
	},
	commands: [
		"spatel",
	],
} satisfies TerminalApp;
