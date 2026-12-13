import {
	FEATURE_KEYS,
	MentalModelSchema,
	PlatformSchema,
	UpkeepModelSchema,
	type FeatureKey,
	type MentalModel,
	type Platform
} from '$lib/schema/tool';
import {
	createDefaultQuizState,
	type BudgetCeiling,
	type CollaborationScope,
	type PriorityWeight,
	type QuizState,
	type TinkeringTolerance
} from './scoring';

const VALID_BUDGETS = new Set<BudgetCeiling>(['free_only', 'one_time_ok', 'subscription_ok']);
const VALID_TINKERING = new Set<TinkeringTolerance>(['plug_and_play', 'moderate', 'power_user']);
const VALID_COLLAB = new Set<CollaborationScope>(['solo', 'occasional', 'team']);
const VALID_FEATURES = new Set<string>(FEATURE_KEYS);

export function encodeQuizState(state: QuizState): URLSearchParams {
	const params = new URLSearchParams();
	const { filters, preferences } = state;

	if (filters.platforms.length > 0) {
		params.set('p', filters.platforms.join(','));
	}
	if (filters.budget !== 'subscription_ok') {
		params.set('b', filters.budget);
	}
	if (filters.requireLocalStorage) params.set('loc', '1');
	if (filters.requireE2EE) params.set('e2ee', '1');
	if (filters.requireOSS) params.set('oss', '1');
	if (filters.requireOfflineFirst) params.set('off', '1');
	if (!filters.excludeAbandoned) params.set('ab', '1');

	if (preferences.mentalModels.length > 0) {
		params.set('mm', preferences.mentalModels.join(','));
	}
	if (preferences.tinkering !== 'moderate') {
		params.set('t', preferences.tinkering);
	}
	if (preferences.upkeep !== 'any') {
		params.set('u', preferences.upkeep);
	}
	if (preferences.collaboration !== 'solo') {
		params.set('c', preferences.collaboration);
	}

	const featureTokens = Object.entries(preferences.featurePriorities)
		.filter(([, w]) => w === 1 || w === 3)
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([k, w]) => `${k}:${w}`);
	if (featureTokens.length > 0) {
		params.set('f', featureTokens.join(','));
	}

	if (preferences.mobileCapturePriority > 0) {
		params.set('mob', String(preferences.mobileCapturePriority));
	}
	if (preferences.portabilityPriority > 0) {
		params.set('port', String(preferences.portabilityPriority));
	}

	return params;
}

function parseWeight(val: string | null): PriorityWeight {
	if (val === '3') return 3;
	if (val === '1') return 1;
	return 0;
}

export function decodeQuizState(params: URLSearchParams): QuizState {
	const state = createDefaultQuizState();

	const pRaw = params.get('p');
	if (pRaw) {
		const valid: Platform[] = [];
		for (const item of pRaw.split(',')) {
			const parsed = PlatformSchema.safeParse(item);
			if (parsed.success && !valid.includes(parsed.data)) valid.push(parsed.data);
		}
		state.filters.platforms = valid;
	}

	const bRaw = params.get('b');
	if (bRaw && VALID_BUDGETS.has(bRaw as BudgetCeiling)) {
		state.filters.budget = bRaw as BudgetCeiling;
	}

	state.filters.requireLocalStorage = params.get('loc') === '1';
	state.filters.requireE2EE = params.get('e2ee') === '1';
	state.filters.requireOSS = params.get('oss') === '1';
	state.filters.requireOfflineFirst = params.get('off') === '1';
	state.filters.excludeAbandoned = params.get('ab') !== '1';

	const mmRaw = params.get('mm');
	if (mmRaw) {
		const valid: MentalModel[] = [];
		for (const item of mmRaw.split(',')) {
			const parsed = MentalModelSchema.safeParse(item);
			if (parsed.success && !valid.includes(parsed.data)) valid.push(parsed.data);
		}
		state.preferences.mentalModels = valid;
	}

	const tRaw = params.get('t');
	if (tRaw && VALID_TINKERING.has(tRaw as TinkeringTolerance)) {
		state.preferences.tinkering = tRaw as TinkeringTolerance;
	}

	const uRaw = params.get('u');
	if (uRaw) {
		const parsed = UpkeepModelSchema.safeParse(uRaw);
		if (parsed.success) state.preferences.upkeep = parsed.data;
	}

	const cRaw = params.get('c');
	if (cRaw && VALID_COLLAB.has(cRaw as CollaborationScope)) {
		state.preferences.collaboration = cRaw as CollaborationScope;
	}

	const fRaw = params.get('f');
	if (fRaw) {
		for (const token of fRaw.split(',')) {
			const [key, weightStr] = token.split(':');
			const weight = parseWeight(weightStr ?? null);
			if (key && VALID_FEATURES.has(key) && weight > 0) {
				state.preferences.featurePriorities[key as FeatureKey] = weight;
			}
		}
	}

	state.preferences.mobileCapturePriority = parseWeight(params.get('mob'));
	state.preferences.portabilityPriority = parseWeight(params.get('port'));

	return state;
}
