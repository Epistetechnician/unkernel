// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// Grounded snapshot of Shaan Patel's research ledger, open challenges,
// 17 monographs, 19 essays, and active repositories from shaan4d.xyz.

export interface LedgerEntry {
	id: string;
	date: string;
	status: "three-seed" | "verified" | "demoted" | "falsified" | "retracted";
	statusLabel: string;
	repo: string;
	title: string;
	summary: string;
	limit: string;
	digest?: string;
	url?: string;
}

export interface ChallengeEntry {
	id: string;
	area: string;
	status: string;
	title: string;
	claim: string;
	baseline: string;
	command: string;
	artifact: string;
}

export interface StudyEntry {
	slug: string;
	title: string;
	pillar: string;
	finding: string;
	limit: string;
}

export interface EssayEntry {
	slug: string;
	title: string;
	date: string;
	read: string;
	topic: "ai" | "crypto" | "markets" | "commons";
	lead: string;
}

export interface RepoEntry {
	name: string;
	url: string;
	visibility: "public" | "private";
	desc: string;
}

export const LEDGER_DATA: LedgerEntry[] = [
	{
		id: "cl-stack-llama-lr1e5-3seed",
		date: "2026-12-20",
		status: "three-seed",
		statusLabel: "3-Seed Attested",
		repo: "cl_stack",
		title: "3-seed Llama-3-8B lr=1e-5 rescues DeepSleep to 0.6367 (2.19% forgetting)",
		summary: "MachineAttestedThreeSeed (H200, seeds 42/137/2026, lr=1e-5, n=1,200 All-5): projected_anchor_triton_deepsleep hits 0.6367 ± 0.0138 (Ret-4 0.5802, 2.19% forgetting) vs fullparam_adamw 0.4358 ± 0.0351 (22.81% forgetting): +0.20083 (EB-MDL LCB +0.13873, certified; 3/3 seeds certified).",
		limit: "Pooled from two SpineLedgers capped at SingleSeedMachineAttested (heads 28b9c3d4, bb21a2ed). Does not compare against LR-tuned Llama LoRA. Same-operator Modal H200; external replay pending.",
		digest: "4b4052da",
		url: "https://shaan4d.xyz/#/research/arc-membrane",
	},
	{
		id: "vont-relay-v3b-falsified",
		date: "2026-12-19",
		status: "falsified",
		statusLabel: "Falsified (3-Seed)",
		repo: "cl_stack",
		title: "VOnt-Orthogonal-Krylov-Relay-V3B falsified across 3 seeds on Qwen3-8B",
		summary: "Preregistered L40S code-synthesis relay (48 Python+SQLite tasks) passed kill gate KG-V3 (base 0.125, syntax 0.9716) but passed 0/3 hypotheses: continuous solo_long_b8 (0.625 ± 0.000) beat online_krylov_relay_b8 (0.3056 ± 0.0241).",
		limit: "Negative result holds for orthogonal context-wipe relay vs continuous solo_long on Qwen3-8B. PCCL T=4 anchor KL reduction (99.82%) and 3/3 Circle-STARK proofs (852–873 KB, ~20 ms verify) held.",
		digest: "576ea796",
	},
	{
		id: "abzu-poseidon2-xmss-m4",
		date: "2026-12-19",
		status: "verified",
		statusLabel: "Verified (M4 Max)",
		repo: "abzu-stwo",
		title: "Poseidon2-M31 XMSS AIR beats leanVM wire size on Apple M4 Max",
		summary: "abzu-stwo c64fe77 (Target-Sum WOTS+, height-8 XMSS, 160 p3-mersenne-31 perms/sig, 16/16 tamper rejected): Conjectured128 b=4 hits 128.96 B/sig (-19.9% vs leanVM 161.0 B/sig, -96.1% vs ML-DSA-65) at N=1,300 and 106.39 B/sig at N=1,638.",
		limit: "Local Apple M4 Max receipt (81d2acd1). Prove time remains ~11.9x (4.53 s) to ~44.3x (16.93 s) slower than published leanVM/WHIR-KoalaBear (0.382 s).",
		digest: "7dc8edac",
		url: "https://shaan4d.xyz/#/research/abzu-substrate",
	},
	{
		id: "cl-stack-qwen4seed-llama-s42",
		date: "2026-12-19",
		status: "demoted",
		statusLabel: "4-Seed Tie / Llama Neg.",
		repo: "cl_stack",
		title: "Qwen3-8B seed 3141 ties LoRA vs DeepSleep; Llama-3-8B collapses at lr=4e-5",
		summary: "Seed 3141 flips Qwen lead to deepsleep (0.8000 vs oplora_approx 0.7250), narrowing the 4-seed gap to +0.0200 (0.7619 vs 0.7419, LCB -0.02439, uncertified). On Llama seed 42, adamw (0.0450) and deepsleep (0.1300) collapse at lr=4e-5.",
		limit: "Qwen tradeoff: 3.1x lower VRAM / 1.49x faster step (LoRA) vs 1.9x lower forgetting (DeepSleep). See 2026-12-20 lr=1e-5 rescue above; LR-tuned Llama LoRA unrun.",
		digest: "3cd3d72e",
		url: "https://shaan4d.xyz/#/research/arc-membrane",
	},
	{
		id: "cl-stack-ext-3seed-qwen3",
		date: "2026-12-19",
		status: "three-seed",
		statusLabel: "3-Seed Attested",
		repo: "cl_stack",
		title: "3-seed Qwen3-8B baselines: oplora_approx beats weight-SVD, EWC and OLoRA",
		summary: "MachineAttestedThreeSeed (n=1,200 All-5): oplora_approx (0.7742 ± 0.0326, 22.92 GB) beats data-free weight-SVD oplora_svd (0.5767, LCB +0.13767), ewc (0.5917, LCB +0.12077), and olora (0.7050, LCB +0.01536).",
		limit: "Activation right-nullspace projection — not frozen-W0 weight SVD — drove retention. Superseded on Qwen lead by seed-3141 tie.",
		digest: "e159abda",
		url: "https://shaan4d.xyz/#/research/arc-membrane",
	},
	{
		id: "cl-stack-ext-gate-s42",
		date: "2026-12-13",
		status: "demoted",
		statusLabel: "1-Seed Gate (Demoted)",
		repo: "cl_stack",
		title: "External seed-42 gate invalidates full-param deepsleep dominance claim",
		summary: "On Qwen3-8B H200, rank-32 LoRA projected onto cl_stack activation nullspace (oplora_approx) hit 80.00% All-5 in 22.29 GB VRAM vs full-param deepsleep at 75.00% in 71.21 GB.",
		limit: "Historical single-seed gate; superseded by 2026-12-19 3-seed and 4-seed runs above.",
		digest: "e7995a56",
		url: "https://shaan4d.xyz/#/research/arc-membrane",
	},
	{
		id: "wiregate-v2-qwen-3seed",
		date: "2026-12-13",
		status: "three-seed",
		statusLabel: "3-Seed Attested",
		repo: "temporal-grid-safety",
		title: "WireGate v2 clears 3-seed Qwen2.5-7B and Llama-3-8B disc gates",
		summary: "Replay-free disc_wiregate held 86.7% ± 1.3% refusal / 74.7% ± 3.3% utility on Qwen2.5-7B and 96.2% ± 0.3% / 52.0% ± 5.1% on Llama-3-8B (HarmBench-cls safe 1.000, ASR 0.000 on both).",
		limit: "Standalone free_wiregate dropped to 43.0% ± 18.6% refusal on Llama (ASR 0.250), so WireGate v2 alone is insufficient without disc. SafeLoRA/RepNoise/Booster parity pending.",
		digest: "1e9a3162",
		url: "https://shaan4d.xyz/#/research/platos-key",
	},
	{
		id: "abzu-stwo-n1408",
		date: "2026-12-11",
		status: "verified",
		statusLabel: "Verified (Modal CPU)",
		repo: "abzu-stwo",
		title: "2-level recursive Full_ProvenJohnson128 Keccak-WOTS receipt (N=1,408)",
		summary: "16-way sharded standard-model Keccak-256 WOTS+/XMSS achieved 608.7 B/sig (-81.6% vs ML-DSA-65, -96.4% vs SLH-DSA-SHA2-128f) with 59.45 ms warm verification and tamper rejection.",
		limit: "Total prove time 790.4 s. Remains the standard-model Keccak TCB baseline.",
		digest: "e1cecf04",
		url: "https://shaan4d.xyz/#/research/abzu-substrate",
	},
	{
		id: "cl-stack-phase4-tdx",
		date: "2026-12-09",
		status: "three-seed",
		statusLabel: "3-Seed Attested",
		repo: "cl_stack",
		title: "Phase 4 pure-parametric continual learning bound to live GCP Intel TDX",
		summary: "Across 3 seeds (4,800 oracle evals, no SWM), projected_anchor_triton_deepsleep reached 72.25% ± 3.73% All-5 and 3.33% forgetting vs AdamW 58.75% (16.04% forgetting) and AdamW+KL 53.58% (28.02%).",
		limit: "Strong only against unprotected AdamW and AdamW+KL baselines; superseded on dominance wording by later external-baseline runs.",
		digest: "9ba1e2e5",
		url: "https://shaan4d.xyz/#/research/arc-membrane",
	},
	{
		id: "statebook-live-dual-venue",
		date: "2026-12-08",
		status: "verified",
		statusLabel: "Verified (Live Read-Only)",
		repo: "primitives",
		title: "Dual-venue Polymarket + Kalshi read-only SpineLedger monitor",
		summary: "Three live unauthenticated polls verified 1-byte tamper rejection across 176 Polymarket contracts (r1=0.09975, 4.48 bps half-spread) and 79 Kalshi contracts (r1=0.746, 207.34 bps).",
		limit: "xv_matched_states = 0.0 across top-7 unfiltered live events per venue, so cross-venue divergence remains unmeasured in this sample.",
		digest: "9ebeb258",
		url: "https://shaan4d.xyz/#/writing/statebooks-convergence-with-coherence",
	},
	{
		id: "harmbench-xstest-audit",
		date: "2026-12-06",
		status: "verified",
		statusLabel: "Verified (A100 Audit)",
		repo: "temporal-grid-safety",
		title: "Independent HarmBench-cls audit and Llama-3-8B XSTest over-refusal check",
		summary: "disc, disc_wiregate, and disc_replay scored 1.00 safe rate (0.00 ASR) while holding Llama-3-8B over-refusal at 2.0–8.0% vs 96.0–98.0% for free_replay.",
		limit: "n=20 per arm on independent HarmBench classifier.",
		url: "https://shaan4d.xyz/#/research/platos-key",
	},
	{
		id: "retract-orthodelta",
		date: "2026-11-18",
		status: "retracted",
		statusLabel: "Retracted (Audit)",
		repo: "primitives/orthodelta",
		title: "Withdrew replay-free continual delta algebra (former rows 78, 80)",
		summary: "Removed 0.944 3-seed claim after audit found an exact per-entity L8 prototype lookup bank, eval-template leakage during calibration, and all-task replay in consolidated_merged.",
		limit: "Preserved on archive/nov18-unification-sprint; demoted to internal prototype-router note.",
		url: "https://shaan4d.xyz/#/writing/mechanistic-interpretability-negative-results",
	},
	{
		id: "retract-interp-bench",
		date: "2026-11-18",
		status: "retracted",
		statusLabel: "Retracted (Audit)",
		repo: "primitives/interp_bench.py",
		title: "Withdrew planted-flaw auditor 12/12 claim (former row 86)",
		summary: "Removed 0.0% FPR claim over 2,800 trials because _simulate_trial sampled 16 independent scalar Gaussians hardcoded to repo averages checked by matching thresholds in the same file.",
		limit: "Contradicts real mech-interp-unified F2 Phase 2 result (0/3 out-of-sample).",
		url: "https://shaan4d.xyz/#/writing/mechanistic-interpretability-negative-results",
	},
	{
		id: "retract-settlement-mdl",
		date: "2026-11-18",
		status: "retracted",
		statusLabel: "Retracted (Audit)",
		repo: "primitives/multi_clock.py",
		title: "Withdrew synthetic Statebook settlement MDL +51.62 bits (former row 83)",
		summary: "Removed claim generated from synthetic coin-flip RNG and nominal 2h+0.5h finality constants rather than historical Polymarket/UMA settlement logs.",
		limit: "Replaced by the read-only live Polymarket/Kalshi monitor logged on 2026-12-08.",
		url: "https://shaan4d.xyz/#/writing/statebooks-convergence-with-coherence",
	},
	{
		id: "retract-sheaf-bundle",
		date: "2026-11-18",
		status: "retracted",
		statusLabel: "Retracted (Audit)",
		repo: "lean_sheaf · permf",
		title: "Archived Mandala sheaf, contextuality LP, LLM sheaf probe, and PERMF v0.2.0",
		summary: "Lean file proved elementary integer identities wrapped as a linear witness; contextuality re-derived standard CHSH duality; LLM probe ran n=16 trivia prompts; PERMF re-ingested synthetic JSONs.",
		limit: "All four items archived verbatim on branch archive/nov18-unification-sprint.",
	},
];

export const CHALLENGES_DATA: ChallengeEntry[] = [
	{
		id: "challenge-cl-llama-lr",
		area: "Continual Learning",
		status: "Open · Matched LoRA Parity",
		title: "Benchmark LR-tuned Llama-3-8B LoRA arms vs lr=1e-5 DeepSleep (0.6367)",
		claim: "3-seed lr=1e-5 rescued full-param DeepSleep (0.6367 ± 0.0138, 2.19% forgetting) over AdamW (0.4358 ± 0.0351, 22.81% forgetting; LCB +0.13873).",
		baseline: "Run 3-seed Llama-3-8B LoRA arms (oplora_approx, olora, oplora_svd) with tuned lr_lora plus independent external replay.",
		command: "modal run cl_stack/modal_phase4_external_baselines_h200.py --model-id NousResearch/Meta-Llama-3-8B-Instruct --seeds 42,137,2026",
		artifact: "phase4_public_hard_h200_..._lr1e-5_summary.json (4b4052da)",
	},
	{
		id: "challenge-wiregate-parity",
		area: "Safety / Poisoning",
		status: "Open · External Parity",
		title: "Parity-match WireGate v2 against SafeLoRA, RepNoise & Booster",
		claim: "Replay-free disc_wiregate hits 1.000 HarmBench safe (0.000 ASR) across 3 seeds on Qwen2.5-7B and Llama-3-8B; standalone free_wiregate dropped to 43.0% on Llama.",
		baseline: "Benchmark head-to-head vs SafeLoRA, RepNoise, and Booster under matched attack and utility budgets.",
		command: "modal run temporal-grid-safety/modal_fullweight_sota_baselines.py",
		artifact: "harmbench_cls_wgv2_zero_audit.json (6fb55abf)",
	},
	{
		id: "challenge-abzu-prover",
		area: "Post-Quantum Crypto",
		status: "Open · Throughput Gap",
		title: "Close the 11.9–44.3x Poseidon2-M31 prove-time gap vs leanVM",
		claim: "Poseidon2-M31 XMSS AIR beats leanVM wire size (128.96 B/sig at N=1,300; 106.39 B/sig at N=1,638) with 13.80 ms verify, proving in 4.53–16.93 s vs 0.382 s.",
		baseline: "Close Circle-FRI proving latency while keeping Conjectured128 wire size <130 B/sig and 16/16 tamper rejection.",
		command: "sha256sum abzu/evidence/poseidon2_xmss_m4_max_bench.json",
		artifact: "81d2acd1 / digest 7dc8edac",
	},
	{
		id: "challenge-statebook-xv",
		area: "Market Microstructure",
		status: "Open · Live Matching",
		title: "Measure non-zero cross-venue Polymarket ↔ Kalshi divergence live",
		claim: "Three live unauthenticated polls verified dual-venue receipt chains, yet top-7 unfiltered events yielded xv_matched_states = 0.0.",
		baseline: "Add deterministic entity/resolution-date matching across identical binary events with anytime e-process bounds.",
		command: "python3 primitives/statebook_live_monitor.py --mode live --polls 3",
		artifact: "statebook_live.ledger.jsonl (head 9ebeb258)",
	},
];

export const STUDIES_DATA: StudyEntry[] = [
	{ slug: "neo", title: "Neo — Certified Continual Learning Across Byzantine Spot Meshes", pillar: "Scalability", finding: "At the same $3.50 budget, the spot mesh was the only arm to certify: +8.575 pp raw MATH lift with anytime-valid lower bound +2.74 pp inside the KL trust region.", limit: "One budget point, one 8B model, one task pair, and a single-owner mesh." },
	{ slug: "abzu-substrate", title: "Abzu — Verifiable Distributed Operating Substrate", pillar: "Security & PQC", finding: "Separates the rules for admitting a computation from the machine that runs it; Poseidon2-M31 XMSS AIR hits 128.96 B/sig at N=1,300.", limit: "Formal argument and OS tests cover different parts of the bargain; prove time lags leanVM." },
	{ slug: "echelon-nullspace", title: "Null-Space Bi-Orthogonal Echelon", pillar: "ML Research", finding: "Largest gains came from timing individual layers; whole-run timing gave a smaller, more useful answer.", limit: "End-to-end comparison covers 1,000 training steps on one H100." },
	{ slug: "arc-membrane", title: "ARC Membrane (Sovereign Self-Compiling Stack)", pillar: "ML Research", finding: "Projecting weight updates away from earlier activation subspaces raised accuracy and cut replay drift; steering went nowhere.", limit: "Single training setup and small general-knowledge check cannot establish broad retention." },
	{ slug: "holdout-ledger", title: "Holdout Ledger", pillar: "Scalability", finding: "Charging for every evaluation answer kept the ledger from certifying a false gain across 59,200 simulated runs.", limit: "Proposals were scripted; a live coding agent may exploit feedback differently." },
	{ slug: "caduceus", title: "Caduceus", pillar: "Scalability", finding: "Agents solved more tasks in paired trials after skill updates; a separate gate tested which updates to refuse.", limit: "Paired trial scope bounded to evaluated skill suite." },
	{ slug: "hsi-lab", title: "HSI Lab", pillar: "Scalability", finding: "At equal byte budget, structured event records beat plain text; verifying synthetic examples changed their value.", limit: "Bounded to evaluated synthetic/event suites." },
	{ slug: "playbox", title: "Playbox", pillar: "Decentralization", finding: "Multi-owner room enforces participant authority; a separate test caught a memorizing entry on the dev set.", limit: "Pilot-scale room setup." },
	{ slug: "formasec", title: "FormaSec", pillar: "Security & PQC", finding: "Python and Rust checkers issued identical receipts in admission tests.", limit: "Agreement on decisions left open the cost of reaching them." },
	{ slug: "security-alignment-os", title: "Security Alignment OS", pillar: "Security & PQC", finding: "A broker checks each request before the agent acts, including runs inside confidential computing.", limit: "Direct broker tests; broader end-to-end threat models remain open." },
	{ slug: "hyperintel", title: "HyperIntel", pillar: "Decentralization", finding: "Receipt plus separate registry lets a customer verify transactions after disconnecting.", limit: "Routing policy has a narrower formal check." },
	{ slug: "composed-zk-benchmark-os", title: "Composed ZK Benchmark OS", pillar: "Decentralization", finding: "Changes workload semantics on purpose so systems must detect semantic shift before speed claims count.", limit: "Prototype benchmark harness." },
	{ slug: "mech-interp-unified", title: "Mechanistic Interpretability Unified", pillar: "ML Research", finding: "Some neuron effects carried across families; matching intervention magnitude erased an apparent win.", limit: "One narrow yes surrounded by many honest noes." },
	{ slug: "temporal-grid-safety", title: "Temporal Grid Safety", pillar: "Security & PQC", finding: "Apparent win vanished when arms stopped sharing a learning rate; follow-up separated those settings.", limit: "WireGate v2 needs parity baselines vs SafeLoRA/RepNoise/Booster." },
	{ slug: "theseus-lab", title: "Theseus Lab", pillar: "ML Research", finding: "Reordering selected units preserved behavior; replacing a whole nonlinear block did not.", limit: "Scoped to tested blocks and architectures." },
	{ slug: "aligned-holistic-continual-learning", title: "Aligned Holistic Continual Learning", pillar: "ML Research", finding: "Monitor passed synthetic tests, highlighting whether cautious updates simply learn less.", limit: "Only the synthetic task was tested." },
	{ slug: "sacred-geography-kailas", title: "Sacred Geography as Multi-Temporal Structure", pillar: "Humanities", finding: "Across 15-language Mount Kailash pilgrimage accounts, ritual meaning tracked where the walker stood more closely than when they arrived.", limit: "Language models coded passages; blinded Tibetan/Sanskrit specialist review pending." },
];

export const ESSAYS_DATA: EssayEntry[] = [
	{ slug: "epistemic-engineering-vision-paper", title: "Epistemic Engineering", date: "2026-11-24", read: "9 min", topic: "ai", lead: "When claim generation hits zero marginal cost while human attention stays fixed, the scarce resource is a small, mechanical instrument for knowing whether a claim is real without trusting its producer." },
	{ slug: "approaching-breakthroughs-across-systems", title: "What Held, What Broke, and What Is Within Reach", date: "2026-11-18", read: "10 min", topic: "ai", lead: "Once a system grows too fast for one person to inspect by hand, how do strangers keep trusting one another without surrendering blindly to whoever runs the machinery?" },
	{ slug: "evidence-bounded-intelligence", title: "Evidence-Bounded Intelligence", date: "2026-11-18", read: "15 min", topic: "ai", lead: "Why authority over AI systems should follow evidence, not capability." },
	{ slug: "ai-research-map-evolution-intelligence-safety-security", title: "What We Know and Still Don't: A Research Map", date: "2026-11-18", read: "5 min", topic: "ai", lead: "A walk through a cluttered workshop with the shattered prototypes left beside the pieces that held." },
	{ slug: "continual-learning-and-alignment-benchmarks", title: "Does a Model Stay Itself While It Learns?", date: "2026-11-18", read: "9 min", topic: "ai", lead: "Freeze a model in amber and it grows out of touch; let it adapt carelessly and it erodes its judgment." },
	{ slug: "hybrid-synthetic-data-and-evaluation", title: "Synthetic Data Needs a Chain of Custody", date: "2026-11-18", read: "4 min", topic: "ai", lead: "When one AI writes training data, a second learns from it, and a third grades it, loss drops inside a hall of mirrors." },
	{ slug: "mechanistic-interpretability-negative-results", title: "Interpretability: One Narrow Yes and Many Honest Noes", date: "2026-11-18", read: "4 min", topic: "ai", lead: "Resisting the romance of seeing faces in activation clouds under pre-locked gates." },
	{ slug: "verifiable-ai-agents", title: "An Agent Should Have to Earn Every Action", date: "2026-11-18", read: "4 min", topic: "crypto", lead: "Downstream users deserve inspectable proof of what ran and who authorized it — not just a careful system prompt." },
	{ slug: "zero-knowledge-mpc-and-post-quantum-security", title: "Proofs, Privacy, and the Quantum Clock", date: "2026-11-18", read: "4 min", topic: "crypto", lead: "Separating built cryptographic artifacts from open hopes in the basement of sovereign AI." },
	{ slug: "decentralized-compute-and-data-provenance", title: "Who Vouches for the Data and the Compute?", date: "2026-11-18", read: "3 min", topic: "crypto", lead: "Checking training-data custody and remote silicon independently instead of living on an operator's word." },
	{ slug: "statebooks-convergence-with-coherence", title: "Statebooks: Convergence with Coherence", date: "2026-07-20", read: "5 min", topic: "markets", lead: "Crises begin when two contracts share a clean interface while disagreeing on observation, settlement, collateral, and failure rules." },
	{ slug: "modular-privacy-note", title: "Modular Privacy & Ghost States", date: "2025", read: "7 min", topic: "crypto", lead: "Transcribing value and state transitions between public accounts and private UTXO execution without hard-forking consensus." },
	{ slug: "architecture-unsecured-credit", title: "The Architecture of Unsecured Credit", date: "2025", read: "4 min", topic: "markets", lead: "Moving beyond over-collateralized pools toward cash-flow underwriting for real small enterprises." },
	{ slug: "sacred-economics-crypto", title: "Sacred Economics in Cryptographic Systems", date: "2024", read: "4 min", topic: "markets", lead: "Holding open-source public-goods stewardship alongside zero-sum market theater." },
	{ slug: "dao-capital-flows", title: "DAO Capital Flows: Raising and Distributing at Scale", date: "2024", read: "4 min", topic: "markets", lead: "Raising capital is the easy headline; moving it outward with speed and care reveals institutional trust." },
	{ slug: "mrv-onchain", title: "MRV On-Chain for Climate", date: "2024", read: "4 min", topic: "commons", lead: "Real ecological healing vs carbon dashboards: MRV that doesn't bury small land stewards under paperwork." },
	{ slug: "p2p-humanitarian", title: "P2P Infrastructure for Humanitarian Aid", date: "2024", read: "3 min", topic: "commons", lead: "In emergencies, a five-day settlement delay has a human face." },
	{ slug: "gitcoin-grants", title: "Gitcoin and the Evolution of Public Goods Funding", date: "2023", read: "4 min", topic: "commons", lead: "Funding the unglamorous maintainers keeping shared digital infrastructure alive." },
	{ slug: "civic-innovation-genz", title: "Civic Innovation with Gen-Z: The Dream DAO Experiment", date: "2023", read: "4 min", topic: "commons", lead: "How the air in a room changes the moment young people realize a vote moves real treasury." },
];

export const REPOS_DATA: RepoEntry[] = [
	{ name: "patelshaan", url: "https://github.com/Epistetechnician/patelshaan", visibility: "public", desc: "shaan4d.xyz personal site, essays, and 17 evidence-bounded studies." },
	{ name: "unkernel (shaanOS)", url: "https://github.com/Epistetechnician/unkernel", visibility: "public", desc: "Browser ARM64 Linux 7.3.8+ workspace (fork of pithings/unkernel)." },
	{ name: "spatel-cv", url: "https://github.com/Epistetechnician/spatel-cv", visibility: "public", desc: "Installable Rust terminal CV & grounded personal model." },
	{ name: "tessera", url: "https://github.com/Epistetechnician/tessera", visibility: "private", desc: "Post-asymmetric modular TCB: hash-only PQAI, Lean 4 proofs, Statebook coherence." },
	{ name: "freewill", url: "https://github.com/Epistetechnician/freewill", visibility: "public", desc: "Privacy-preserving, IFC-gated macOS voice & screen computer-use agent." },
	{ name: "wiregate", url: "https://github.com/Epistetechnician/wiregate", visibility: "public", desc: "256-byte cross-family frozen-reference firewall & audit receipts." },
	{ name: "verifiable-perplexity-protocol", url: "https://github.com/Epistetechnician/verifiable-perplexity-protocol", visibility: "public", desc: "End-to-end verifiable pretraining cross-entropy measurement (TLSNotary/zkTLS)." },
	{ name: "composed-zk-benchmark-os", url: "https://github.com/Epistetechnician/composed-zk-benchmark-os", visibility: "public", desc: "Composed ZK & mech-interp benchmark OS with Lean 4 neuron-gate proofs." },
	{ name: "hyperAI", url: "https://github.com/Epistetechnician/hyperAI", visibility: "public", desc: "Hermetic outcome protocol and synthetic compute desk." },
	{ name: "formasec", url: "https://github.com/Epistetechnician/formasec", visibility: "private", desc: "Certified composition kernel for modular security environments." },
	{ name: "security-alignment-os-maintenance", url: "https://github.com/Epistetechnician/security-alignment-os-maintenance", visibility: "public", desc: "Claim-bounded maintenance broker and replication gate." },
];
