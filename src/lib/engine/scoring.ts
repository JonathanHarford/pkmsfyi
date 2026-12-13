import {
	FEATURE_LABELS,
	MENTAL_MODEL_LABELS,
	SUPPORT_LEVEL_META,
	type FeatureKey,
	type MentalModel,
	type PKMTool,
	type Platform,
	type SupportLevel,
	type TrustNote,
	type UpkeepModel
} from '$lib/schema/tool';

export type BudgetCeiling = 'free_only' | 'one_time_ok' | 'subscription_ok';
export type TinkeringTolerance = 'plug_and_play' | 'moderate' | 'power_user';
export type CollaborationScope = 'solo' | 'occasional' | 'team';
export type PriorityWeight = 0 | 1 | 3;

export interface HardFilters {
	platforms: Platform[];
	budget: BudgetCeiling;
	requireLocalStorage: boolean;
	requireE2EE: boolean;
	requireOSS: boolean;
	requireOfflineFirst: boolean;
	excludeAbandoned: boolean;
}

export interface WorkflowPreferences {
	mentalModels: MentalModel[];
	tinkering: TinkeringTolerance;
	upkeep: UpkeepModel | 'any';
	collaboration: CollaborationScope;
	featurePriorities: Partial<Record<FeatureKey, PriorityWeight>>;
	mobileCapturePriority: PriorityWeight;
	portabilityPriority: PriorityWeight;
}

export interface QuizState {
	filters: HardFilters;
	preferences: WorkflowPreferences;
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
	relax: (filters: HardFilters) => HardFilters;
}

export interface EvaluationResult {
	matches: ScoredTool[];
	eliminatedCount: number;
	relaxationSuggestions: ConstraintRelaxation[];
}

export function createDefaultQuizState(): QuizState {
	return {
		filters: {
			platforms: [],
			budget: 'subscription_ok',
			requireLocalStorage: false,
			requireE2EE: false,
			requireOSS: false,
			requireOfflineFirst: false,
			excludeAbandoned: true
		},
		preferences: {
			mentalModels: [],
			tinkering: 'moderate',
			upkeep: 'any',
			collaboration: 'solo',
			featurePriorities: {},
			mobileCapturePriority: 0,
			portabilityPriority: 0
		}
	};
}

const DEFAULT_MULTIPLIERS: Record<SupportLevel, number> = {
	native_free: 1.0,
	native_paid: 0.75,
	plugin: 0.65,
	self_hosted_only: 0.5,
	limited_buggy: 0.25,
	none: 0.0
};

const NO_TINKERING_MULTIPLIERS: Record<SupportLevel, number> = {
	native_free: 1.0,
	native_paid: 0.75,
	plugin: 0.25,
	self_hosted_only: 0.1,
	limited_buggy: 0.15,
	none: 0.0
};

const FREE_ONLY_MULTIPLIERS: Record<SupportLevel, number> = {
	native_free: 1.0,
	native_paid: 0.0,
	plugin: 0.65,
	self_hosted_only: 0.5,
	limited_buggy: 0.25,
	none: 0.0
};

export function getSupportMultiplier(
	status: SupportLevel,
	options: { noTinkering: boolean; freeOnly: boolean }
): number {
	let m = DEFAULT_MULTIPLIERS[status];
	if (options.noTinkering) {
		m = Math.min(m, NO_TINKERING_MULTIPLIERS[status]);
	}
	if (options.freeOnly) {
		m = Math.min(m, FREE_ONLY_MULTIPLIERS[status]);
	}
	return m;
}

export function getHealthPenalty(status: PKMTool['health']['maintenance_status']): number {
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

export function passesHardFilters(tool: PKMTool, filters: HardFilters): boolean {
	if (filters.excludeAbandoned && tool.health.maintenance_status === 'abandoned') {
		return false;
	}

	if (filters.platforms.length > 0) {
		for (const p of filters.platforms) {
			if (!tool.platforms.includes(p)) return false;
		}
	}

	if (filters.budget === 'free_only') {
		if (tool.pricing_model === 'one_time_purchase' || tool.pricing_model === 'subscription_only') {
			return false;
		}
	} else if (filters.budget === 'one_time_ok') {
		if (tool.pricing_model === 'subscription_only') {
			return false;
		}
	}

	if (filters.requireLocalStorage) {
		const localStatus = tool.features.local_storage.status;
		if (localStatus !== 'native_free' && localStatus !== 'self_hosted_only') {
			return false;
		}
	}

	if (filters.requireE2EE) {
		if (tool.encryption !== 'e2ee_default' && tool.encryption !== 'e2ee_optional') {
			return false;
		}
	}

	if (filters.requireOSS && tool.license_type !== 'open_source_osi') {
		return false;
	}

	if (filters.requireOfflineFirst && !tool.offline_first) {
		return false;
	}

	return true;
}

export function computeRelaxationSuggestions(
	tools: PKMTool[],
	filters: HardFilters
): ConstraintRelaxation[] {
	const candidates: Array<{
		constraintKey: string;
		label: string;
		active: boolean;
		relax: (f: HardFilters) => HardFilters;
	}> = [
		{
			constraintKey: 'requireOSS',
			label: 'Require OSI Open-Source license',
			active: filters.requireOSS,
			relax: (f) => ({ ...f, requireOSS: false })
		},
		{
			constraintKey: 'requireE2EE',
			label: 'Require end-to-end encryption (E2EE)',
			active: filters.requireE2EE,
			relax: (f) => ({ ...f, requireE2EE: false })
		},
		{
			constraintKey: 'requireLocalStorage',
			label: 'Require local storage',
			active: filters.requireLocalStorage,
			relax: (f) => ({ ...f, requireLocalStorage: false })
		},
		{
			constraintKey: 'requireOfflineFirst',
			label: 'Require offline-first operation',
			active: filters.requireOfflineFirst,
			relax: (f) => ({ ...f, requireOfflineFirst: false })
		},
		{
			constraintKey: 'budget',
			label:
				filters.budget === 'free_only'
					? 'Budget: Free only'
					: 'Budget: No subscriptions',
			active: filters.budget !== 'subscription_ok',
			relax: (f) => ({
				...f,
				budget: f.budget === 'free_only' ? 'one_time_ok' : 'subscription_ok'
			})
		},
		{
			constraintKey: 'excludeAbandoned',
			label: 'Exclude abandoned tools',
			active: filters.excludeAbandoned,
			relax: (f) => ({ ...f, excludeAbandoned: false })
		}
	];

	for (const platform of filters.platforms) {
		candidates.push({
			constraintKey: `platform:${platform}`,
			label: `Require platform: ${platform}`,
			active: true,
			relax: (f) => ({ ...f, platforms: f.platforms.filter((p) => p !== platform) })
		});
	}

	const suggestions: ConstraintRelaxation[] = [];
	for (const candidate of candidates) {
		if (!candidate.active) continue;
		const relaxed = candidate.relax(filters);
		const unlockedCount = tools.filter((t) => passesHardFilters(t, relaxed)).length;
		if (unlockedCount > 0) {
			suggestions.push({
				constraintKey: candidate.constraintKey,
				label: candidate.label,
				unlockedCount,
				relax: candidate.relax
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
	const { filters, preferences } = state;
	const noTinkering = preferences.tinkering === 'plug_and_play';
	const freeOnly = filters.budget === 'free_only';
	const criteria: CriterionEval[] = [];

	// 1. Mental models
	if (preferences.mentalModels.length > 0) {
		const matched = preferences.mentalModels.filter((m) => tool.mental_models.includes(m));
		const multiplier = matched.length > 0 ? 1.0 : 0.2;
		const wantedLabels = preferences.mentalModels.map((m) => MENTAL_MODEL_LABELS[m]).join(' or ');
		const matchedLabels = matched.map((m) => MENTAL_MODEL_LABELS[m]).join(', ');
		criteria.push({
			key: 'mental_models',
			label: 'Mental model',
			weight: 3,
			multiplier,
			fitDetail: matched.length > 0 ? `Supports ${matchedLabels}` : undefined,
			caveatReason:
				matched.length === 0
					? `Uses ${tool.mental_models.map((m) => MENTAL_MODEL_LABELS[m]).join(', ')} rather than ${wantedLabels}`
					: undefined
		});
	}

	// 2. Tinkering / Learning curve alignment
	if (preferences.tinkering === 'plug_and_play') {
		const curveScore =
			tool.learning_curve <= 2 ? 1.0 : tool.learning_curve === 3 ? 0.6 : 0.2;
		criteria.push({
			key: 'learning_curve',
			label: 'Out-of-the-box simplicity',
			weight: 3,
			multiplier: curveScore,
			fitDetail: curveScore === 1 ? 'Low learning curve — ready out of the box' : undefined,
			caveatReason:
				curveScore < 1
					? `Learning curve is ${tool.learning_curve}/5 — requires more upfront setup`
					: undefined
		});
	} else if (preferences.tinkering === 'power_user') {
		const ceilingScore =
			tool.tinkering_ceiling >= 4 ? 1.0 : tool.tinkering_ceiling === 3 ? 0.65 : 0.25;
		criteria.push({
			key: 'tinkering_ceiling',
			label: 'Extensibility & tinkering ceiling',
			weight: 2,
			multiplier: ceilingScore,
			fitDetail: ceilingScore === 1 ? `High tinkering ceiling (${tool.tinkering_ceiling}/5)` : undefined,
			caveatReason:
				ceilingScore < 1
					? `Fixed or lightly extensible UI (${tool.tinkering_ceiling}/5 ceiling)`
					: undefined
		});
	}

	// 3. Upkeep model
	if (preferences.upkeep !== 'any') {
		const matchesUpkeep = tool.upkeep_model === preferences.upkeep;
		const multiplier = matchesUpkeep ? 1.0 : tool.upkeep_model === 'semi_automated' ? 0.6 : 0.3;
		criteria.push({
			key: 'upkeep_model',
			label: 'Upkeep workflow',
			weight: 1,
			multiplier,
			fitDetail: matchesUpkeep ? `Matches ${preferences.upkeep.replace('_', '-')} upkeep style` : undefined,
			caveatReason: !matchesUpkeep
				? `Designed for ${tool.upkeep_model.replace('_', '-')} upkeep`
				: undefined
		});
	}

	// 4. Collaboration scope (maps to collaboration feature unless overridden)
	const effectiveFeatures: Partial<Record<FeatureKey, PriorityWeight>> = {
		...preferences.featurePriorities
	};
	if (preferences.collaboration === 'occasional') {
		effectiveFeatures.collaboration = Math.max(effectiveFeatures.collaboration ?? 0, 1) as PriorityWeight;
	} else if (preferences.collaboration === 'team') {
		effectiveFeatures.collaboration = 3;
	}

	// 5. Granular features
	for (const [rawKey, weight] of Object.entries(effectiveFeatures)) {
		if (!weight || weight <= 0) continue;
		const key = rawKey as FeatureKey;
		const entry = tool.features[key];
		const multiplier = getSupportMultiplier(entry.status, { noTinkering, freeOnly });
		const label = FEATURE_LABELS[key].label;
		const statusMeta = SUPPORT_LEVEL_META[entry.status];

		let caveatReason: string | undefined;
		if (multiplier < 1) {
			if (entry.note) {
				caveatReason = `${label}: ${statusMeta.label} — ${entry.note}`;
			} else {
				caveatReason = `${label}: ${statusMeta.label}`;
			}
		}

		criteria.push({
			key,
			label,
			weight,
			multiplier,
			fitDetail: multiplier === 1 ? (entry.note ? `${label} (${entry.note})` : label) : undefined,
			caveatReason,
			source_url: entry.source_url
		});
	}

	// 6. Mobile quick capture
	if (preferences.mobileCapturePriority > 0) {
		const mult =
			tool.mobile_quick_capture >= 4
				? 1.0
				: tool.mobile_quick_capture === 3
					? 0.65
					: tool.mobile_quick_capture === 2
						? 0.3
						: 0.0;
		criteria.push({
			key: 'mobile_quick_capture',
			label: 'Mobile quick capture',
			weight: preferences.mobileCapturePriority,
			multiplier: mult,
			fitDetail: mult === 1 ? `Fast mobile capture (${tool.mobile_quick_capture}/5)` : undefined,
			caveatReason:
				mult < 1
					? `Mobile capture rated ${tool.mobile_quick_capture}/5`
					: undefined
		});
	}

	// 7. Plain-text portability & low lock-in
	if (preferences.portabilityPriority > 0) {
		const exportMult = getSupportMultiplier(tool.plain_text_export, { noTinkering, freeOnly });
		const lockInMult =
			tool.migration.lock_in_risk === 'low'
				? 1.0
				: tool.migration.lock_in_risk === 'medium'
					? 0.6
					: 0.15;
		const combined = Math.round(((exportMult + lockInMult) / 2) * 100) / 100;
		criteria.push({
			key: 'portability',
			label: 'Plain-text portability',
			weight: preferences.portabilityPriority,
			multiplier: combined,
			fitDetail:
				combined >= 0.99 ? 'Low lock-in with native plain-text export' : undefined,
			caveatReason:
				combined < 1
					? `Lock-in risk is ${tool.migration.lock_in_risk}; plain-text export is ${SUPPORT_LEVEL_META[tool.plain_text_export].label.toLowerCase()}`
					: undefined
		});
	}

	const totalWeight = criteria.reduce((acc, c) => acc + c.weight, 0);
	const rawScore =
		totalWeight === 0
			? 100
			: (criteria.reduce((acc, c) => acc + c.weight * c.multiplier, 0) / totalWeight) * 100;

	const healthPenalty = getHealthPenalty(tool.health.maintenance_status);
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
	const surviving = tools.filter((t) => passesHardFilters(t, state.filters));
	const eliminatedCount = tools.length - surviving.length;

	if (surviving.length === 0) {
		return {
			matches: [],
			eliminatedCount,
			relaxationSuggestions: computeRelaxationSuggestions(tools, state.filters)
		};
	}

	const matches = surviving
		.map((tool) => scoreTool(tool, state))
		.sort((a, b) => {
			if (b.score !== a.score) return b.score - a.score;
			if (a.healthPenalty !== b.healthPenalty) return a.healthPenalty - b.healthPenalty;
			if (a.tool.learning_curve !== b.tool.learning_curve) {
				return a.tool.learning_curve - b.tool.learning_curve;
			}
			return a.tool.name.localeCompare(b.tool.name);
		});

	return {
		matches,
		eliminatedCount,
		relaxationSuggestions: []
	};
}
