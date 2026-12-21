// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Statebook coherence explorer & live read-only Polymarket/Kalshi monitor.
import type { TerminalApp } from "../types.ts";

const SCRIPT = `#!/usr/bin/env python3
import hashlib
import json
import urllib.request

GOLD = "\\x1b[38;2;223;208;178m"
STEEL = "\\x1b[38;2;118;166;196m"
SAGE = "\\x1b[38;2;126;214;168m"
AMBER = "\\x1b[38;2;232;180;104m"
CORAL = "\\x1b[38;2;226;125;114m"
MUTED = "\\x1b[38;2;142;138;130m"
DIM = "\\x1b[38;2;92;90;84m"
BOLD = "\\x1b[1m"
RST = "\\x1b[0m"

def show_snapshot() -> None:
    print("\\x1b[2J\\x1b[H", end="")
    print(f"{GOLD}{BOLD}  STATEBOOK & MARKETS{RST}  {DIM}│{RST}  {MUTED}Coherence Monitor (Read-Only){RST}")
    print(f"{DIM}  {'─' * 80}{RST}\\n")
    print(f"  {GOLD}8-VECTOR COHERENCE AXES{RST}")
    print(f"    {MUTED}1.{RST} Observation clock    {MUTED}5.{RST} Collateral custody")
    print(f"    {MUTED}2.{RST} Oracle resolution    {MUTED}6.{RST} Dispute / finality window")
    print(f"    {MUTED}3.{RST} Unit & payoff map    {MUTED}7.{RST} Entity / event identity")
    print(f"    {MUTED}4.{RST} Margin & netting     {MUTED}8.{RST} Failure & rollback semantics\\n")
    print(f"  {SAGE}ATTESTED DUAL-VENUE SNAPSHOT{RST}  {DIM}(2026-12-08 · digest 9ebeb258){RST}")
    print(f"    Polymarket   {STEEL}176 contracts{RST}   r1 = 0.09975    half-spread = {SAGE}4.48 bps{RST}")
    print(f"    Kalshi        {STEEL}79 contracts{RST}   r1 = 0.74600    half-spread = {AMBER}207.34 bps{RST}")
    print(f"    Honest limit {AMBER}xv_matched_states = 0.0{RST} across top-7 unfiltered live events\\n")
    print(f"  {DIM}[p] live Polymarket top events   [s] run 1-byte tamper demo   [q] quit{RST}")

def live_polymarket() -> None:
    print(f"\\n  {MUTED}Polling Polymarket Gamma API (read-only, no key)…{RST}")
    url = "https://gamma-api.polymarket.com/events?active=true&closed=false&limit=6"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "shaanOS-statebook/1.0"})
        with urllib.request.urlopen(req, timeout=8) as r:
            events = json.loads(r.read().decode("utf-8"))
        print(f"  {SAGE}OK{RST} ({len(events)} live events)\\n")
        for ev in events:
            title = str(ev.get("title", "untitled"))[:62]
            vol = float(ev.get("volume", 0) or 0)
            print(f"    {GOLD}\${vol:>12,.0f}{RST}  {BOLD}{title}{RST}")
    except Exception as exc:
        print(f"  {CORAL}unreachable:{RST} {exc}")
        print(f"  {MUTED}Enable networking in Top Bar → Network for live public market feeds.{RST}")
    input(f"\\n{DIM}  Press Enter to continue…{RST}")

def tamper_demo() -> None:
    print(f"\\n  {GOLD}{BOLD}SPINELEDGER HASH-CHAIN TAMPER DEMO{RST}")
    records = [
        {"seq": 1, "venue": "polymarket", "half_spread_bps": 4.48},
        {"seq": 2, "venue": "kalshi", "half_spread_bps": 207.34},
        {"seq": 3, "note": "xv_matched_states=0.0"},
    ]
    chain = []
    prev = "0" * 64
    for rec in records:
        payload = json.dumps({"prev": prev, "rec": rec}, sort_keys=True).encode()
        h = hashlib.sha256(payload).hexdigest()
        chain.append((prev, rec, h))
        prev = h
    print(f"  Built 3-record chain · head {SAGE}{prev[:16]}…{RST}")
    # Tamper 1 byte in record 2
    bad_rec = dict(chain[1][1], half_spread_bps=207.35)
    bad_payload = json.dumps({"prev": chain[1][0], "rec": bad_rec}, sort_keys=True).encode()
    bad_h = hashlib.sha256(bad_payload).hexdigest()
    match = bad_h == chain[1][2]
    print(f"  Expected rec #2 digest: {SAGE}{chain[1][2][:20]}…{RST}")
    print(f"  Tampered rec #2 digest: {CORAL}{bad_h[:20]}…{RST}  (+0.01 bps flipped)")
    print(f"  Verification result:    {CORAL if not match else SAGE}{'REJECTED — TAMPER DETECTED' if not match else 'OK'}{RST}")
    input(f"\\n{DIM}  Press Enter to continue…{RST}")

def main() -> None:
    while True:
        show_snapshot()
        try:
            cmd = input(f"\\n{GOLD}statebook ❯{RST} ").strip().lower()
        except (EOFError, KeyboardInterrupt):
            break
        if cmd in ("q", "quit", "exit"):
            break
        if cmd == "p":
            live_polymarket()
        elif cmd == "s":
            tamper_demo()

if __name__ == "__main__":
    main()
`;

export default {
	id: "shaan-markets",
	title: "Statebook Markets",
	desc: "8-vector coherence framework, Polymarket/Kalshi snapshot & hash-chain tamper lab",
	icon: { svg: '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M3 3v18h18M7 14l4-4 3 3 6-6"/>' },
	colors: ["#e8b468", "#2b2010"],
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/shaan-markets": { content: SCRIPT, mode: 0o755 },
	},
	commands: ["shaan-markets"],
} satisfies TerminalApp;
