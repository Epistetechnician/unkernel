// SPDX-License-Identifier: MIT
// Copyright (C) 2026 Shaan Patel
// The launcher's shaan4d folder: curated research, epistemics, markets,
// essays, physics labs, and system tools for os.shaan4d.xyz.
import { defineGroup } from "../types.ts";
import attractor from "./attractor.ts";
import essays from "./essays.ts";
import lab from "./lab.ts";
import ledger from "./ledger.ts";
import statebook from "./statebook.ts";
import studies from "./studies.ts";

export default defineGroup({
	id: "shaan4d",
	title: "shaan4d",
	desc: "Epistemic ledger, 17 monographs, essays, Statebook markets & Kerr/Lorenz labs",
	icon: { svg: '<g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="9.5" ry="3.5" transform="rotate(-18 12 12)"/></g>' },
	colors: ["#dfd0b2", "#1a1712"],
}, [lab, ledger, studies, essays, statebook, attractor]);
