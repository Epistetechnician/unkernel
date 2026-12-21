// SPDX-License-Identifier: MIT
// Host-side AF_VSOCK -> WebSocket bridge for `spatel` inside shaanOS.
// Avoids relying on unkernel.dev's origin-locked Wisp proxy: the browser
// opens wss://term.shaan4d.xyz/ws directly and pipes newline-delimited
// JSON messages to/from guest connections on vsock port 1042.
import type { Vsock } from "./sdk.ts";

export const SPATEL_VSOCK_PORT = 1042;
const SPATEL_WS_URLS = [
	"wss://term.shaan4d.xyz/ws",
	"wss://raspberrypi.taila980b4.ts.net/spatel-terminal",
] as const;

/** Normalize guest->server JSON (including legacy `type: "cmd"` -> `"input"` for cached profiles). */
function normalizeOutgoing(line: string): string {
	try {
		const parsed = JSON.parse(line) as Record<string, unknown>;
		if (parsed && typeof parsed === "object" && parsed.type === "cmd") {
			return JSON.stringify({ ...parsed, type: "input" });
		}
	} catch {
		return JSON.stringify({ type: "input", line });
	}
	return line;
}

export function serveSpatelBridge(vsock: Vsock, opts?: { log?: (m: string) => void }): { close(): void } {
	const listener = vsock.listen(SPATEL_VSOCK_PORT, (conn) => {
		const writer = conn.writable.getWriter();
		const reader = conn.readable.getReader();
		const dec = new TextDecoder();
		const pending: string[] = [];
		let ws: WebSocket | undefined;
		let closed = false;
		let urlIdx = 0;

		const shutdown = () => {
			if (closed) return;
			closed = true;
			try { ws?.close(); } catch { /* ignore */ }
			try { reader.cancel(); } catch { /* ignore */ }
			try { writer.close(); } catch { /* ignore */ }
			conn.close();
		};

		const connect = (): WebSocket | undefined => {
			if (closed) return undefined;
			const url = SPATEL_WS_URLS[urlIdx]!;
			const sock = new WebSocket(url);
			ws = sock;
			let opened = false;

			sock.addEventListener("open", () => {
				if (closed || ws !== sock) { sock.close(); return; }
				opened = true;
				while (pending.length) {
					sock.send(pending.shift()!);
				}
			});

			sock.addEventListener("message", (ev) => {
				if (closed || ws !== sock) return;
				const data = typeof ev.data === "string" ? ev.data : "";
				if (!data) return;
				void writer.write(`${data}\n`).catch(shutdown);
			});

			sock.addEventListener("error", () => {
				if (closed || ws !== sock) return;
				if (!opened && urlIdx + 1 < SPATEL_WS_URLS.length) {
					urlIdx++;
					try { sock.close(); } catch { /* ignore */ }
					ws = connect();
					return;
				}
				opts?.log?.(`spatel-bridge: WebSocket error on ${url} (check SPATEL_ALLOWED_ORIGINS on RPi5)`);
				void writer
					.write(`${JSON.stringify({ type: "error", message: `WebSocket connection to ${url} failed` })}\n`)
					.catch(() => {})
					.finally(shutdown);
			});

			sock.addEventListener("close", () => {
				if (closed || ws !== sock) return;
				if (!opened && urlIdx + 1 < SPATEL_WS_URLS.length) {
					urlIdx++;
					ws = connect();
					return;
				}
				shutdown();
			});

			return sock;
		};

		ws = connect();

		void (async () => {
			let buf = "";
			try {
				while (!closed) {
					const { done, value } = await reader.read();
					if (done) break;
					buf += dec.decode(value, { stream: true });
					let nl: number;
					while ((nl = buf.indexOf("\n")) !== -1) {
						const raw = buf.slice(0, nl).trim();
						buf = buf.slice(nl + 1);
						if (!raw) continue;
						const line = normalizeOutgoing(raw);
						if (ws && ws.readyState === WebSocket.OPEN) ws.send(line);
						else pending.push(line);
					}
				}
			} catch { /* guest closed */ }
			finally { shutdown(); }
		})();
	});

	return { close: () => listener.close() };
}
