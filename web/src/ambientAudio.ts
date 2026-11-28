// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Ambient audio controller carried across the shaan4d.xyz -> os.shaan4d.xyz
// blackhole portal (TopBar.tsx #tb-audio, App.tsx AmbientAudioHost).
// Uses the portfolio's canonical YouTube ambient track (oe8kgXNqLFI) with a
// warm Web Audio cosmic pad bridge/fallback for strict autoplay environments
// and cross-origin-isolated (COEP) contexts.
import { useSyncExternalStore } from "react";

export type AmbientAudioStatus = "paused" | "loading" | "playing" | "blocked";
export type AmbientAudioSource = "yt" | "synth";

export interface AmbientAudioState {
	status: AmbientAudioStatus;
	source: AmbientAudioSource;
	videoId: string;
	fromPortal: boolean;
	timeSec: number;
}

interface YouTubePlayer {
	destroy: () => void;
	getCurrentTime?: () => number;
	getPlayerState?: () => number;
	pauseVideo: () => void;
	playVideo: () => void;
	seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
	setVolume?: (volume: number) => void;
	unMute?: () => void;
}

interface YouTubeNamespace {
	Player: new (
		element: string | HTMLElement,
		options: {
			videoId?: string;
			playerVars?: Record<string, number | string>;
			events: {
				onAutoplayBlocked?: () => void;
				onError?: () => void;
				onReady?: (event: { target: YouTubePlayer }) => void;
				onStateChange?: (event: { data: number }) => void;
			};
		},
	) => YouTubePlayer;
}

declare global {
	interface Window {
		onYouTubeIframeAPIReady?: () => void;
		YT?: YouTubeNamespace;
	}
}

interface SynthEngine {
	ctx: AudioContext;
	master: GainNode;
	stop: () => void;
}

interface StoredPrefs {
	enabled: boolean;
	timeSec: number;
	videoId: string;
}

const DEFAULT_VIDEO_ID = "oe8kgXNqLFI";
const TARGET_VOLUME = 70;
const PREFS_KEY = "kw.ambient-audio";
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

function createCosmicSynth(): SynthEngine | null {
	if (typeof window === "undefined") return null;
	const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
	if (!Ctx) return null;
	try {
		const ctx = new Ctx();
		const master = ctx.createGain();
		master.gain.setValueAtTime(0.0001, ctx.currentTime);

		const filter = ctx.createBiquadFilter();
		filter.type = "lowpass";
		filter.frequency.setValueAtTime(340, ctx.currentTime);
		filter.Q.setValueAtTime(0.9, ctx.currentTime);

		const lfo = ctx.createOscillator();
		const lfoGain = ctx.createGain();
		lfo.type = "sine";
		lfo.frequency.setValueAtTime(0.075, ctx.currentTime);
		lfoGain.gain.setValueAtTime(140, ctx.currentTime);
		lfo.connect(lfoGain);
		lfoGain.connect(filter.frequency);

		const freqs = [55, 82.41, 110, 164.81, 220];
		const oscs: OscillatorNode[] = [];
		freqs.forEach((f, idx) => {
			const osc = ctx.createOscillator();
			const g = ctx.createGain();
			osc.type = idx % 2 === 0 ? "sine" : "triangle";
			osc.frequency.setValueAtTime(f, ctx.currentTime);
			osc.detune.setValueAtTime((idx - 2) * 3.5, ctx.currentTime);
			g.gain.setValueAtTime(0.18 / (idx + 1), ctx.currentTime);
			osc.connect(g);
			g.connect(filter);
			osc.start();
			oscs.push(osc);
		});

		lfo.start();
		filter.connect(master);
		master.connect(ctx.destination);

		return {
			ctx,
			master,
			stop: () => {
				try {
					oscs.forEach((o) => o.stop());
					lfo.stop();
					void ctx.close();
				} catch {
					/* ignore */
				}
			},
		};
	} catch {
		return null;
	}
}

function readStoredPrefs(): StoredPrefs | null {
	try {
		const raw = localStorage.getItem(PREFS_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
		return {
			enabled: !!parsed.enabled,
			timeSec: typeof parsed.timeSec === "number" && Number.isFinite(parsed.timeSec) && parsed.timeSec >= 0 ? parsed.timeSec : 0,
			videoId: typeof parsed.videoId === "string" && VIDEO_ID_RE.test(parsed.videoId) ? parsed.videoId : DEFAULT_VIDEO_ID,
		};
	} catch {
		return null;
	}
}

function saveStoredPrefs(prefs: StoredPrefs): void {
	try {
		localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
	} catch {
		/* ignore storage quota or private mode errors */
	}
}

interface HandoffConfig {
	fromPortal: boolean;
	wantAutoplay: boolean;
	startSec: number;
	videoId: string;
	preferredSource: AmbientAudioSource;
}

function consumeHandoff(): HandoffConfig {
	const stored = readStoredPrefs();
	let fromPortal = false;
	let wantAutoplay = false;
	let startSec = stored?.timeSec ?? 0;
	let videoId = stored?.videoId ?? DEFAULT_VIDEO_ID;
	let preferredSource: AmbientAudioSource = "yt";

	if (typeof window !== "undefined") {
		const url = new URL(window.location.href);
		const params = url.searchParams;
		const portal = params.get("portal");
		const audio = params.get("audio");
		const t = params.get("t");
		const v = params.get("v");
		const src = params.get("src");

		if (portal === "1") fromPortal = true;
		if (v && VIDEO_ID_RE.test(v)) videoId = v;
		if (src === "synth") preferredSource = "synth";
		if (t !== null) {
			const parsed = Number.parseFloat(t);
			if (Number.isFinite(parsed) && parsed >= 0 && parsed < 86400) startSec = parsed;
		}
		if (audio === "1") {
			wantAutoplay = true;
		} else if (audio === "0") {
			wantAutoplay = false;
		} else if (fromPortal) {
			wantAutoplay = stored?.enabled ?? true;
		} else {
			wantAutoplay = false;
		}

		// Strip transient portal handoff query parameters while keeping kernel options intact.
		if (portal !== null || audio !== null || t !== null || v !== null || src !== null) {
			for (const k of ["portal", "audio", "t", "v", "src"]) params.delete(k);
			const next = `${url.pathname}${params.toString() ? `?${params.toString()}` : ""}${url.hash}`;
			try {
				window.history.replaceState(window.history.state, "", next);
			} catch {
				/* ignore */
			}
			saveStoredPrefs({ enabled: wantAutoplay, timeSec: startSec, videoId });
		}
	}

	return { fromPortal, wantAutoplay, startSec, videoId, preferredSource };
}

class AmbientAudioController {
	private state: AmbientAudioState;
	private listeners = new Set<() => void>();
	private host: HTMLDivElement | null = null;
	private player: YouTubePlayer | null = null;
	private synth: SynthEngine | null = null;
	private ytReady = false;
	private ytPlaying = false;
	private ytCreating = false;
	private userPaused = true;
	private pendingSeekSec: number | null = null;
	private preferredSource: AmbientAudioSource = "yt";
	private fadeRaf = 0;
	private readyTimer = 0;
	private tickTimer = 0;
	private unlockAttached = false;
	private mounted = false;

	constructor() {
		const handoff = consumeHandoff();
		this.preferredSource = handoff.preferredSource;
		this.pendingSeekSec = handoff.startSec > 0 ? handoff.startSec : null;
		this.userPaused = !handoff.wantAutoplay;
		this.state = {
			status: handoff.wantAutoplay ? "loading" : "paused",
			source: handoff.preferredSource,
			videoId: handoff.videoId,
			fromPortal: handoff.fromPortal,
			timeSec: handoff.startSec,
		};
	}

	subscribe = (listener: () => void): (() => void) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	};

	getSnapshot = (): AmbientAudioState => this.state;

	private setState(patch: Partial<AmbientAudioState>): void {
		const next = { ...this.state, ...patch };
		if (
			next.status === this.state.status &&
			next.source === this.state.source &&
			next.videoId === this.state.videoId &&
			next.fromPortal === this.state.fromPortal &&
			next.timeSec === this.state.timeSec
		) {
			return;
		}
		this.state = next;
		for (const l of this.listeners) l();
	}

	mount(host: HTMLDivElement): () => void {
		this.host = host;
		this.mounted = true;

		if (!this.userPaused) {
			this.startPlayback(false);
		}

		return () => {
			this.mounted = false;
			this.detachUnlock();
			this.clearTimers();
			this.cancelFade();
			this.ytReady = false;
			this.ytPlaying = false;
			this.ytCreating = false;
			try {
				this.player?.destroy();
			} catch {
				/* ignore */
			}
			this.player = null;
			this.synth?.stop();
			this.synth = null;
			if (this.host === host) {
				host.replaceChildren();
				this.host = null;
			}
		};
	}

	toggle = (): void => {
		if (this.state.status === "playing" || this.state.status === "loading") {
			this.pause();
		} else {
			this.play();
		}
	};

	play = (): void => {
		this.userPaused = false;
		saveStoredPrefs({ enabled: true, timeSec: this.state.timeSec, videoId: this.state.videoId });
		this.startPlayback(true);
	};

	pause = (): void => {
		this.userPaused = true;
		this.detachUnlock();
		this.cancelFade();
		this.stopTimeTracker();
		this.ytPlaying = false;
		this.fadeSynth(false);
		const curTime = this.readCurrentTime();
		try {
			this.player?.pauseVideo();
		} catch {
			/* ignore */
		}
		this.pendingSeekSec = curTime;
		this.setState({ status: "paused", timeSec: curTime });
		saveStoredPrefs({ enabled: false, timeSec: curTime, videoId: this.state.videoId });
	};

	private readCurrentTime(): number {
		try {
			const t = this.player?.getCurrentTime?.();
			if (typeof t === "number" && Number.isFinite(t) && t >= 0) {
				return Math.round(t * 10) / 10;
			}
		} catch {
			/* ignore */
		}
		return this.state.timeSec;
	}

	private startPlayback(fromUserGesture: boolean): void {
		if (!this.mounted || this.userPaused) return;
		this.setState({ status: "loading" });

		// Start YouTube primary player (unless synth was explicitly handed off, still prepare YT unless blocked).
		if (this.preferredSource === "yt" || fromUserGesture) {
			this.ensureYouTubePlayer(fromUserGesture);
		}

		// Launch warm cosmic synth bridge immediately; if browser blocks autoplay, listen for first gesture.
		const synthRunning = this.tryStartSynth(fromUserGesture);
		if (synthRunning && !this.ytPlaying) {
			this.setState({ status: "playing", source: "synth" });
			this.startTimeTracker();
		} else if (!fromUserGesture) {
			this.attachUnlock();
		}
	}

	private tryStartSynth(fromUserGesture: boolean): boolean {
		if (this.userPaused || this.ytPlaying) return false;
		if (!this.synth) {
			this.synth = createCosmicSynth();
		}
		const synth = this.synth;
		if (!synth) return false;

		if (synth.ctx.state === "running") {
			this.fadeSynth(true);
			return true;
		}

		void synth.ctx
			.resume()
			.then(() => {
				if (!this.mounted || this.userPaused || this.ytPlaying) return;
				if (synth.ctx.state === "running") {
					this.fadeSynth(true);
					this.detachUnlock();
					this.setState({ status: "playing", source: "synth" });
					this.startTimeTracker();
				} else if (!fromUserGesture && !this.ytPlaying) {
					this.setState({ status: "blocked" });
					this.attachUnlock();
				}
			})
			.catch(() => {
				if (!this.mounted || this.userPaused || this.ytPlaying) return;
				if (!fromUserGesture) {
					this.setState({ status: "blocked" });
					this.attachUnlock();
				}
			});

		if (fromUserGesture) {
			this.fadeSynth(true);
			return true;
		}
		return false;
	}

	private fadeSynth(active: boolean): void {
		const synth = this.synth;
		if (!synth) return;
		try {
			const now = synth.ctx.currentTime;
			synth.master.gain.cancelScheduledValues(now);
			synth.master.gain.setTargetAtTime(active ? 0.08 : 0.0001, now, active ? 0.5 : 0.25);
		} catch {
			/* ignore */
		}
	}

	private rampYouTubeVolume(player: YouTubePlayer, from: number, to: number, durationMs: number): void {
		this.cancelFade();
		try {
			player.unMute?.();
			player.setVolume?.(from);
		} catch {
			return;
		}
		const start = performance.now();
		const step = (now: number) => {
			if (!this.mounted || this.userPaused || !this.player) return;
			const p = Math.min(1, (now - start) / durationMs);
			const eased = 1 - (1 - p) * (1 - p);
			try {
				player.setVolume?.(Math.round(from + (to - from) * eased));
			} catch {
				return;
			}
			if (p < 1) {
				this.fadeRaf = requestAnimationFrame(step);
			}
		};
		this.fadeRaf = requestAnimationFrame(step);
	}

	private cancelFade(): void {
		if (this.fadeRaf) {
			cancelAnimationFrame(this.fadeRaf);
			this.fadeRaf = 0;
		}
	}

	private ensureYouTubePlayer(fromUserGesture: boolean): void {
		const host = this.host;
		if (!host || !this.mounted) return;

		if (this.player && this.ytReady) {
			try {
				if (this.pendingSeekSec !== null && this.pendingSeekSec > 0.5) {
					this.player.seekTo?.(this.pendingSeekSec, true);
					this.pendingSeekSec = null;
				}
				this.rampYouTubeVolume(this.player, 8, TARGET_VOLUME, 500);
				this.player.playVideo();
			} catch {
				/* fallback synth covers */
			}
			return;
		}

		if (this.ytCreating) return;
		this.ytCreating = true;

		const create = () => {
			if (!this.mounted || !this.host || !window.YT?.Player || this.player) {
				this.ytCreating = false;
				return;
			}

			const videoId = this.state.videoId;
			const startInt = Math.max(0, Math.floor(this.pendingSeekSec ?? this.state.timeSec));

			const events = {
				onReady: ({ target }: { target: YouTubePlayer }) => {
					if (!this.mounted) return;
					this.ytReady = true;
					this.ytCreating = false;
					if (this.readyTimer) {
						window.clearTimeout(this.readyTimer);
						this.readyTimer = 0;
					}
					if (!this.userPaused) {
						try {
							if (this.pendingSeekSec !== null && this.pendingSeekSec > 0.5) {
								target.seekTo?.(this.pendingSeekSec, true);
								this.pendingSeekSec = null;
							}
							this.rampYouTubeVolume(target, 4, TARGET_VOLUME, 700);
							target.playVideo();
						} catch {
							/* ignore */
						}
					}
				},
				onAutoplayBlocked: () => {
					if (!this.mounted || this.userPaused) return;
					this.ytPlaying = false;
					if (this.synth?.ctx.state === "running") {
						this.fadeSynth(true);
						this.setState({ status: "playing", source: "synth" });
					} else {
						this.setState({ status: "blocked" });
						this.attachUnlock();
					}
				},
				onStateChange: ({ data }: { data: number }) => {
					if (!this.mounted) return;
					if (data === 1) {
						this.ytPlaying = true;
						this.detachUnlock();
						this.fadeSynth(false);
						this.setState({ status: "playing", source: "yt", timeSec: this.readCurrentTime() });
						this.startTimeTracker();
					} else if (data === 2 || data === 0) {
						this.ytPlaying = false;
						if (!this.userPaused && this.synth?.ctx.state === "running") {
							this.fadeSynth(true);
							this.setState({ status: "playing", source: "synth" });
						} else if (this.userPaused) {
							this.setState({ status: "paused" });
						}
					}
				},
				onError: () => {
					if (!this.mounted) return;
					this.ytCreating = false;
					this.ytPlaying = false;
					if (this.readyTimer) {
						window.clearTimeout(this.readyTimer);
						this.readyTimer = 0;
					}
					if (!this.userPaused && this.synth?.ctx.state === "running") {
						this.fadeSynth(true);
						this.setState({ status: "playing", source: "synth" });
					} else if (!this.userPaused) {
						this.setState({ status: "blocked" });
						this.attachUnlock();
					}
				},
			};

			// Under COEP require-corp (local dev / Node server), embed with `credentialless` so the browser allows the frame.
			if (window.crossOriginIsolated) {
				const iframe = document.createElement("iframe");
				iframe.id = "shaan-os-music-player";
				iframe.width = "16";
				iframe.height = "16";
				iframe.title = "Ambient music player";
				iframe.allow = "autoplay; encrypted-media";
				iframe.setAttribute("credentialless", "");
				const embedUrl = new URL(`https://www.youtube.com/embed/${videoId}`);
				embedUrl.searchParams.set("autoplay", "1");
				embedUrl.searchParams.set("controls", "0");
				embedUrl.searchParams.set("enablejsapi", "1");
				embedUrl.searchParams.set("loop", "1");
				embedUrl.searchParams.set("origin", window.location.origin);
				embedUrl.searchParams.set("playlist", videoId);
				embedUrl.searchParams.set("playsinline", "1");
				embedUrl.searchParams.set("rel", "0");
				if (startInt > 0) embedUrl.searchParams.set("start", String(startInt));
				iframe.src = embedUrl.toString();
				this.host.replaceChildren(iframe);
				this.player = new window.YT.Player(iframe, { events });
			} else {
				const mountNode = document.createElement("div");
				mountNode.id = "shaan-os-music-player";
				this.host.replaceChildren(mountNode);
				const playerVars: Record<string, number | string> = {
					autoplay: 1,
					controls: 0,
					enablejsapi: 1,
					loop: 1,
					origin: window.location.origin,
					playlist: videoId,
					playsinline: 1,
					rel: 0,
				};
				if (startInt > 0) playerVars.start = startInt;
				this.player = new window.YT.Player(mountNode, {
					videoId,
					playerVars,
					events,
				});
			}
		};

		if (this.readyTimer) window.clearTimeout(this.readyTimer);
		this.readyTimer = window.setTimeout(() => {
			this.readyTimer = 0;
			if (!this.mounted || this.userPaused || this.ytPlaying) return;
			if (this.synth?.ctx.state === "running") {
				this.setState({ status: "playing", source: "synth" });
			} else {
				this.setState({ status: fromUserGesture ? "paused" : "blocked" });
				if (!fromUserGesture) this.attachUnlock();
			}
		}, 4200);

		if (window.YT?.Player) {
			create();
			return;
		}

		const prevReady = window.onYouTubeIframeAPIReady;
		window.onYouTubeIframeAPIReady = () => {
			prevReady?.();
			create();
		};

		if (!document.getElementById("youtube-iframe-api")) {
			const script = document.createElement("script");
			script.id = "youtube-iframe-api";
			script.src = "https://www.youtube.com/iframe_api";
			script.async = true;
			script.onerror = () => {
				script.remove();
				this.ytCreating = false;
				if (!this.mounted || this.userPaused) return;
				if (this.synth?.ctx.state === "running") {
					this.setState({ status: "playing", source: "synth" });
				} else {
					this.setState({ status: "blocked" });
					this.attachUnlock();
				}
			};
			document.head.appendChild(script);
		}
	}

	private onGestureUnlock = (event: Event): void => {
		if (!this.mounted || this.userPaused) {
			this.detachUnlock();
			return;
		}
		const target = event.target as HTMLElement | null;
		if (target?.closest?.("#tb-audio")) return;

		this.detachUnlock();
		if (this.player && this.ytReady) {
			try {
				if (this.player.getPlayerState?.() !== 1) {
					if (this.pendingSeekSec !== null && this.pendingSeekSec > 0.5) {
						this.player.seekTo?.(this.pendingSeekSec, true);
						this.pendingSeekSec = null;
					}
					this.rampYouTubeVolume(this.player, 6, TARGET_VOLUME, 550);
					this.player.playVideo();
				}
			} catch {
				/* synth fallback below */
			}
		} else {
			this.ensureYouTubePlayer(true);
		}
		if (!this.ytPlaying) {
			const ok = this.tryStartSynth(true);
			if (ok) {
				this.setState({ status: "playing", source: "synth" });
				this.startTimeTracker();
			}
		}
	};

	private attachUnlock(): void {
		if (this.unlockAttached || typeof window === "undefined") return;
		this.unlockAttached = true;
		window.addEventListener("pointerdown", this.onGestureUnlock, { passive: true, capture: true });
		window.addEventListener("touchend", this.onGestureUnlock, { passive: true, capture: true });
		window.addEventListener("keydown", this.onGestureUnlock, { passive: true, capture: true });
	}

	private detachUnlock(): void {
		if (!this.unlockAttached || typeof window === "undefined") return;
		this.unlockAttached = false;
		window.removeEventListener("pointerdown", this.onGestureUnlock, true);
		window.removeEventListener("touchend", this.onGestureUnlock, true);
		window.removeEventListener("keydown", this.onGestureUnlock, true);
	}

	private startTimeTracker(): void {
		if (this.tickTimer) return;
		this.tickTimer = window.setInterval(() => {
			if (!this.mounted || this.userPaused) return;
			const cur = this.ytPlaying ? this.readCurrentTime() : Math.round((this.state.timeSec + 2.5) * 10) / 10;
			this.setState({ timeSec: cur });
			saveStoredPrefs({ enabled: true, timeSec: cur, videoId: this.state.videoId });
		}, 2500);
	}

	private stopTimeTracker(): void {
		if (this.tickTimer) {
			window.clearInterval(this.tickTimer);
			this.tickTimer = 0;
		}
	}

	private clearTimers(): void {
		if (this.readyTimer) {
			window.clearTimeout(this.readyTimer);
			this.readyTimer = 0;
		}
		this.stopTimeTracker();
	}
}

export const ambientAudio = new AmbientAudioController();

export function useAmbientAudio(): AmbientAudioState {
	return useSyncExternalStore(ambientAudio.subscribe, ambientAudio.getSnapshot);
}
