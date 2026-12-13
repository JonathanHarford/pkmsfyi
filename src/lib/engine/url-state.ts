import { FEATURE_KEYS, PlatformSchema, type FeatureKey, type Platform } from '$lib/schema/tool';
import {
	ALL_PLATFORMS,
	CORE_CRITERION_KEYS,
	createDefaultQuizState,
	type CoreCriterionKey,
	type QuizState
} from './scoring';

const VALID_CORE = new Set<string>(CORE_CRITERION_KEYS);
const VALID_FEATURES = new Set<string>(FEATURE_KEYS);

export function encodeQuizState(state: QuizState): URLSearchParams {
	const params = new URLSearchParams();
	const defaults = createDefaultQuizState();

	const pmh = ALL_PLATFORMS.filter((p) => state.platforms[p] === 'mh');
	const pnth = ALL_PLATFORMS.filter((p) => state.platforms[p] === 'nth');
	if (pmh.length > 0) params.set('pmh', pmh.join(','));
	if (pnth.length > 0) params.set('pnth', pnth.join(','));

	const cmh = CORE_CRITERION_KEYS.filter((k) => state.core[k] === 'mh');
	const cnth = CORE_CRITERION_KEYS.filter(
		(k) => state.core[k] === 'nth' && defaults.core[k] !== 'nth'
	);
	const cdc = CORE_CRITERION_KEYS.filter(
		(k) => state.core[k] === 'dc' && defaults.core[k] !== 'dc'
	);
	if (cmh.length > 0) params.set('cmh', cmh.join(','));
	if (cnth.length > 0) params.set('cnth', cnth.join(','));
	if (cdc.length > 0) params.set('cdc', cdc.join(','));

	const fmh = Object.entries(state.features)
		.filter(([, v]) => v === 'mh')
		.map(([k]) => k)
		.sort();
	const fnth = Object.entries(state.features)
		.filter(([, v]) => v === 'nth')
		.map(([k]) => k)
		.sort();
	if (fmh.length > 0) params.set('fmh', fmh.join(','));
	if (fnth.length > 0) params.set('fnth', fnth.join(','));

	return params;
}

export function decodeQuizState(params: URLSearchParams): QuizState {
	const state = createDefaultQuizState();

	const parsePlatforms = (raw: string | null, level: 'mh' | 'nth') => {
		if (!raw) return;
		for (const item of raw.split(',')) {
			const parsed = PlatformSchema.safeParse(item);
			if (parsed.success) {
				state.platforms[parsed.data as Platform] = level;
			}
		}
	};

	parsePlatforms(params.get('pnth'), 'nth');
	parsePlatforms(params.get('pmh'), 'mh');

	const parseCore = (raw: string | null, level: 'dc' | 'nth' | 'mh') => {
		if (!raw) return;
		for (const item of raw.split(',')) {
			if (VALID_CORE.has(item)) {
				state.core[item as CoreCriterionKey] = level;
			}
		}
	};

	parseCore(params.get('cdc'), 'dc');
	parseCore(params.get('cnth'), 'nth');
	parseCore(params.get('cmh'), 'mh');

	const parseFeatures = (raw: string | null, level: 'mh' | 'nth') => {
		if (!raw) return;
		for (const item of raw.split(',')) {
			if (VALID_FEATURES.has(item)) {
				state.features[item as FeatureKey] = level;
			}
		}
	};

	parseFeatures(params.get('fnth'), 'nth');
	parseFeatures(params.get('fmh'), 'mh');

	return state;
}
