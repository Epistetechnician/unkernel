// SPDX-License-Identifier: MIT
// Host-side AF_VSOCK -> WebSocket bridge for `spatel` inside shaanOS.
// Avoids relying on unkernel.dev's origin-locked Wisp proxy: the browser
// opens wss://term.shaan4d.xyz/ws directly and pipes newline-delimited
// JSON messages to/from guest connections on vsock port 1042.
import type { Vsock } from "./sdk.ts";

export const SPATEL_VSOCK_PORT = 1042;
const SPATEL_WS_URL = "wss://term.shaan4d.xyz/ws";

export function serveSpatelBridge(vsock: Vsock, opts?: { log?: (m: string) => void }): { close(): void } {
	const listener = vsock.listen(SPATEL_VSOCK_PORT, (conn) => {
		const ws = new WebSocket(SPATEL_WS_URL);
		const writer = conn.writable.getWriter();
		const reader = conn.readable.getReader();
		const dec = new TextDecoder();
		const pending: string[] = [];
		let closed = false;

		const shutdown = () => {
			if (closed) return;
			closed = true;
			try { ws.close(); } catch { /* ignore */ }
			try { reader.cancel(); } catch { /* ignore */ }
			try { writer.close(); } catch { /* ignore */ }
			conn.close();
		};

		ws.addEventListener("open", () => {
			while (pending.length) {
				const msg = pending.shift()!;
				ws.send(msg);
			}
		});

		ws.addEventListener("message", (ev) => {
			if (closed) return;
			const data = typeof ev.data === "string" ? ev.data : "";
			if (!data) return;
			void writer.write(`${data}\n`).catch(shutdown);
		});

		ws.addEventListener("error", () => {
			opts?.log?.("spatel-bridge: WebSocket error (check SPATEL_ALLOWED_ORIGINS on RPi5)");
			void writer.write(`${JSON.stringify({ type: "error", message: "WebSocket connection to wss://term.shaan4d.xyz/ws failed (ensure https://os.shaan4d.xyz is in SPATEL_ALLOWED_ORIGINS on the RPi5)" })}\n`).catch(() => {}).finally(shutdown);
		});

		ws.addEventListener("close", shutdown);

		void (async () => {
			let buf = "";
			try {
				while (!closed) {
					const { done, value } = await reader.read();
					if (done) break;
					buf += dec.decode(value, { stream: true });
					let nl: number;
					while ((nl = buf.indexOf("\n")) !== -1) {
						const line = buf.slice(0, nl).trim();
						buf = buf.slice(nl + 1);
						if (!line) continue;
						if (ws.readyState === WebSocket.OPEN) ws.send(line);
						else if (ws.readyState === WebSocket.CONNECTING) pending.push(line);
					}
				}
			} catch { /* guest closed */ }
			finally { shutdown(); }
		})();
	});

	return { close: () => listener.close() };
}
