// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// WebGL2 GPU ASCII portal-emergence & optical clarity resolve for shaanOS.
// Continues shaan4d.xyz's LocalVideo2Ascii glyph atlas and Kerr blackhole optics:
// emerges out of the singularity, renders the live booting shaanOS desktop
// (wallpaper, top bar, terminal window + transcript, dock) in high-DPI GPU
// ASCII, then radially resolves pixel-for-pixel into the crisp 4K native OS
// once the kernel boots, releasing all GPU resources immediately upon completion.

declare global {
	interface Window {
		__SHAAN_PORTAL?: { fromPortal: boolean; t0: number };
	}
}

const CHARS = [..." .·:;-=+*xX#$%@"];
const EDGE_GLYPHS = ["─", "│", "/", "\\"] as const;
const ATLAS_CELL_W = 32;
const ATLAS_CELL_H = 56;
const CHAR_WIDTH_RATIO = 0.6;
const DESKTOP_DPR_LIMIT = 2.5;
const MOBILE_DPR_LIMIT = 1.5;
const SCENE_W = 384;
const SCENE_H = 216;
const SCENE_INTERVAL_MS = 48;

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_texCoord;
void main() {
	gl_Position = vec4(a_position, 0.0, 1.0);
	v_texCoord = a_texCoord;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_scene;
uniform sampler2D u_asciiAtlas;
uniform vec2 u_gridSize;
uniform float u_numChars;
uniform float u_totalAtlasChars;
uniform float u_aspect;
uniform vec2 u_center;
uniform float u_emerge;
uniform float u_clarity;
uniform float u_time;

in vec2 v_texCoord;
out vec4 fragColor;

float luma(vec3 c) {
	return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 acesFilm(vec3 x) {
	const float a = 2.51;
	const float b = 0.03;
	const float c = 2.43;
	const float d = 0.59;
	const float e = 0.14;
	return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec3 sampleScene(vec2 uv) {
	if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
		return vec3(0.024, 0.027, 0.031);
	}
	return texture(u_scene, clamp(uv, 0.002, 0.998)).rgb;
}

void main() {
	vec2 cellCoord = floor(v_texCoord * u_gridSize);
	vec2 cellCenter = (cellCoord + 0.5) / u_gridSize;

	vec2 delta = (cellCenter - u_center) * vec2(u_aspect, 1.0);
	float r = length(delta);
	float ang = atan(delta.y, delta.x);

	// Stage 1: Reverse Kerr blackhole ejection — unwinds out of the singularity into the ASCII OS
	float rem = 1.0 - u_emerge;
	float rem2 = rem * rem;
	vec2 sampleUV = cellCenter;
	float emergeMask = 1.0;
	float emergeSheen = 0.0;
	if (rem > 0.001) {
		float twist = -rem2 * (2.15 / (r + 0.16));
		float rSample = r * mix(1.0, 1.9, rem2);
		vec2 warped = vec2(cos(ang + twist), sin(ang + twist)) * rSample;
		sampleUV = u_center + warped / vec2(u_aspect, 1.0);
		float front = mix(-0.08, 1.38, u_emerge);
		emergeMask = smoothstep(0.0, 0.28, u_emerge) * smoothstep(front + 0.16, front - 0.12, r);
		float ringDist = (r - front) / 0.085;
		emergeSheen = exp(-ringDist * ringDist) * sin(u_emerge * 3.1415926) * 0.42;
	}

	// 5-tap cross integration + directional Sobel edge detection + soft phosphor bloom
	vec2 stepUV = 1.0 / u_gridSize;
	vec3 c0 = sampleScene(sampleUV);
	vec3 nL = sampleScene(sampleUV + vec2(-stepUV.x, 0.0));
	vec3 nR = sampleScene(sampleUV + vec2( stepUV.x, 0.0));
	vec3 nU = sampleScene(sampleUV + vec2(0.0, -stepUV.y));
	vec3 nD = sampleScene(sampleUV + vec2(0.0,  stepUV.y));

	vec3 rgb = c0 * 0.56 + (nL + nR + nU + nD) * 0.11;
	float gx = (luma(nR) - luma(nL)) * 2.4;
	float gy = (luma(nD) - luma(nU)) * 2.4;
	float edgeMag = length(vec2(gx, gy));

	vec3 bRing = (nL + nR + nU + nD) * 0.25;
	vec3 bloomCol = bRing * smoothstep(0.24, 0.88, luma(bRing)) * 0.28;

	// Subtle organic shimmer while live ASCII boot runs
	float micro = 0.014 * sin(cellCoord.x * 0.21 + cellCoord.y * 0.13 - u_time * 3.2);
	float baseLuma = luma(rgb);
	vec3 vivid = mix(vec3(baseLuma), rgb, 1.24);
	float rawLum = (baseLuma + micro + emergeSheen * 0.45) * 1.16;
	float tonedLum = (rawLum / (1.0 + 0.16 * max(rawLum, 0.0))) * 1.18 + min(edgeMag * 0.26, 0.24);
	float lum = clamp((tonedLum - 0.5) * 1.16 + 0.5, 0.0, 1.0) * emergeMask;

	float charIndex = floor(lum * (u_numChars - 0.001));
	if (edgeMag > 0.30 && lum > 0.14 && lum < 0.88) {
		float eAng = atan(gy, gx) + 1.5707963;
		float normAng = mod(eAng + 3.1415926, 3.1415926) / 3.1415926;
		float dirIdx = 0.0;
		if (normAng < 0.125 || normAng >= 0.875) dirIdx = 0.0;
		else if (normAng < 0.375) dirIdx = 3.0;
		else if (normAng < 0.625) dirIdx = 1.0;
		else dirIdx = 2.0;
		charIndex = u_numChars + dirIdx;
	}

	vec2 cellPos = fract(v_texCoord * u_gridSize);
	float safeX = clamp(cellPos.x, 1.5 / ${ATLAS_CELL_W}.0, 1.0 - 1.5 / ${ATLAS_CELL_W}.0);
	float safeY = clamp(cellPos.y, 1.0 / ${ATLAS_CELL_H}.0, 1.0 - 1.0 / ${ATLAS_CELL_H}.0);
	float glyphAlpha = texture(u_asciiAtlas, vec2((charIndex + safeX) / u_totalAtlasChars, safeY)).r;

	vec3 obsidian = vec3(0.024, 0.027, 0.031);
	vec3 graded = acesFilm(vivid * 1.28 + bloomCol * 0.45);
	vec3 baseBg = mix(obsidian, graded, 0.15 * emergeMask) + bloomCol * 0.32 * emergeMask;
	vec3 finalRgb = mix(baseBg, graded, glyphAlpha) + bloomCol * (0.26 * glyphAlpha * emergeMask);
	if (emergeSheen > 0.001) {
		finalRgb += vec3(0.92, 0.86, 0.73) * emergeSheen * (0.35 + 0.65 * glyphAlpha);
	}

	// Stage 3: Optical radial de-quantization from ASCII into pixel-aligned native 4K OS
	float outAlpha = 1.0;
	if (u_clarity > 0.001) {
		float maxR = length(vec2(max(u_center.x, 1.0 - u_center.x) * u_aspect, max(u_center.y, 1.0 - u_center.y)));
		float clearR = u_clarity * (maxR + 0.26) - 0.12;
		float band = 0.16;
		float asciiMask = smoothstep(clearR - band, clearR + band, r);
		float focusDist = (r - clearR) / 0.048;
		float focusEdge = exp(-focusDist * focusDist) * smoothstep(0.02, 0.16, u_clarity) * (1.0 - smoothstep(0.86, 1.0, u_clarity));
		finalRgb += vec3(0.875, 0.816, 0.698) * focusEdge * (0.18 + 0.34 * glyphAlpha);
		outAlpha = clamp(asciiMask * (1.0 - smoothstep(0.92, 1.0, u_clarity)), 0.0, 1.0);
	}

	fragColor = vec4(clamp(finalRgb, 0.0, 1.0), outAlpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, source: string, type: number): WebGLShader | null {
	const shader = gl.createShader(type);
	if (!shader) return null;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		gl.deleteShader(shader);
		return null;
	}
	return shader;
}

function buildAtlasTexture(gl: WebGL2RenderingContext): { tex: WebGLTexture; totalChars: number } | null {
	const allChars = [...CHARS, ...EDGE_GLYPHS];
	const maxTexSize = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096;
	const cellW = Math.min(ATLAS_CELL_W, Math.max(16, Math.floor(maxTexSize / allChars.length)));
	const cellH = Math.round((cellW / ATLAS_CELL_W) * ATLAS_CELL_H);

	const atlas = document.createElement("canvas");
	atlas.width = cellW * allChars.length;
	atlas.height = cellH;
	const ctx = atlas.getContext("2d");
	if (!ctx) return null;

	ctx.fillStyle = "#000";
	ctx.fillRect(0, 0, atlas.width, atlas.height);
	ctx.fillStyle = "#fff";
	ctx.font = `500 ${Math.round(cellH * 0.82)}px "Geist Mono Variable", "SFMono-Regular", ui-monospace, Menlo, monospace`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";

	for (let i = 0; i < allChars.length; i++) {
		const ch = allChars[i] ?? " ";
		if (ch !== " ") ctx.fillText(ch, i * cellW + cellW * 0.5, cellH * 0.52);
	}

	const tex = gl.createTexture();
	if (!tex) return null;
	gl.bindTexture(gl.TEXTURE_2D, tex);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	return { tex, totalChars: allChars.length };
}

function resolveColumns(width: number): number {
	if (width >= 1100) return Math.min(200, Math.max(140, Math.round(width / 7.4)));
	const targetCellPx = width <= 480 ? 5.6 : width <= 640 ? 5.3 : 5.0;
	const maxCols = width <= 520 ? 82 : width <= 768 ? 116 : 168;
	return Math.max(48, Math.min(maxCols, Math.round(width / targetCellPx)));
}

/** Paints a lightweight live composite of the real OS desktop (wallpaper, chrome, terminal text, dock). */
function paintOsScene(ctx: CanvasRenderingContext2D, vw: number, vh: number) {
	const sx = SCENE_W / Math.max(1, vw);
	const sy = SCENE_H / Math.max(1, vh);

	// 1. Real wallpaper: loaded <img> at exact object-fit: cover, or Obsidian preset tonal gradients.
	const wpImg = document.querySelector<HTMLImageElement>(".wallpaper img");
	let drewPhoto = false;
	if (wpImg && wpImg.complete && wpImg.naturalWidth > 0 && wpImg.naturalHeight > 0) {
		const imgRatio = wpImg.naturalWidth / wpImg.naturalHeight;
		const viewRatio = SCENE_W / SCENE_H;
		let sw = wpImg.naturalWidth;
		let sh = wpImg.naturalHeight;
		let ox = 0;
		let oy = 0;
		if (imgRatio > viewRatio) {
			sw = sh * viewRatio;
			ox = (wpImg.naturalWidth - sw) * 0.5;
		} else {
			sh = sw / viewRatio;
			oy = (wpImg.naturalHeight - sh) * 0.5;
		}
		try {
			ctx.drawImage(wpImg, ox, oy, sw, sh, 0, 0, SCENE_W, SCENE_H);
			drewPhoto = true;
		} catch {
			drewPhoto = false;
		}
	}

	if (!drewPhoto) {
		const bg = ctx.createLinearGradient(0, 0, SCENE_W * 0.28, SCENE_H);
		bg.addColorStop(0, "#24221e");
		bg.addColorStop(0.5, "#181715");
		bg.addColorStop(1, "#0d0d0c");
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, SCENE_W, SCENE_H);

		// Mirror Obsidian wallpaper's warm gold upper-right + steel-blue lower-left atmosphere
		const warm = ctx.createRadialGradient(SCENE_W * 0.82, SCENE_H * 0.08, 4, SCENE_W * 0.82, SCENE_H * 0.08, SCENE_W * 0.62);
		warm.addColorStop(0, "rgba(223, 208, 178, 0.34)");
		warm.addColorStop(0.55, "rgba(223, 208, 178, 0.10)");
		warm.addColorStop(1, "rgba(223, 208, 178, 0)");
		ctx.fillStyle = warm;
		ctx.fillRect(0, 0, SCENE_W, SCENE_H);

		const cool = ctx.createRadialGradient(SCENE_W * 0.14, SCENE_H * 0.88, 4, SCENE_W * 0.14, SCENE_H * 0.88, SCENE_W * 0.56);
		cool.addColorStop(0, "rgba(91, 138, 166, 0.36)");
		cool.addColorStop(0.55, "rgba(91, 138, 166, 0.11)");
		cool.addColorStop(1, "rgba(91, 138, 166, 0)");
		ctx.fillStyle = cool;
		ctx.fillRect(0, 0, SCENE_W, SCENE_H);
	}

	// 2. Top bar (#topbar)
	const topbar = document.getElementById("topbar");
	if (topbar) {
		const r = topbar.getBoundingClientRect();
		if (r.height > 0) {
			const h = Math.max(5, r.height * sy);
			ctx.fillStyle = "rgba(28, 28, 30, 0.78)";
			ctx.fillRect(0, 0, SCENE_W, h);
			ctx.fillStyle = "rgba(223, 208, 178, 0.5)";
			ctx.fillRect(0, h, SCENE_W, 1);
			// Left logo + menus
			ctx.fillStyle = "rgba(235, 224, 200, 0.85)";
			ctx.fillRect(6, h * 0.3, 18, Math.max(1.5, h * 0.36));
			ctx.fillStyle = "rgba(180, 185, 192, 0.55)";
			ctx.fillRect(30, h * 0.34, 14, Math.max(1.2, h * 0.28));
			ctx.fillRect(49, h * 0.34, 14, Math.max(1.2, h * 0.28));
			// Right live meters + music widget
			for (let i = 0; i < 6; i++) {
				ctx.fillStyle = i === 0 ? "rgba(223, 208, 178, 0.9)" : "rgba(130, 175, 200, 0.75)";
				ctx.fillRect(SCENE_W - 62 + i * 9, h * 0.3, 6, Math.max(1.5, h * 0.38));
			}
		}
	}

	// 3. Real desktop windows (.wm-win, including live #term boot transcript)
	const wins = document.querySelectorAll<HTMLElement>(".wm-win");
	const termEl = document.getElementById("term");
	const rawTermText = termEl?.textContent?.trim() ?? "";
	const termLines = rawTermText
		? rawTermText
				.split("\n")
				.map((l) => l.trimEnd())
				.filter((l) => l.length > 0)
				.slice(-16)
		: [];

	wins.forEach((win) => {
		const style = getComputedStyle(win);
		if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) < 0.05) return;
		const r = win.getBoundingClientRect();
		if (r.width < 16 || r.height < 16) return;

		const x = r.left * sx;
		const y = r.top * sy;
		const w = r.width * sx;
		const h = r.height * sy;

		// Soft shadow halo + dark surface + crisp luminous rim (triggers directional ─ │ ASCII edges!)
		ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
		ctx.fillRect(x + 2, y + 3, w, h);
		ctx.fillStyle = "rgba(18, 18, 20, 0.90)";
		ctx.fillRect(x, y, w, h);

		// Titlebar band
		const tbH = Math.max(7, Math.min(13, h * 0.11));
		ctx.fillStyle = "rgba(38, 37, 34, 0.92)";
		ctx.fillRect(x, y, w, tbH);
		ctx.strokeStyle = "rgba(223, 208, 178, 0.82)";
		ctx.lineWidth = 1.25;
		ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
		ctx.beginPath();
		ctx.moveTo(x, y + tbH);
		ctx.lineTo(x + w, y + tbH);
		ctx.strokeStyle = "rgba(223, 208, 178, 0.45)";
		ctx.stroke();

		// Window traffic lights / title glyph
		ctx.fillStyle = "rgba(223, 208, 178, 0.85)";
		ctx.fillRect(x + 5, y + tbH * 0.34, 3, 3);
		ctx.fillStyle = "rgba(148, 176, 196, 0.72)";
		ctx.fillRect(x + 11, y + tbH * 0.34, 3, 3);
		ctx.fillRect(x + 17, y + tbH * 0.34, 3, 3);

		// Live terminal text rows (when this window contains #term)
		if (termEl && win.contains(termEl)) {
			ctx.save();
			ctx.beginPath();
			ctx.rect(x + 3, y + tbH + 2, Math.max(1, w - 6), Math.max(1, h - tbH - 4));
			ctx.clip();
			ctx.font = '600 6.5px "Geist Mono Variable", ui-monospace, monospace';
			ctx.textBaseline = "top";
			const linesToDraw =
				termLines.length > 0
					? termLines
					: ["[  0.000] shaanOS kernel wasm64", "[  0.084] initramfs mounted", "[  0.192] starting shell..."];
			const lineH = 7.4;
			for (let i = 0; i < linesToDraw.length; i++) {
				const ly = y + tbH + 5 + i * lineH;
				if (ly > y + h - 4) break;
				const line = linesToDraw[i] ?? "";
				ctx.fillStyle =
					i === linesToDraw.length - 1
						? "rgba(240, 228, 202, 0.95)"
						: i % 3 === 0
							? "rgba(155, 192, 214, 0.82)"
							: "rgba(218, 212, 198, 0.78)";
				ctx.fillText(line.slice(0, 62), x + 6, ly);
			}
			ctx.restore();
		}
	});

	// 4. Dock pill (#dock .dock-pill)
	const dock = document.querySelector<HTMLElement>("#dock .dock-pill");
	if (dock) {
		const r = dock.getBoundingClientRect();
		if (r.width > 12 && r.height > 8) {
			const x = r.left * sx;
			const y = r.top * sy;
			const w = r.width * sx;
			const h = r.height * sy;
			ctx.fillStyle = "rgba(42, 42, 46, 0.82)";
			ctx.fillRect(x, y, w, h);
			ctx.strokeStyle = "rgba(223, 208, 178, 0.65)";
			ctx.lineWidth = 1;
			ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
			const slots = Math.max(3, Math.min(8, Math.floor(w / 11)));
			const pad = 3;
			const iconW = (w - pad * 2) / slots - 2;
			for (let i = 0; i < slots; i++) {
				ctx.fillStyle = i === 0 ? "rgba(223, 208, 178, 0.85)" : "rgba(148, 176, 196, 0.68)";
				ctx.fillRect(x + pad + i * (iconW + 2), y + 2.5, Math.max(3, iconW), Math.max(3, h - 5));
			}
		}
	}
}

function easeOutCubic(x: number): number {
	return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuint(x: number): number {
	return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/** Mounts the WebGL2 ASCII emergence -> clarity portal on #shaan-ascii-veil. */
export function mountAsciiPortal(): () => void {
	const canvas = document.getElementById("shaan-ascii-veil") as HTMLCanvasElement | null;
	if (!canvas) return () => {};
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
		canvas.remove();
		return () => {};
	}
	canvas.dataset.mounted = "1";

	const gl = canvas.getContext("webgl2", {
		alpha: true,
		antialias: false,
		depth: false,
		stencil: false,
		premultipliedAlpha: false,
		powerPreference: "high-performance",
	});
	if (!gl) {
		canvas.style.transition = "opacity 0.28s ease-out";
		canvas.style.opacity = "0";
		const t = window.setTimeout(() => canvas.remove(), 300);
		return () => window.clearTimeout(t);
	}

	const vs = compileShader(gl, VERTEX_SHADER, gl.VERTEX_SHADER);
	const fs = compileShader(gl, FRAGMENT_SHADER, gl.FRAGMENT_SHADER);
	const program = vs && fs ? gl.createProgram() : null;
	if (!vs || !fs || !program) {
		if (vs) gl.deleteShader(vs);
		if (fs) gl.deleteShader(fs);
		canvas.remove();
		return () => {};
	}
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	gl.deleteShader(vs);
	gl.deleteShader(fs);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		gl.deleteProgram(program);
		canvas.remove();
		return () => {};
	}

	const atlas = buildAtlasTexture(gl);
	const sceneTex = gl.createTexture();
	if (!atlas || !sceneTex) {
		if (atlas) gl.deleteTexture(atlas.tex);
		if (sceneTex) gl.deleteTexture(sceneTex);
		gl.deleteProgram(program);
		canvas.remove();
		return () => {};
	}

	gl.useProgram(program);
	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);

	const posBuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
	const posLoc = gl.getAttribLocation(program, "a_position");
	gl.enableVertexAttribArray(posLoc);
	gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

	const uvBuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0]), gl.STATIC_DRAW);
	const uvLoc = gl.getAttribLocation(program, "a_texCoord");
	gl.enableVertexAttribArray(uvLoc);
	gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

	gl.bindTexture(gl.TEXTURE_2D, sceneTex);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

	const u = {
		scene: gl.getUniformLocation(program, "u_scene"),
		atlas: gl.getUniformLocation(program, "u_asciiAtlas"),
		gridSize: gl.getUniformLocation(program, "u_gridSize"),
		numChars: gl.getUniformLocation(program, "u_numChars"),
		totalAtlasChars: gl.getUniformLocation(program, "u_totalAtlasChars"),
		aspect: gl.getUniformLocation(program, "u_aspect"),
		center: gl.getUniformLocation(program, "u_center"),
		emerge: gl.getUniformLocation(program, "u_emerge"),
		clarity: gl.getUniformLocation(program, "u_clarity"),
		time: gl.getUniformLocation(program, "u_time"),
	};
	gl.uniform1i(u.scene, 0);
	gl.uniform1i(u.atlas, 1);

	// Clear solid CSS backdrop now that WebGL2 is ready to composite with alpha over native 4K OS
	canvas.style.background = "transparent";

	const sceneCanvas = document.createElement("canvas");
	sceneCanvas.width = SCENE_W;
	sceneCanvas.height = SCENE_H;
	const sceneCtx = sceneCanvas.getContext("2d");

	const meta = window.__SHAAN_PORTAL;
	const fromPortal = meta?.fromPortal ?? false;
	const t0 = meta?.t0 ?? performance.now();
	const emergeMs = fromPortal ? 540 : 220;
	const minHoldSec = fromPortal ? 0.72 : 0.36;
	const maxHoldSec = fromPortal ? 2.5 : 1.65;
	const clarityMs = fromPortal ? 1150 : 840;

	let vw = window.innerWidth;
	let vh = window.innerHeight;
	let pixelW = 1;
	let pixelH = 1;
	let cols = 140;
	let rows = 50;

	const resize = () => {
		vw = Math.max(1, window.innerWidth);
		vh = Math.max(1, window.innerHeight);
		const dpr = Math.min(window.devicePixelRatio || 1, vw <= 640 ? MOBILE_DPR_LIMIT : DESKTOP_DPR_LIMIT);
		pixelW = Math.max(1, Math.floor(vw * dpr));
		pixelH = Math.max(1, Math.floor(vh * dpr));
		canvas.width = pixelW;
		canvas.height = pixelH;
		cols = resolveColumns(vw);
		rows = Math.max(1, Math.ceil(vh / (vw / (cols * CHAR_WIDTH_RATIO))));
	};
	resize();
	window.addEventListener("resize", resize);

	let disposed = false;
	let raf = 0;
	let bootedAt = 0;
	let lastSceneAt = -999;

	const cleanup = () => {
		if (disposed) return;
		disposed = true;
		cancelAnimationFrame(raf);
		window.removeEventListener("resize", resize);
		if (!gl.isContextLost()) {
			gl.deleteTexture(sceneTex);
			gl.deleteTexture(atlas.tex);
			if (posBuf) gl.deleteBuffer(posBuf);
			if (uvBuf) gl.deleteBuffer(uvBuf);
			if (vao) gl.deleteVertexArray(vao);
			gl.deleteProgram(program);
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		}
		canvas.remove();
	};

	const tick = (now: number) => {
		if (disposed) return;
		const elapsedMs = Math.max(0, now - t0);
		const elapsedSec = elapsedMs / 1000;

		const app = document.getElementById("app");
		if (!bootedAt && ((app && !app.hasAttribute("data-blank") && elapsedSec >= minHoldSec) || elapsedSec >= maxHoldSec)) {
			bootedAt = now;
		}

		const emerge = easeOutCubic(Math.min(1, elapsedMs / emergeMs));
		const rawClarity = bootedAt ? Math.min(1, (now - bootedAt) / clarityMs) : 0;
		const clarity = easeInOutQuint(rawClarity);

		if (sceneCtx && (now - lastSceneAt >= SCENE_INTERVAL_MS || lastSceneAt < 0)) {
			paintOsScene(sceneCtx, vw, vh);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, sceneTex);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCanvas);
			lastSceneAt = now;
		}

		gl.viewport(0, 0, pixelW, pixelH);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.useProgram(program);
		gl.bindVertexArray(vao);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, sceneTex);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, atlas.tex);

		gl.uniform2f(u.gridSize, cols, rows);
		gl.uniform1f(u.numChars, CHARS.length);
		gl.uniform1f(u.totalAtlasChars, atlas.totalChars);
		gl.uniform1f(u.aspect, vw / Math.max(1, vh));
		gl.uniform2f(u.center, 0.5, 0.42);
		gl.uniform1f(u.emerge, emerge);
		gl.uniform1f(u.clarity, clarity);
		gl.uniform1f(u.time, elapsedSec);

		gl.drawArrays(gl.TRIANGLES, 0, 6);

		if (rawClarity >= 1) {
			cleanup();
			return;
		}
		raf = requestAnimationFrame(tick);
	};

	raf = requestAnimationFrame(tick);
	return cleanup;
}
