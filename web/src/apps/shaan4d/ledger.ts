// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Epistemic Ledger & Open Challenges interactive terminal browser for shaanOS.
import type { TerminalApp } from "../types.ts";
import { CHALLENGES_DATA, LEDGER_DATA } from "./data.ts";

const LEDGER_JSON = JSON.stringify({ entries: LEDGER_DATA, challenges: CHALLENGES_DATA });

const SCRIPT = `#!/usr/bin/env python3
import json
import sys
import textwrap
import urllib.request

DATA = json.loads(${JSON.stringify(LEDGER_JSON)})

GOLD = "\\x1b[38;2;223;208;178m"
STEEL = "\\x1b[38;2;118;166;196m"
SAGE = "\\x1b[38;2;126;214;168m"
AMBER = "\\x1b[38;2;232;180;104m"
CORAL = "\\x1b[38;2;226;125;114m"
MUTED = "\\x1b[38;2;142;138;130m"
DIM = "\\x1b[38;2;92;90;84m"
BOLD = "\\x1b[1m"
RST = "\\x1b[0m"

BADGE = {
    "three-seed": (SAGE, "3-SEED"),
    "verified": (STEEL, "VERIFY"),
    "demoted": (AMBER, "DEMOTE"),
    "falsified": (CORAL, "FALSIF"),
    "retracted": (CORAL, "RETRACT"),
}

def wrap(prefix: str, text: str, width: int = 86) -> None:
    lines = textwrap.wrap(text, width=width - len(prefix))
    for i, ln in enumerate(lines):
        print(f"{prefix if i == 0 else ' ' * len(prefix)}{ln}")

def header(tab: str, count: int) -> None:
    print("\\x1b[2J\\x1b[H", end="")
    print(f"{GOLD}{BOLD}  EPISTEMIC LEDGER{RST}  {DIM}│{RST}  {MUTED}shaan4d.xyz{RST}  {DIM}│{RST}  {GOLD}{tab}{RST} {DIM}({count}){RST}")
    print(f"{DIM}  {'─' * 82}{RST}")

def list_entries(entries, tab: str) -> None:
    header(tab, len(entries))
    for idx, e in enumerate(entries, 1):
        col, b = BADGE.get(e["status"], (MUTED, e["status"].upper()))
        dig = f" {DIM}[{e['digest']}]{RST}" if e.get("digest") else ""
        print(f"  {GOLD}{idx:>2}{RST} {col}[{b:^7}]{RST} {DIM}{e['date']}{RST} {MUTED}{e['repo']}{RST}{dig}")
        wrap("     ", f"{BOLD}{e['title']}{RST}")
    print(f"\\n{DIM}  [a] all  [1] 3-seed  [2] verified  [3] demoted  [4] falsified  [5] retracted{RST}")
    print(f"{DIM}  [c] open challenges  [m] verify live SHA-256 manifest  [#] inspect  [q] quit{RST}")

def show_entry(e) -> None:
    col, b = BADGE.get(e["status"], (MUTED, e["status"].upper()))
    print("\\x1b[2J\\x1b[H", end="")
    print(f"  {col}[{e['statusLabel']}]{RST}  {DIM}{e['date']}  ·  {e['repo']}{RST}")
    if e.get("digest"):
        print(f"  {DIM}receipt digest:{RST} {GOLD}{e['digest']}{RST}")
    print(f"\\n  {BOLD}{e['title']}{RST}\\n")
    print(f"  {SAGE}CLAIM / RESULT{RST}")
    wrap("    ", e["summary"])
    print(f"\\n  {AMBER}SCOPE CEILING / HONEST LIMIT{RST}")
    wrap("    ", e["limit"])
    if e.get("url"):
        print(f"\\n  {STEEL}URL{RST}  {e['url']}")
    input(f"\\n{DIM}  Press Enter to return…{RST}")

def show_challenges() -> None:
    items = DATA["challenges"]
    header("OPEN FALSIFICATION CHALLENGES", len(items))
    for i, c in enumerate(items, 1):
        print(f"  {GOLD}{i}.{RST} {BOLD}{c['title']}{RST}")
        print(f"     {STEEL}{c['area']}{RST} {DIM}· {c['status']}{RST}")
        wrap("     ", f"{MUTED}Claim:{RST} {c['claim']}")
        wrap("     ", f"{AMBER}Break it:{RST} {c['baseline']}")
        print(f"     {DIM}\${RST} {SAGE}{c['command']}{RST}")
        print(f"     {DIM}Artifact: {c['artifact']}{RST}\\n")
    input(f"{DIM}  Press Enter to return…{RST}")

def check_manifest() -> None:
    header("LIVE MANIFEST CHECK", 1)
    url = "https://shaan4d.xyz/viz-data/viz-manifest.json"
    print(f"  Fetching {STEEL}{url}{RST} …\\n")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "shaanOS-ledger/1.0"})
        with urllib.request.urlopen(req, timeout=8) as r:
            body = json.loads(r.read().decode("utf-8"))
        files = body if isinstance(body, list) else body.get("files", body.get("datasets", body))
        if isinstance(files, dict):
            print(f"  {SAGE}OK{RST} fetched {len(files)} manifest keys:")
            for k, v in list(files.items())[:12]:
                h = v.get("sha256", v) if isinstance(v, dict) else str(v)
                print(f"    {GOLD}{k:<32}{RST} {DIM}{str(h)[:20]}…{RST}")
        elif isinstance(files, list):
            print(f"  {SAGE}OK{RST} fetched {len(files)} artifacts")
            for item in files[:10]:
                print(f"    {GOLD}{str(item.get('path', item))[:40]}{RST} {DIM}{str(item.get('sha256', ''))[:16]}{RST}")
        else:
            print(f"  {SAGE}OK{RST} response parsed.")
    except Exception as exc:
        print(f"  {CORAL}offline/unreachable:{RST} {exc}")
        print(f"  {MUTED}Enable networking in Top Bar → Network to verify live receipts.{RST}")
    input(f"\\n{DIM}  Press Enter to return…{RST}")

def main() -> None:
    filt = None
    label = "ALL"
    filter_map = {
        "a": (None, "ALL"),
        "1": ("three-seed", "3-SEED ATTESTED"),
        "2": ("verified", "VERIFIED LIVE"),
        "3": ("demoted", "DEMOTED / 1-SEED"),
        "4": ("falsified", "FALSIFIED"),
        "5": ("retracted", "RETRACTED"),
    }
    while True:
        entries = [e for e in DATA["entries"] if not filt or e["status"] == filt]
        list_entries(entries, label)
        try:
            cmd = input(f"\\n{GOLD}ledger ❯{RST} ").strip().lower()
        except (EOFError, KeyboardInterrupt):
            break
        if cmd in ("q", "quit", "exit"):
            break
        if cmd in filter_map:
            filt, label = filter_map[cmd]
        elif cmd == "c":
            show_challenges()
        elif cmd == "m":
            check_manifest()
        elif cmd.isdigit():
            idx = int(cmd)
            if 1 <= idx <= len(entries):
                show_entry(entries[idx - 1])

if __name__ == "__main__":
    main()
`;

export default {
	id: "shaan-ledger",
	title: "Epistemic Ledger",
	desc: "Verified 3-seed wins, honest nulls, retractions & open falsification challenges",
	icon: { svg: '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4"/>' },
	colors: ["#7ed6a8", "#13261d"],
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/shaan-ledger": { content: SCRIPT, mode: 0o755 },
	},
	commands: ["shaan-ledger"],
} satisfies TerminalApp;
