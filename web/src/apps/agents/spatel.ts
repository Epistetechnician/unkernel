// SPDX-License-Identifier: MIT
// spatel — Shaan Patel's live model + harness CLI inside shaanOS.
// Connects over AF_VSOCK (CID 2, port 1042) to the browser host's WebSocket
// bridge (wss://term.shaan4d.xyz/ws) so it works without needing a Wisp proxy.
import type { TerminalApp } from "../types.ts";

const SPATEL_CLI = `#!/usr/bin/env python3
import json
import os
import select
import shutil
import signal
import socket
import sys
import time

VSOCK_CID_HOST = 2
VSOCK_PORT = 1042

GOLD = "\\x1b[38;2;223;208;178m"
CYAN = "\\x1b[38;2;132;204;224m"
MUTED = "\\x1b[38;2;138;134;126m"
CORAL = "\\x1b[38;2;226;125;114m"
RESET = "\\x1b[0m"
BOLD = "\\x1b[1m"
PROMPT = f"{GOLD}{BOLD}spatel{RESET} {CYAN}❯{RESET} "


def send_json(sock: socket.socket, payload: dict) -> None:
    data = (json.dumps(payload) + "\\n").encode("utf-8")
    view = memoryview(data)
    while view:
        try:
            sent = sock.send(view)
            if sent <= 0:
                raise BrokenPipeError("vsock closed")
            view = view[sent:]
        except BlockingIOError:
            select.select([], [sock], [], 0.2)


def send_resize(sock: socket.socket) -> None:
    try:
        cols, rows = shutil.get_terminal_size((96, 28))
        send_json(sock, {"type": "resize", "cols": cols, "rows": rows})
    except Exception:
        pass


def main() -> int:
    one_shot = " ".join(sys.argv[1:]).strip()
    is_tty = sys.stdin.isatty() and sys.stdout.isatty()

    try:
        sock = socket.socket(socket.AF_VSOCK, socket.SOCK_STREAM)
        sock.connect((VSOCK_CID_HOST, VSOCK_PORT))
    except Exception as e:
        sys.stderr.write(f"{CORAL}spatel:{RESET} could not open host vsock bridge ({e})\\n")
        return 1

    sock.setblocking(False)
    send_resize(sock)

    busy = False
    saw_busy = False
    prompt_visible = False
    needs_prompt = False
    banner_received = False
    one_shot_sent = False
    one_shot_got_output = False
    last_output_at = 0.0
    got_suggestions_at = 0.0
    connected_at = time.monotonic()
    exit_code = 0
    should_exit = False
    pending_interrupt = False
    pending_resize = False

    def clear_prompt() -> None:
        nonlocal prompt_visible
        if prompt_visible:
            sys.stdout.write("\\r\\x1b[2K")
            sys.stdout.flush()
            prompt_visible = False

    def show_prompt() -> None:
        nonlocal prompt_visible, needs_prompt
        if one_shot or not is_tty or busy or prompt_visible:
            return
        sys.stdout.write(PROMPT)
        sys.stdout.flush()
        prompt_visible = True
        needs_prompt = False

    def on_sigint(_signum, _frame) -> None:
        nonlocal pending_interrupt, should_exit
        if busy and not one_shot:
            pending_interrupt = True
        else:
            should_exit = True

    def on_sigwinch(_signum, _frame) -> None:
        nonlocal pending_resize
        pending_resize = True

    signal.signal(signal.SIGINT, on_sigint)
    if hasattr(signal, "SIGWINCH"):
        signal.signal(signal.SIGWINCH, on_sigwinch)

    if not one_shot and is_tty:
        sys.stdout.write(f"{MUTED}connecting to spatel harness…{RESET}")
        sys.stdout.flush()
        prompt_visible = True

    sock_buf = b""
    stdin_buf = b""
    stdin_fd = sys.stdin.fileno()

    try:
        while not should_exit:
            now = time.monotonic()

            if pending_resize:
                pending_resize = False
                send_resize(sock)

            if pending_interrupt:
                pending_interrupt = False
                try:
                    send_json(sock, {"type": "interrupt"})
                except Exception:
                    break

            # In one-shot mode, wait briefly for server's initial banner before sending query
            if one_shot and not one_shot_sent and (banner_received or (now - connected_at) > 1.2):
                send_json(sock, {"type": "input", "line": one_shot})
                one_shot_sent = True

            # Show prompt once server output has settled
            if not one_shot and needs_prompt and not busy and (now - last_output_at) >= 0.09:
                show_prompt()

            # In one-shot mode, exit cleanly once output finishes
            if one_shot and one_shot_sent and not busy:
                if saw_busy and got_suggestions_at > 0 and (now - last_output_at) >= 0.12:
                    break
                if saw_busy and (now - last_output_at) >= 0.65:
                    break
                if one_shot_got_output and got_suggestions_at > 0 and (now - last_output_at) >= 0.12:
                    break
                if one_shot_got_output and (now - last_output_at) >= 0.55:
                    break

            rlist = [sock] if one_shot else [sock, stdin_fd]
            try:
                readable, _, _ = select.select(rlist, [], [], 0.08)
            except InterruptedError:
                continue

            if sock in readable:
                try:
                    chunk = sock.recv(8192)
                except BlockingIOError:
                    chunk = b""
                if not chunk:
                    break
                sock_buf += chunk
                while b"\\n" in sock_buf:
                    raw_line, sock_buf = sock_buf.split(b"\\n", 1)
                    text = raw_line.decode("utf-8", errors="replace").strip()
                    if not text:
                        continue
                    try:
                        msg = json.loads(text)
                    except Exception:
                        clear_prompt()
                        sys.stdout.write(text + "\\n")
                        sys.stdout.flush()
                        last_output_at = time.monotonic()
                        needs_prompt = True
                        continue

                    kind = msg.get("type")
                    if kind == "ansi":
                        data = msg.get("data", "")
                        if not isinstance(data, str):
                            continue
                        if not banner_received and "SPATEL // VM ETHER HARNESS" in data:
                            banner_received = True
                            if one_shot:
                                continue
                        if one_shot and not one_shot_sent:
                            continue
                        clear_prompt()
                        sys.stdout.write(data)
                        sys.stdout.flush()
                        last_output_at = time.monotonic()
                        if one_shot_sent:
                            one_shot_got_output = True
                        else:
                            needs_prompt = True
                    elif kind == "clear":
                        if not one_shot:
                            clear_prompt()
                            sys.stdout.write("\\x1b[2J\\x1b[H")
                            sys.stdout.flush()
                            last_output_at = time.monotonic()
                            needs_prompt = True
                    elif kind == "busy":
                        active = bool(msg.get("active", msg.get("busy", False)))
                        busy = active
                        if active:
                            saw_busy = True
                            clear_prompt()
                        else:
                            last_output_at = time.monotonic()
                            needs_prompt = True
                    elif kind == "suggestions":
                        banner_received = True
                        if one_shot_sent:
                            got_suggestions_at = time.monotonic()
                            last_output_at = max(last_output_at, got_suggestions_at)
                        elif not busy:
                            show_prompt()
                    elif kind == "portal":
                        world = msg.get("world", "")
                        if world:
                            clear_prompt()
                            sys.stdout.write(
                                f"{MUTED}portal:{RESET} {CYAN}{world}{RESET} "
                                f"{MUTED}(open 3D portal at https://shaan4d.xyz/?run=travel+{world}){RESET}\\n"
                            )
                            sys.stdout.flush()
                            last_output_at = time.monotonic()
                            needs_prompt = True
                    elif kind == "error":
                        clear_prompt()
                        sys.stderr.write(f"{CORAL}spatel:{RESET} {msg.get('message', 'connection error')}\\n")
                        sys.stderr.flush()
                        exit_code = 1
                        should_exit = True
                        break

            if not one_shot and not should_exit and stdin_fd in readable:
                try:
                    data = os.read(stdin_fd, 4096)
                except BlockingIOError:
                    continue
                if not data:
                    if is_tty:
                        sys.stdout.write("\\n")
                        sys.stdout.flush()
                    break
                stdin_buf += data
                while b"\\n" in stdin_buf:
                    raw_in, stdin_buf = stdin_buf.split(b"\\n", 1)
                    line = raw_in.decode("utf-8", errors="replace").rstrip("\\r").strip()
                    prompt_visible = False
                    if not line:
                        show_prompt()
                        continue
                    if line.lower() in ("exit", "quit", ":q"):
                        should_exit = True
                        break
                    got_suggestions_at = 0.0
                    send_json(sock, {"type": "input", "line": line})
                    last_output_at = time.monotonic()
    except KeyboardInterrupt:
        pass
    finally:
        if should_exit and is_tty and not one_shot and prompt_visible:
            sys.stdout.write("\\n")
            sys.stdout.flush()
        try:
            sock.close()
        except Exception:
            pass
    return exit_code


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

Everything you change in this Linux 7.3.8+ environment persists in your
browser via OPFS (or IndexedDB fallback). Install any package with \`apt\`
(Debian) or \`apk\` (Alpine).

Open the **shaan4d** folder in the Launcher or Dock for:
- **shaanOS Lab** (\`shaan-lab\`) — identity card, system telemetry & repo stack
- **Epistemic Ledger** (\`shaan-ledger\`) — 3-seed wins, honest nulls, retractions & challenges
- **Research Studies** (\`shaan-studies\`) — 17 monographs with scope ceilings
- **Essays** (\`shaan-essays\`) — 19 essays (AI assurance, crypto, markets, commons)
- **Statebook Markets** (\`shaan-markets\`) — dual-venue Polymarket/Kalshi & tamper demo
- **Kerr & Lorenz** (\`shaan-viz\`) — live ASCII physics visualizer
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
