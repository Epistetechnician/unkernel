// SPDX-License-Identifier: MIT
// spatel — Shaan Patel's live model + harness CLI inside shaanOS.
// Connects over AF_VSOCK (CID 2, port 1042) to the browser host's WebSocket
// bridge (wss://term.shaan4d.xyz/ws) so it works without needing a Wisp proxy.
import type { TerminalApp } from "../types.ts";

const SPATEL_CLI = `#!/usr/bin/env python3
import json
import select
import socket
import sys

VSOCK_CID_HOST = 2
VSOCK_PORT = 1042

GOLD = "\\x1b[38;2;223;208;178m"
MUTED = "\\x1b[38;2;138;134;126m"
CORAL = "\\x1b[38;2;226;125;114m"
RESET = "\\x1b[0m"
BOLD = "\\x1b[1m"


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
    elif kind == "error":
        sys.stderr.write(f"{CORAL}spatel:{RESET} {msg.get('message', 'connection error')}\\n")
        sys.stderr.flush()
        return True
    elif kind == "busy" and not msg.get("busy", False):
        return True
    return False


def main() -> int:
    one_shot = " ".join(sys.argv[1:]).strip()
    try:
        sock = socket.socket(socket.AF_VSOCK, socket.SOCK_STREAM)
        sock.connect((VSOCK_CID_HOST, VSOCK_PORT))
    except Exception as e:
        sys.stderr.write(f"{CORAL}spatel:{RESET} could not open host vsock bridge ({e})\\n")
        return 1

    sock.setblocking(False)
    if one_shot:
        sock.sendall((json.dumps({"type": "cmd", "line": one_shot}) + "\\n").encode("utf-8"))
    else:
        sys.stdout.write(f"{GOLD}{BOLD}spatel{RESET} {MUTED}connected via shaanOS bridge — type 'help' or 'exit'{RESET}\\n")
        sys.stdout.flush()

    buf = b""
    try:
        while True:
            rlist = [sock] if one_shot else [sock, sys.stdin]
            readable, _, _ = select.select(rlist, [], [], 0.25)
            if sock in readable:
                try:
                    chunk = sock.recv(4096)
                except BlockingIOError:
                    chunk = b""
                if not chunk:
                    break
                buf += chunk
                while b"\\n" in buf:
                    raw_line, buf = buf.split(b"\\n", 1)
                    line = raw_line.decode("utf-8", errors="replace").strip()
                    if not line:
                        continue
                    done = handle_event(line)
                    if one_shot and done:
                        return 0
            if not one_shot and sys.stdin in readable:
                line = sys.stdin.readline()
                if not line or line.strip() in ("exit", "quit"):
                    break
                payload = json.dumps({"type": "cmd", "line": line.rstrip("\\r\\n")}) + "\\n"
                sock.sendall(payload.encode("utf-8"))
    except KeyboardInterrupt:
        pass
    finally:
        sock.close()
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
