import {
	FEATURE_KEYS,
	FEATURE_LABELS,
	PLATFORM_LABELS,
	SUPPORT_LEVEL_META,
	type FeatureKey,
	type MaintenanceStatus,
	type PKMTool,
	type Platform,
	type SupportLevel,
	type TrustNote
} from '$lib/schema/tool';

export type PreferenceLevel = 'dc' | 'nth' | 'mh';

export type CoreCriterionKey =
	| 'active_development'
	| 'works_offline'
	| 'self_hostable'
	| 'open_source'
	| 'subscription_free'
	| 'e2ee'
	| 'plain_text_export';

export const CORE_CRITERIA_META: Record<
	CoreCriterionKey,
	{ label: string; hint: string }
> = {
	active_development: {
		label: 'In active development',
		hint: 'Actively maintained with recent releases and commits'
	},
	works_offline: {
		label: 'Works offline',
		hint: 'Reliable reading and writing without an internet connection'
	},
	self_hostable: {
		label: 'Can be self-hosted',
		hint: 'Run your own sync/web server or store files locally without vendor cloud'
	},
	open_source: {
		label: 'Open source',
		hint: 'OSI-approved open-source license (excludes proprietary & source-available)'
	},
	subscription_free: {
		label: 'Subscription-free',
		hint: 'Free OSS, usable free tier, or one-time purchase (no mandatory subscription)'
	},
	e2ee: {
		label: 'End-to-end encrypted (E2EE)',
		hint: 'Default or optional E2EE so the vendor cannot read your notes'
	},
	plain_text_export: {
		label: 'Plain-text / Markdown export',
		hint: 'Clean exit path without proprietary format lock-in'
	}
};

export const CORE_CRITERION_KEYS = Object.keys(CORE_CRITERIA_META) as CoreCriterionKey[];

export const ALL_PLATFORMS: Platform[] = [
	'macos',
	'windows',
	'desktop_oss',
	'web',
	'ios',
	'android'
];

export const QUIZ_FEATURE_KEYS: FeatureKey[] = FEATURE_KEYS.filter(
	(k) => k !== 'local_storage'
);

export interface QuizState {
	platforms: Record<Platform, PreferenceLevel>;
	core: Record<CoreCriterionKey, PreferenceLevel>;
	features: Partial<Record<FeatureKey, PreferenceLevel>>;
}

export interface MatchReason {
	key: string;
	label: string;
	weight: number;
	detail?: string;
}

export interface MatchCaveat {
	key: string;
	label: string;
	weight: number;
	multiplier: number;
	reason: string;
	source_url?: string;
}

export interface ScoredTool {
	tool: PKMTool;
	score: number;
	rawScore: number;
	healthPenalty: number;
	whyItFits: MatchReason[];
	caveats: MatchCaveat[];
	warningTrustNotes: TrustNote[];
}

export interface ConstraintRelaxation {
	constraintKey: string;
	label: string;
	unlockedCount: number;
	relax: (state: QuizState) => QuizState;
}

export interface EvaluationResult {
	matches: ScoredTool[];
	eliminatedCount: number;
	relaxationSuggestions: ConstraintRelaxation[];
}

export function createDefaultQuizState(): QuizState {
	return {
		platforms: {
			macos: 'dc',
			windows: 'dc',
			desktop_oss: 'dc',
			web: 'dc',
			ios: 'dc',
			android: 'dc'
		},
		core: {
			active_development: 'dc',
			works_offline: 'dc',
			self_hostable: 'dc',
			open_source: 'dc',
			subscription_free: 'dc',
			e2ee: 'dc',
			plain_text_export: 'dc'
		},
		features: {}
	};
}

export function isSelfHostable(tool: PKMTool): boolean {
	if (
		tool.features.local_storage.status === 'self_hosted_only' ||
		tool.features.cloud_storage.status === 'self_hosted_only' ||
		tool.features.cross_device_sync.status === 'self_hosted_only'
	) {
		return true;
	}
	if (tool.features.local_storage.status === 'native_free') {
		if (tool.license_type !== 'proprietary') return true;
		if (tool.features.cloud_storage.status === 'none' || tool.slug === 'obsidian') return true;
	}
	return false;
}

export function getActivityRank(status: MaintenanceStatus): number {
	switch (status) {
		case 'active':
			return 4;
		case 'slowing':
			return 3;
		case 'maintenance_mode':
			return 2;
		case 'abandoned':
			return 1;
	}
}

export function getActivityMultiplier(status: MaintenanceStatus): number {
	switch (status) {
		case 'active':
			return 1.0;
		case 'slowing':
			return 0.4;
		case 'maintenance_mode':
			return 0.1;
		case 'abandoned':
			return 0.0;
	}
}

const DEFAULT_MULTIPLIERS: Record<SupportLevel, number> = {
	native_free: 1.0,
	native_paid: 0.75,
	plugin: 0.65,
	self_hosted_only: 0.5,
	limited_buggy: 0.25,
	planned: 0.0,
	none: 0.0
};

export function getSupportMultiplier(
	status: SupportLevel,
	options: { subscriptionFreeMustHave: boolean }
): number {
	if (options.subscriptionFreeMustHave && status === 'native_paid') {
		return 0.0;
	}
	return DEFAULT_MULTIPLIERS[status];
}

export function getHealthPenalty(status: MaintenanceStatus): number {
	switch (status) {
		case 'active':
			return 0;
		case 'slowing':
			return 5;
		case 'maintenance_mode':
			return 15;
		case 'abandoned':
			return 30;
	}
}

export function passesMustHaves(tool: PKMTool, state: QuizState): boolean {
	// 1. Platforms
	for (const p of ALL_PLATFORMS) {
		if (state.platforms[p] === 'mh' && !tool.platforms.includes(p)) {
			return false;
		}
	}

	// 2. Core criteria
	if (state.core.active_development === 'mh' && tool.health.maintenance_status !== 'active') {
		return false;
	}
	if (state.core.works_offline === 'mh' && !tool.offline_first) {
		return false;
	}
	if (state.core.self_hostable === 'mh' && !isSelfHostable(tool)) {
		return false;
	}
	if (state.core.open_source === 'mh' && tool.license_type !== 'open_source_osi') {
		return false;
	}
	if (state.core.subscription_free === 'mh' && tool.pricing_model === 'subscription_only') {
		return false;
	}
	if (
		state.core.e2ee === 'mh' &&
		tool.encryption !== 'e2ee_default' &&
		tool.encryption !== 'e2ee_optional'
	) {
		return false;
	}
	if (
		state.core.plain_text_export === 'mh' &&
		(tool.plain_text_export === 'none' ||
			tool.plain_text_export === 'limited_buggy' ||
			tool.plain_text_export === 'planned')
	) {
		return false;
	}

	// 3. Features
	const subFreeMH = state.core.subscription_free === 'mh';
	for (const [rawKey, level] of Object.entries(state.features)) {
		if (level !== 'mh') continue;
		const key = rawKey as FeatureKey;
		const status = tool.features[key].status;
		if (status === 'none' || status === 'planned') return false;
		if (subFreeMH && status === 'native_paid') return false;
	}

	return true;
}

export function computeRelaxationSuggestions(
	tools: PKMTool[],
	state: QuizState
): ConstraintRelaxation[] {
	const suggestions: ConstraintRelaxation[] = [];

	for (const p of ALL_PLATFORMS) {
		if (state.platforms[p] !== 'mh') continue;
		const relax = (s: QuizState): QuizState => ({
			...s,
			platforms: { ...s.platforms, [p]: 'nth' }
		});
		const unlockedCount = tools.filter((t) => passesMustHaves(t, relax(state))).length;
		if (unlockedCount > 0) {
			suggestions.push({
				constraintKey: `platform:${p}`,
				label: `Platform: ${PLATFORM_LABELS[p]}`,
				unlockedCount,
				relax
			});
		}
	}

	for (const key of CORE_CRITERION_KEYS) {
		if (state.core[key] !== 'mh') continue;
		const relax = (s: QuizState): QuizState => ({
			...s,
			core: { ...s.core, [key]: 'nth' }
		});
		const unlockedCount = tools.filter((t) => passesMustHaves(t, relax(state))).length;
		if (unlockedCount > 0) {
			suggestions.push({
				constraintKey: `core:${key}`,
				label: CORE_CRITERIA_META[key].label,
				unlockedCount,
				relax
			});
		}
	}

	for (const [rawKey, level] of Object.entries(state.features)) {
		if (level !== 'mh') continue;
		const key = rawKey as FeatureKey;
		const relax = (s: QuizState): QuizState => ({
			...s,
			features: { ...s.features, [key]: 'nth' }
		});
		const unlockedCount = tools.filter((t) => passesMustHaves(t, relax(state))).length;
		if (unlockedCount > 0) {
			suggestions.push({
				constraintKey: `feature:${key}`,
				label: FEATURE_LABELS[key].label,
				unlockedCount,
				relax
			});
		}
	}

	return suggestions.sort((a, b) => b.unlockedCount - a.unlockedCount);
}

interface CriterionEval {
	key: string;
	label: string;
	weight: number;
	multiplier: number;
	fitDetail?: string;
	caveatReason?: string;
	source_url?: string;
}

export function scoreTool(tool: PKMTool, state: QuizState): ScoredTool {
	const criteria: CriterionEval[] = [];
	const subFreeMH = state.core.subscription_free === 'mh';

	// 1. Platforms
	for (const p of ALL_PLATFORMS) {
		const level = state.platforms[p];
		if (level === 'dc') continue;
		const weight = level === 'mh' ? 3 : 1;
		const has = tool.platforms.includes(p);
		criteria.push({
			key: `platform:${p}`,
			label: PLATFORM_LABELS[p],
			weight,
			multiplier: has ? 1.0 : 0.0,
			fitDetail: has ? `Available on ${PLATFORM_LABELS[p]}` : undefined,
			caveatReason: has ? undefined : `Not available on ${PLATFORM_LABELS[p]}`
		});
	}

	// 2. Core criteria
	if (state.core.active_development !== 'dc') {
		const weight = state.core.active_development === 'mh' ? 3 : 1;
		const mult = getActivityMultiplier(tool.health.maintenance_status);
		criteria.push({
			key: 'active_development',
			label: 'In active development',
			weight,
			multiplier: mult,
			fitDetail: mult === 1 ? 'Actively developed' : undefined,
			caveatReason:
				mult < 1
					? `Development status is "${tool.health.maintenance_status.replace('_', ' ')}"`
					: undefined
		});
	}

	if (state.core.works_offline !== 'dc') {
		const weight = state.core.works_offline === 'mh' ? 3 : 1;
		const ok = tool.offline_first;
		criteria.push({
			key: 'works_offline',
			label: 'Works offline',
			weight,
			multiplier: ok ? 1.0 : 0.0,
			fitDetail: ok ? 'Works offline' : undefined,
			caveatReason: ok ? undefined : 'Cloud-dependent; limited or no offline support'
		});
	}

	if (state.core.self_hostable !== 'dc') {
		const weight = state.core.self_hostable === 'mh' ? 3 : 1;
		const ok = isSelfHostable(tool);
		criteria.push({
			key: 'self_hostable',
			label: 'Can be self-hosted',
			weight,
			multiplier: ok ? 1.0 : 0.0,
			fitDetail: ok ? 'Can be self-hosted or stored locally' : undefined,
			caveatReason: ok ? undefined : 'Vendor-hosted cloud only (cannot be self-hosted)'
		});
	}

	if (state.core.open_source !== 'dc') {
		const weight = state.core.open_source === 'mh' ? 3 : 1;
		const mult =
			tool.license_type === 'open_source_osi'
				? 1.0
				: tool.license_type === 'source_available'
					? 0.4
					: 0.0;
		criteria.push({
			key: 'open_source',
			label: 'Open source',
			weight,
			multiplier: mult,
			fitDetail: mult === 1 ? 'OSI-approved open-source license' : undefined,
			caveatReason:
				mult === 0.4
					? 'Source-available license, not OSI open source'
					: mult === 0
						? 'Proprietary closed-source license'
						: undefined
		});
	}

	if (state.core.subscription_free !== 'dc') {
		const weight = state.core.subscription_free === 'mh' ? 3 : 1;
		const mult =
			tool.pricing_model === 'free_oss' || tool.pricing_model === 'one_time_purchase'
				? 1.0
				: tool.pricing_model === 'freemium_generous'
					? 0.85
					: tool.pricing_model === 'freemium_capped'
						? 0.65
						: 0.0;
		criteria.push({
			key: 'subscription_free',
			label: 'Subscription-free',
			weight,
			multiplier: mult,
			fitDetail:
				mult === 1
					? tool.pricing_model === 'free_oss'
						? 'Free & open source'
						: 'One-time purchase (no subscription)'
					: undefined,
			caveatReason:
				mult < 1
					? tool.pricing_model === 'subscription_only'
						? 'Requires a recurring subscription'
						: 'Free tier exists, but advanced features/sync require a subscription'
					: undefined
		});
	}

	if (state.core.e2ee !== 'dc') {
		const weight = state.core.e2ee === 'mh' ? 3 : 1;
		const mult =
			tool.encryption === 'e2ee_default'
				? 1.0
				: tool.encryption === 'e2ee_optional'
					? 0.85
					: tool.encryption === 'transit_and_rest_only'
						? 0.2
						: 0.0;
		criteria.push({
			key: 'e2ee',
			label: 'End-to-end encrypted',
			weight,
			multiplier: mult,
			fitDetail: mult === 1 ? 'End-to-end encrypted by default' : undefined,
			caveatReason:
				mult === 0.85
					? 'E2EE is optional (not enabled by default)'
					: mult < 0.85
						? 'Not end-to-end encrypted'
						: undefined
		});
	}

	if (state.core.plain_text_export !== 'dc') {
		const weight = state.core.plain_text_export === 'mh' ? 3 : 1;
		const mult = getSupportMultiplier(tool.plain_text_export, {
			subscriptionFreeMustHave: subFreeMH
		});
		criteria.push({
			key: 'plain_text_export',
			label: 'Plain-text / Markdown export',
			weight,
			multiplier: mult,
			fitDetail: mult === 1 ? 'Native plain-text / Markdown export' : undefined,
			caveatReason:
				mult < 1
					? `Plain-text export: ${SUPPORT_LEVEL_META[tool.plain_text_export].label}`
					: undefined
		});
	}

	// 3. Features
	for (const [rawKey, level] of Object.entries(state.features)) {
		if (!level || level === 'dc') continue;
		const key = rawKey as FeatureKey;
		const weight = level === 'mh' ? 3 : 1;
		const entry = tool.features[key];
		const mult = getSupportMultiplier(entry.status, {
			subscriptionFreeMustHave: subFreeMH
		});
		const label = FEATURE_LABELS[key].label;
		const statusMeta = SUPPORT_LEVEL_META[entry.status];

		let caveatReason: string | undefined;
		if (mult < 1) {
			caveatReason = entry.note
				? `${label}: ${statusMeta.label} — ${entry.note}`
				: `${label}: ${statusMeta.label}`;
		}

		criteria.push({
			key,
			label,
			weight,
			multiplier: mult,
			fitDetail: mult === 1 ? (entry.note ? `${label} (${entry.note})` : label) : undefined,
			caveatReason,
			source_url: entry.source_url
		});
	}

	const totalWeight = criteria.reduce((acc, c) => acc + c.weight, 0);
	const rawScore =
		totalWeight === 0
			? 100
			: (criteria.reduce((acc, c) => acc + c.weight * c.multiplier, 0) / totalWeight) * 100;

	const healthPenalty =
		state.core.active_development === 'dc'
			? 0
			: getHealthPenalty(tool.health.maintenance_status);

	const score = Math.max(0, Math.min(100, Math.round(rawScore - healthPenalty)));

	const whyItFits: MatchReason[] = criteria
		.filter((c) => c.multiplier >= 0.99)
		.sort((a, b) => b.weight - a.weight)
		.slice(0, 3)
		.map((c) => ({
			key: c.key,
			label: c.label,
			weight: c.weight,
			detail: c.fitDetail
		}));

	const caveats: MatchCaveat[] = criteria
		.filter((c) => c.multiplier < 1 && c.caveatReason)
		.sort((a, b) => b.weight - a.weight || a.multiplier - b.multiplier)
		.map((c) => ({
			key: c.key,
			label: c.label,
			weight: c.weight,
			multiplier: c.multiplier,
			reason: c.caveatReason!,
			source_url: c.source_url
		}));

	const warningTrustNotes = tool.health.trust_notes.filter((n) => n.severity === 'warning');

	return {
		tool,
		score,
		rawScore: Math.round(rawScore * 10) / 10,
		healthPenalty,
		whyItFits,
		caveats,
		warningTrustNotes
	};
}

export function evaluateTools(tools: PKMTool[], state: QuizState): EvaluationResult {
	const surviving = tools.filter((t) => passesMustHaves(t, state));
	const eliminatedCount = tools.length - surviving.length;

	if (surviving.length === 0) {
		return {
			matches: [],
			eliminatedCount,
			relaxationSuggestions: computeRelaxationSuggestions(tools, state)
		};
	}

	const matches = surviving
		.map((tool) => scoreTool(tool, state))
		.sort((a, b) => {
			if (b.score !== a.score) return b.score - a.score;
			const actDiff =
				getActivityRank(b.tool.health.maintenance_status) -
				getActivityRank(a.tool.health.maintenance_status);
			if (actDiff !== 0) return actDiff;
			return a.tool.name.localeCompare(b.tool.name);
		});

	return {
		matches,
		eliminatedCount,
		relaxationSuggestions: []
	};
}
