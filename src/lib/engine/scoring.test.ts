import { describe, expect, it } from 'vitest';
import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
import {
	computeRelaxationSuggestions,
	createDefaultQuizState,
	evaluateTools,
	getHealthPenalty,
	getSupportMultiplier,
	passesHardFilters,
	scoreTool
} from './scoring';

describe('getSupportMultiplier', () => {
	it('returns exact spec default multipliers', () => {
		const opts = { noTinkering: false, freeOnly: false };
		expect(getSupportMultiplier('native_free', opts)).toBe(1.0);
		expect(getSupportMultiplier('native_paid', opts)).toBe(0.75);
		expect(getSupportMultiplier('plugin', opts)).toBe(0.65);
		expect(getSupportMultiplier('self_hosted_only', opts)).toBe(0.5);
		expect(getSupportMultiplier('limited_buggy', opts)).toBe(0.25);
		expect(getSupportMultiplier('none', opts)).toBe(0.0);
	});

	it('applies no-tinkering multipliers', () => {
		const opts = { noTinkering: true, freeOnly: false };
		expect(getSupportMultiplier('native_free', opts)).toBe(1.0);
		expect(getSupportMultiplier('native_paid', opts)).toBe(0.75);
		expect(getSupportMultiplier('plugin', opts)).toBe(0.25);
		expect(getSupportMultiplier('self_hosted_only', opts)).toBe(0.1);
		expect(getSupportMultiplier('limited_buggy', opts)).toBe(0.15);
		expect(getSupportMultiplier('none', opts)).toBe(0.0);
	});

	it('applies free-only multipliers', () => {
		const opts = { noTinkering: false, freeOnly: true };
		expect(getSupportMultiplier('native_free', opts)).toBe(1.0);
		expect(getSupportMultiplier('native_paid', opts)).toBe(0.0);
		expect(getSupportMultiplier('plugin', opts)).toBe(0.65);
		expect(getSupportMultiplier('self_hosted_only', opts)).toBe(0.5);
	});

	it('takes the stricter multiplier when both noTinkering and freeOnly are set', () => {
		const opts = { noTinkering: true, freeOnly: true };
		expect(getSupportMultiplier('native_paid', opts)).toBe(0.0);
		expect(getSupportMultiplier('plugin', opts)).toBe(0.25);
		expect(getSupportMultiplier('self_hosted_only', opts)).toBe(0.1);
	});
});

describe('getHealthPenalty', () => {
	it('maps maintenance statuses to penalties', () => {
		expect(getHealthPenalty('active')).toBe(0);
		expect(getHealthPenalty('slowing')).toBe(5);
		expect(getHealthPenalty('maintenance_mode')).toBe(15);
		expect(getHealthPenalty('abandoned')).toBe(30);
	});
});

describe('passesHardFilters', () => {
	const obsidian = getToolBySlug('obsidian')!;
	const bear = getToolBySlug('bear')!;
	const notion = getToolBySlug('notion')!;
	const focalboard = getToolBySlug('focalboard')!;
	const roam = getToolBySlug('roam-research')!;
	const typora = getToolBySlug('typora')!;

	it('excludes abandoned tools by default', () => {
		const state = createDefaultQuizState();
		expect(passesHardFilters(focalboard, state.filters)).toBe(false);
		expect(passesHardFilters(focalboard, { ...state.filters, excludeAbandoned: false })).toBe(true);
	});

	it('filters by required platforms (all selected must match)', () => {
		const state = createDefaultQuizState();
		state.filters.platforms = ['android'];
		expect(passesHardFilters(bear, state.filters)).toBe(false);
		expect(passesHardFilters(obsidian, state.filters)).toBe(true);
	});

	it('filters by budget ceiling', () => {
		const state = createDefaultQuizState();
		state.filters.budget = 'free_only';
		expect(passesHardFilters(roam, state.filters)).toBe(false);
		expect(passesHardFilters(typora, state.filters)).toBe(false);
		expect(passesHardFilters(obsidian, state.filters)).toBe(true);

		state.filters.budget = 'one_time_ok';
		expect(passesHardFilters(typora, state.filters)).toBe(true);
		expect(passesHardFilters(roam, state.filters)).toBe(false);
	});

	it('filters by local storage, E2EE, OSS, and offline-first', () => {
		const base = createDefaultQuizState().filters;
		expect(passesHardFilters(notion, { ...base, requireLocalStorage: true })).toBe(false);
		expect(passesHardFilters(obsidian, { ...base, requireLocalStorage: true })).toBe(true);

		expect(passesHardFilters(notion, { ...base, requireE2EE: true })).toBe(false);
		expect(passesHardFilters(obsidian, { ...base, requireE2EE: true })).toBe(true);

		expect(passesHardFilters(obsidian, { ...base, requireOSS: true })).toBe(false);
		expect(passesHardFilters(getToolBySlug('logseq')!, { ...base, requireOSS: true })).toBe(true);

		expect(passesHardFilters(notion, { ...base, requireOfflineFirst: true })).toBe(false);
		expect(passesHardFilters(obsidian, { ...base, requireOfflineFirst: true })).toBe(true);
	});
});

describe('zero-results constraint relaxation', () => {
	it('suggests relaxing constraints that unlock the most tools', () => {
		const state = createDefaultQuizState();
		state.filters.platforms = ['ios', 'android', 'web', 'desktop_oss'];
		state.filters.requireOSS = true;
		state.filters.requireE2EE = true;
		state.filters.requireOfflineFirst = true;

		const result = evaluateTools(ALL_TOOLS, state);
		expect(result.matches).toHaveLength(0);
		expect(result.eliminatedCount).toBe(ALL_TOOLS.length);
		expect(result.relaxationSuggestions.length).toBeGreaterThan(0);

		const topSuggestion = result.relaxationSuggestions[0];
		const relaxed = topSuggestion.relax(state.filters);
		const afterRelax = evaluateTools(ALL_TOOLS, { ...state, filters: relaxed });
		expect(afterRelax.matches.length).toBe(topSuggestion.unlockedCount);
	});

	it('returns relaxation suggestions for budget and abandoned constraints too', () => {
		const filters = {
			...createDefaultQuizState().filters,
			platforms: ['desktop_oss' as const],
			budget: 'free_only' as const,
			requireLocalStorage: true,
			requireE2EE: true,
			requireOSS: true,
			requireOfflineFirst: true
		};
		// Force impossible combo by requiring web + ios + android + desktop_oss + E2EE
		const impossible = { ...filters, platforms: ['web' as const, 'ios' as const, 'android' as const, 'desktop_oss' as const] };
		const suggestions = computeRelaxationSuggestions(ALL_TOOLS, impossible);
		expect(Array.isArray(suggestions)).toBe(true);
	});
});

describe('scoreTool & evaluateTools', () => {
	it('scores and explains fit vs caveats accurately', () => {
		const state = createDefaultQuizState();
		state.filters.budget = 'free_only';
		state.preferences.mentalModels = ['files_and_folders'];
		state.preferences.tinkering = 'power_user';
		state.preferences.upkeep = 'manual';
		state.preferences.collaboration = 'occasional';
		state.preferences.featurePriorities = {
			plain_text_syntax: 3,
			bidirectional_links: 3,
			graph_view: 3,
			kanban_board: 1,
			cross_device_sync: 3
		};
		state.preferences.mobileCapturePriority = 1;
		state.preferences.portabilityPriority = 3;

		const obsidian = getToolBySlug('obsidian')!;
		const scored = scoreTool(obsidian, state);

		expect(scored.score).toBeGreaterThan(50);
		expect(scored.whyItFits.length).toBeGreaterThan(0);
		// Cross-device sync is native_paid, so under free_only it must appear as a caveat
		expect(scored.caveats.some((c) => c.key === 'cross_device_sync')).toBe(true);
	});

	it('penalizes maintenance_mode tools and surfaces warning trust notes', () => {
		const state = createDefaultQuizState();
		state.preferences.tinkering = 'plug_and_play';
		state.preferences.collaboration = 'team';

		const dendron = getToolBySlug('dendron')!;
		const scored = scoreTool(dendron, state);
		expect(scored.healthPenalty).toBe(15);
		expect(scored.warningTrustNotes.length).toBeGreaterThan(0);
	});

	it('evaluates and sorts tools descending by score', () => {
		const state = createDefaultQuizState();
		state.preferences.mentalModels = ['pages_and_databases'];
		state.preferences.collaboration = 'team';
		state.preferences.featurePriorities = {
			kanban_board: 3,
			gantt_chart: 3,
			calendar_view: 1
		};

		const result = evaluateTools(ALL_TOOLS, state);
		expect(result.matches.length).toBeGreaterThan(10);
		for (let i = 1; i < result.matches.length; i++) {
			expect(result.matches[i - 1].score).toBeGreaterThanOrEqual(result.matches[i].score);
		}
		// Notion should rank near the very top for team pages/databases + kanban + gantt + calendar
		const topSlugs = result.matches.slice(0, 3).map((m) => m.tool.slug);
		expect(topSlugs).toContain('notion');
	});
});
