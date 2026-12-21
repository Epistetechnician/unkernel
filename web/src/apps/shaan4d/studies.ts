// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Interactive browser for Shaan Patel's 17 research monographs.
import type { TerminalApp } from "../types.ts";
import { STUDIES_DATA } from "./data.ts";

const JSON_STR = JSON.stringify(STUDIES_DATA);

const SCRIPT = `#!/usr/bin/env python3
import json
import textwrap

STUDIES = json.loads(${JSON.stringify(JSON_STR)})

GOLD = "\\x1b[38;2;223;208;178m"
STEEL = "\\x1b[38;2;118;166;196m"
SAGE = "\\x1b[38;2;126;214;168m"
AMBER = "\\x1b[38;2;232;180;104m"
MUTED = "\\x1b[38;2;142;138;130m"
DIM = "\\x1b[38;2;92;90;84m"
BOLD = "\\x1b[1m"
RST = "\\x1b[0m"

PILLAR_COL = {
    "Security & PQC": "\\x1b[38;2;226;125;114m",
    "Scalability": SAGE,
    "ML Research": STEEL,
    "Decentralization": GOLD,
    "Humanities": AMBER,
}

def wrap(p: str, t: str, w: int = 86) -> None:
    for i, ln in enumerate(textwrap.wrap(t, width=w - len(p))):
        print(f"{p if i == 0 else ' ' * len(p)}{ln}")

def render(items, q: str) -> None:
    print("\\x1b[2J\\x1b[H", end="")
    tag = f"  filter: {q}" if q else ""
    print(f"{GOLD}{BOLD}  RESEARCH MONOGRAPHS{RST}  {DIM}│{RST}  {MUTED}{len(items)} / {len(STUDIES)} studies{RST}{STEEL}{tag}{RST}")
    print(f"{DIM}  {'─' * 82}{RST}")
    for i, s in enumerate(items, 1):
        pc = PILLAR_COL.get(s["pillar"], MUTED)
        print(f"  {GOLD}{i:>2}{RST} {pc}[{s['pillar']:^16}]{RST} {BOLD}{s['title']}{RST}")
    print(f"\\n{DIM}  [#] read monograph  [/<word>] search  [r] reset  [q] quit{RST}")

def inspect(s) -> None:
    pc = PILLAR_COL.get(s["pillar"], MUTED)
    print("\\x1b[2J\\x1b[H", end="")
    print(f"  {pc}{s['pillar']}{RST}  {DIM}·  shaan4d.xyz/#/research/{s['slug']}{RST}\\n")
    print(f"  {BOLD}{s['title']}{RST}\\n")
    print(f"  {SAGE}WHAT HELD{RST}")
    wrap("    ", s["finding"])
    print(f"\\n  {AMBER}HONEST CEILING{RST}")
    wrap("    ", s["limit"])
    print(f"\\n  {STEEL}URL{RST}  https://shaan4d.xyz/#/research/{s['slug']}")
    input(f"\\n{DIM}  Press Enter to return…{RST}")

def main() -> None:
    q = ""
    while True:
        items = [s for s in STUDIES if not q or q in (s["title"] + " " + s["pillar"] + " " + s["finding"]).lower()]
        render(items, q)
        try:
            cmd = input(f"\\n{GOLD}studies ❯{RST} ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if cmd.lower() in ("q", "quit", "exit"):
            break
        if cmd.lower() == "r":
            q = ""
        elif cmd.startswith("/"):
            q = cmd[1:].strip().lower()
        elif cmd.isdigit():
            i = int(cmd)
            if 1 <= i <= len(items):
                inspect(items[i - 1])

if __name__ == "__main__":
    main()
`;

export default {
	id: "shaan-studies",
	title: "Research Studies",
	desc: "17 monographs across PQC, continual learning, holdout pricing & Mount Kailash",
	icon: { svg: '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>' },
	colors: ["#dfd0b2", "#2b2418"],
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/shaan-studies": { content: SCRIPT, mode: 0o755 },
	},
	commands: ["shaan-studies"],
} satisfies TerminalApp;
