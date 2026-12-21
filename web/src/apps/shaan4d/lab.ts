// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// shaanOS Lab Console: fastfetch-style identity banner, repo index & launcher hub.
import type { TerminalApp } from "../types.ts";
import { REPOS_DATA } from "./data.ts";

const JSON_STR = JSON.stringify(REPOS_DATA);

const SCRIPT = `#!/usr/bin/env python3
import json
import os
import platform
import shutil
import subprocess

REPOS = json.loads(${JSON.stringify(JSON_STR)})

GOLD = "\\x1b[38;2;223;208;178m"
STEEL = "\\x1b[38;2;118;166;196m"
SAGE = "\\x1b[38;2;126;214;168m"
MUTED = "\\x1b[38;2;142;138;130m"
DIM = "\\x1b[38;2;92;90;84m"
BOLD = "\\x1b[1m"
RST = "\\x1b[0m"

ART = [
    "     ·:+*#%%*+:·     ",
    "   :+%@@@@@@@@%+:    ",
    "  *@@@*·    ·*@@@*   ",
    " ═@@@═  (  )  ═@@@═  ",
    "  *@@@*·    ·*@@@*   ",
    "   :+%@@@@@@@@%+:    ",
    "     ·:+*#%%*+:·     ",
]

def mem_info() -> str:
    try:
        with open("/proc/meminfo") as f:
            kv = {}
            for ln in f:
                parts = ln.split()
                if len(parts) >= 2:
                    kv[parts[0].rstrip(":")] = int(parts[1])
        tot = kv.get("MemTotal", 0) // 1024
        avail = kv.get("MemAvailable", 0) // 1024
        return f"{tot - avail} / {tot} MiB"
    except Exception:
        return "n/a"

def banner() -> None:
    u = platform.uname()
    cpus = os.cpu_count() or 1
    info = [
        f"{GOLD}{BOLD}shaanOS{RST} {DIM}·{RST} {MUTED}os.shaan4d.xyz{RST}",
        f"{DIM}──────────────────────────────{RST}",
        f"{GOLD}kernel{RST}   {u.system} {u.release} ({u.machine})",
        f"{GOLD}runtime{RST}  unkernel WebAssembly · ABI 7",
        f"{GOLD}cpus{RST}     {cpus} core{'s' if cpus != 1 else ''} · mem {mem_info()}",
        f"{GOLD}theme{RST}    Obsidian Gold (#141414 / #dfd0b2)",
        f"{GOLD}ai{RST}       spatel AI (AF_VSOCK → RPi5)",
    ]
    print("\\x1b[2J\\x1b[H", end="")
    print()
    for i in range(max(len(ART), len(info))):
        a = f"{GOLD}{ART[i]}{RST}" if i < len(ART) else " " * 21
        b = info[i] if i < len(info) else ""
        print(f"  {a}   {b}")
    print(f"\\n{DIM}  {'─' * 78}{RST}")
    print(f"  {BOLD}QUICK LAUNCH{RST}")
    print(f"    {GOLD}[1]{RST} shaan-ledger    {MUTED}Epistemic Ledger, retractions & open challenges{RST}")
    print(f"    {GOLD}[2]{RST} shaan-studies   {MUTED}17 research monographs with honest limits{RST}")
    print(f"    {GOLD}[3]{RST} shaan-essays    {MUTED}19 essays (AI assurance, crypto, markets, commons){RST}")
    print(f"    {GOLD}[4]{RST} shaan-markets   {MUTED}Statebook coherence & live Polymarket/Kalshi{RST}")
    print(f"    {GOLD}[5]{RST} shaan-viz       {MUTED}Kerr Blackhole, Lorenz Attractor, Waves{RST}")
    print(f"    {GOLD}[6]{RST} spatel          {MUTED}Live grounded personal model + harness{RST}")
    print(f"    {GOLD}[r]{RST} repos           {MUTED}Browse active GitHub stack ({len(REPOS)} repos){RST}")
    print(f"    {GOLD}[q]{RST} shell           {MUTED}Drop back to Linux terminal{RST}")

def show_repos() -> None:
    print("\\x1b[2J\\x1b[H", end="")
    print(f"{GOLD}{BOLD}  EPISTETECHNICIAN REPOSITORY STACK{RST}  {DIM}│{RST}  {MUTED}github.com/Epistetechnician{RST}")
    print(f"{DIM}  {'─' * 78}{RST}\\n")
    for r in REPOS:
        vis = f"{SAGE}pub {RST}" if r["visibility"] == "public" else f"{DIM}priv{RST}"
        print(f"  {vis} {GOLD}{BOLD}{r['name']:<34}{RST} {MUTED}{r['desc']}{RST}")
    input(f"\\n{DIM}  Press Enter to return…{RST}")

def main() -> None:
    dispatch = {
        "1": "shaan-ledger",
        "2": "shaan-studies",
        "3": "shaan-essays",
        "4": "shaan-markets",
        "5": "shaan-viz",
        "6": "spatel",
    }
    while True:
        banner()
        try:
            cmd = input(f"\\n{GOLD}shaanOS ❯{RST} ").strip().lower()
        except (EOFError, KeyboardInterrupt):
            break
        if cmd in ("q", "quit", "exit"):
            break
        if cmd == "r":
            show_repos()
        elif cmd in dispatch:
            exe = dispatch[cmd]
            if shutil.which(exe):
                subprocess.call([exe])
            else:
                print(f"  {MUTED}Open '{exe}' from the shaan4d launcher folder to install it first.{RST}")
                input(f"  {DIM}Press Enter…{RST}")

if __name__ == "__main__":
    main()
`;

export default {
	id: "shaan-lab",
	title: "shaanOS Lab",
	desc: "Identity card, quick launcher, live system telemetry & Epistetechnician repo index",
	icon: { svg: '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></g>' },
	colors: ["#dfd0b2", "#141414"],
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/shaan-lab": { content: SCRIPT, mode: 0o755 },
	},
	commands: ["shaan-lab"],
} satisfies TerminalApp;
