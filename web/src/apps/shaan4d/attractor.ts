// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Live ASCII physics visualizer in pure Python: Kerr Blackhole, Lorenz Attractor, Wave Lattice.
import type { TerminalApp } from "../types.ts";

const SCRIPT = `#!/usr/bin/env python3
import math
import os
import select
import shutil
import sys
import termios
import time
import tty

RAMP = " .·:-=+*xX#%@"
GOLD = "\\x1b[38;2;223;208;178m"
HOT = "\\x1b[38;2;252;242;214m"
STEEL = "\\x1b[38;2;91;138;166m"
SAGE = "\\x1b[38;2;126;214;168m"
DIM = "\\x1b[38;2;95;92;86m"
RST = "\\x1b[0m"

def render_kerr(w: int, h: int, t: float) -> str:
    cx, cy = w * 0.5, h * 0.5
    aspect = 2.05
    rows = []
    spin = t * 0.85
    tilt = 0.28 + 0.08 * math.sin(t * 0.35)
    for y in range(h - 1):
        dy = (y - cy) / (h * 0.45)
        line = []
        for x in range(w):
            dx = (x - cx) / (h * 0.45 * aspect)
            r = math.hypot(dx, dy)
            if r < 0.30:
                line.append(" ")
                continue
            ang = math.atan2(dy, dx)
            # Photon ring + relativistic Doppler beaming
            ring = math.exp(-((r - 0.34) / 0.055) ** 2) * 1.15
            # Tilted accretion disk with logarithmic spiral shear
            dy_disk = dy / tilt
            r_disk = math.hypot(dx, dy_disk)
            disk_mask = math.exp(-((r_disk - 0.82) / 0.34) ** 2)
            spiral = 0.55 + 0.45 * math.sin(3.0 * math.atan2(dy_disk, dx) - 4.2 * math.log(r_disk + 0.12) - spin * 2.2)
            doppler = 0.65 + 0.45 * (-dx / (r + 0.25))
            # Gravitational lensing arch above & below shadow
            lens = math.exp(-((abs(dy) - (0.34 + 0.14 * math.exp(-dx * dx * 2.8))) / 0.09) ** 2) * math.exp(-dx * dx * 1.4) * 0.58
            lum = (ring + disk_mask * spiral * 0.85 + lens) * doppler
            if r < 0.36 and abs(dy) < 0.18:
                lum += 0.25 * math.exp(-((r - 0.33) / 0.03) ** 2)
            # Subtle background starfield
            if lum < 0.08:
                star = ((x * 73856093) ^ (y * 19349663)) & 255
                if star == 7:
                    line.append(f"{DIM}·{RST}")
                    continue
                if star == 19:
                    line.append(f"{STEEL}.{RST}")
                    continue
            idx = max(0, min(len(RAMP) - 1, int(lum * (len(RAMP) - 1))))
            ch = RAMP[idx]
            if idx == 0:
                line.append(" ")
            elif lum > 0.92:
                line.append(f"{HOT}{ch}{RST}")
            elif dx < -0.15 or lum > 0.52:
                line.append(f"{GOLD}{ch}{RST}")
            elif lum > 0.24:
                line.append(f"{STEEL}{ch}{RST}")
            else:
                line.append(f"{DIM}{ch}{RST}")
        rows.append("".join(line))
    return "\\n".join(rows)

def step_lorenz(state, dt=0.008):
    x, y, z = state
    s, r, b = 10.0, 28.0, 8.0 / 3.0
    def deriv(px, py, pz):
        return s * (py - px), px * (r - pz) - py, px * py - b * pz
    dx1, dy1, dz1 = deriv(x, y, z)
    dx2, dy2, dz2 = deriv(x + 0.5*dt*dx1, y + 0.5*dt*dy1, z + 0.5*dt*dz1)
    dx3, dy3, dz3 = deriv(x + 0.5*dt*dx2, y + 0.5*dt*dy2, z + 0.5*dt*dz2)
    dx4, dy4, dz4 = deriv(x + dt*dx3, y + dt*dy3, z + dt*dz3)
    return (
        x + dt*(dx1 + 2*dx2 + 2*dx3 + dx4)/6.0,
        y + dt*(dy1 + 2*dy2 + 2*dy3 + dy4)/6.0,
        z + dt*(dz1 + 2*dz2 + 2*dz3 + dz4)/6.0,
    )

def render_lorenz(w: int, h: int, t: float, trail) -> str:
    grid = [[" " for _ in range(w)] for _ in range(h - 1)]
    cgrid = [["" for _ in range(w)] for _ in range(h - 1)]
    ca, sa = math.cos(t * 0.42), math.sin(t * 0.42)
    cb, sb = math.cos(0.32), math.sin(0.32)
    n = len(trail)
    scale = min(w * 0.017, h * 0.031)
    for i, (x, y, z) in enumerate(trail):
        zc = z - 25.0
        xr = x * ca - zc * sa
        zr = x * sa + zc * ca
        yr = y * cb - zr * sb
        px = int(w * 0.5 + xr * scale * 1.95)
        py = int((h - 1) * 0.5 + yr * scale * 0.92)
        if 0 <= px < w and 0 <= py < h - 1:
            age = i / max(1, n - 1)
            idx = max(1, min(len(RAMP) - 1, int(age * (len(RAMP) - 1))))
            grid[py][px] = RAMP[idx]
            if age > 0.88:
                cgrid[py][px] = HOT
            elif age > 0.58:
                cgrid[py][px] = GOLD
            elif age > 0.28:
                cgrid[py][px] = STEEL
            else:
                cgrid[py][px] = DIM
    return "\\n".join("".join(f"{cgrid[y][x]}{grid[y][x]}{RST}" if cgrid[y][x] else " " for x in range(w)) for y in range(h - 1))

def render_waves(w: int, h: int, t: float) -> str:
    rows = []
    p1x, p1y = w * (0.34 + 0.08 * math.cos(t * 0.7)), h * (0.48 + 0.1 * math.sin(t * 0.5))
    p2x, p2y = w * (0.66 - 0.08 * math.cos(t * 0.6)), h * (0.52 - 0.1 * math.sin(t * 0.45))
    for y in range(h - 1):
        line = []
        for x in range(w):
            d1 = math.hypot((x - p1x) * 0.5, y - p1y)
            d2 = math.hypot((x - p2x) * 0.5, y - p2y)
            v = 0.5 + 0.25 * math.sin(d1 * 0.85 - t * 3.4) + 0.25 * math.sin(d2 * 0.92 - t * 3.1)
            idx = max(0, min(len(RAMP) - 1, int(v * (len(RAMP) - 1))))
            ch = RAMP[idx]
            if v > 0.82:
                line.append(f"{GOLD}{ch}{RST}")
            elif v > 0.60:
                line.append(f"{SAGE}{ch}{RST}")
            elif v > 0.36:
                line.append(f"{STEEL}{ch}{RST}")
            else:
                line.append(" " if idx < 2 else f"{DIM}{ch}{RST}")
        rows.append("".join(line))
    return "\\n".join(rows)

def main() -> None:
    modes = ["Kerr Blackhole", "Lorenz Attractor", "Wave Coherence"]
    mode = 0
    paused = False
    t = 0.0
    lstate = (0.1, 0.0, 0.0)
    trail = []
    for _ in range(900):
        lstate = step_lorenz(lstate)
        trail.append(lstate)

    fd = sys.stdin.fileno()
    old = termios.tcgetattr(fd) if sys.stdin.isatty() else None
    if old:
        tty.setcbreak(fd)
    sys.stdout.write("\\x1b[?25l\\x1b[2J")
    sys.stdout.flush()
    try:
        while True:
            if sys.stdin.isatty():
                r, _, _ = select.select([sys.stdin], [], [], 0.0)
                if r:
                    ch = os.read(fd, 1).decode("utf-8", errors="ignore").lower()
                    if ch in ("q", "\\x03"):
                        break
                    if ch in ("1", "2", "3"):
                        mode = int(ch) - 1
                    elif ch == "\\t":
                        mode = (mode + 1) % len(modes)
                    elif ch == " ":
                        paused = not paused
            cols, lines = shutil.get_terminal_size((92, 28))
            if not paused:
                t += 0.055
                for _ in range(10):
                    lstate = step_lorenz(lstate)
                    trail.append(lstate)
                if len(trail) > 950:
                    trail = trail[-950:]
            if mode == 0:
                frame = render_kerr(cols, lines, t)
            elif mode == 1:
                frame = render_lorenz(cols, lines, t, trail)
            else:
                frame = render_waves(cols, lines, t)
            bar = f"{GOLD} shaan-viz{RST} {DIM}│{RST} {modes[mode]:<18} {DIM}[1] Kerr  [2] Lorenz  [3] Waves  [space] {'resume' if paused else 'pause'}  [q] quit{RST}"
            sys.stdout.write("\\x1b[H" + frame + "\\n" + bar + "\\x1b[K")
            sys.stdout.flush()
            time.sleep(0.045)
    finally:
        sys.stdout.write("\\x1b[?25h\\x1b[0m\\n")
        sys.stdout.flush()
        if old:
            termios.tcsetattr(fd, termios.TCSADRAIN, old)

if __name__ == "__main__":
    main()
`;

export default {
	id: "shaan-viz",
	title: "Kerr & Lorenz",
	desc: "Live ASCII physics lab: Kerr event horizon, Lorenz attractor & harmonic waves",
	icon: { svg: '<g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4.2"/><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(-18 12 12)"/></g>' },
	colors: ["#5b8aa6", "#0d161c"],
	packages: { alpine: ["python3"], debian: ["python3"] },
	terminal: "window",
	files: {
		"/usr/local/bin/shaan-viz": { content: SCRIPT, mode: 0o755 },
	},
	commands: ["shaan-viz"],
} satisfies TerminalApp;
