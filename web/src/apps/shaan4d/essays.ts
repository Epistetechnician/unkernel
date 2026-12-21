// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Interactive terminal library of Shaan Patel's 19 essays from shaan4d.xyz.
import type { TerminalApp } from "../types.ts";
import { ESSAYS_DATA } from "./data.ts";

const JSON_STR = JSON.stringify(ESSAYS_DATA);

const SCRIPT = `#!/usr/bin/env python3
import json
import textwrap

ESSAYS = json.loads(${JSON.stringify(JSON_STR)})

GOLD = "\\x1b[38;2;223;208;178m"
STEEL = "\\x1b[38;2;118;166;196m"
SAGE = "\\x1b[38;2;126;214;168m"
AMBER = "\\x1b[38;2;232;180;104m"
MUTED = "\\x1b[38;2;142;138;130m"
DIM = "\\x1b[38;2;92;90;84m"
BOLD = "\\x1b[1m"
RST = "\\x1b[0m"

COL = {"ai": STEEL, "crypto": GOLD, "markets": AMBER, "commons": SAGE}

def wrap(p: str, t: str, w: int = 86) -> None:
    for i, ln in enumerate(textwrap.wrap(t, width=w - len(p))):
        print(f"{p if i == 0 else ' ' * len(p)}{ln}")

def render(items, topic: str, q: str) -> None:
    print("\\x1b[2J\\x1b[H", end="")
    print(f"{GOLD}{BOLD}  ESSAYS & FIELD NOTES{RST}  {DIM}│{RST}  {MUTED}{topic.upper()} ({len(items)}){RST}" + (f"  {STEEL}/{q}{RST}" if q else ""))
    print(f"{DIM}  {'─' * 82}{RST}")
    for i, e in enumerate(items, 1):
        c = COL.get(e["topic"], MUTED)
        print(f"  {GOLD}{i:>2}{RST} {c}[{e['topic']:^7}]{RST} {DIM}{e['date']:<10}{RST} {BOLD}{e['title']}{RST} {DIM}({e['read']}){RST}")
    print(f"\\n{DIM}  [a] all  [ai] [cr]ypto  [mk]ets  [cm]mons  [/<word>] search  [#] read  [q] quit{RST}")

def main() -> None:
    topic = "all"
    q = ""
    tmap = {"a": "all", "ai": "ai", "cr": "crypto", "crypto": "crypto", "mk": "markets", "markets": "markets", "cm": "commons", "commons": "commons"}
    while True:
        items = [e for e in ESSAYS if (topic == "all" or e["topic"] == topic) and (not q or q in (e["title"] + " " + e["lead"]).lower())]
        render(items, topic, q)
        try:
            cmd = input(f"\\n{GOLD}essays ❯{RST} ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        lo = cmd.lower()
        if lo in ("q", "quit", "exit"):
            break
        if lo in tmap:
            topic = tmap[lo]
        elif cmd.startswith("/"):
            q = cmd[1:].strip().lower()
        elif cmd == "r":
            topic, q = "all", ""
        elif cmd.isdigit() and 1 <= int(cmd) <= len(items):
            e = items[int(cmd) - 1]
            c = COL.get(e["topic"], MUTED)
            print("\\x1b[2J\\x1b[H", end="")
            print(f"  {c}{e['topic'].upper()}{RST}  {DIM}{e['date']} · {e['read']} read{RST}\\n")
            print(f"  {BOLD}{e['title']}{RST}\\n")
            wrap("  ", e["lead"], 78)
            print(f"\\n  {STEEL}Read full essay:{RST} https://shaan4d.xyz/#/writing/{e['slug']}")
            input(f"\\n{DIM}  Press Enter to return…{RST}")

if __name__ == "__main__":
    main()
`;

export default {
	id: "shaan-essays",
	title: "Essays",
	desc: "19 essays across Epistemic Engineering, Ghost States, Statebooks & Public Goods",
	icon: { svg: '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/>' },
	colors: ["#c8b99b", "#1e1b16"],
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/shaan-essays": { content: SCRIPT, mode: 0o755 },
	},
	commands: ["shaan-essays"],
} satisfies TerminalApp;
