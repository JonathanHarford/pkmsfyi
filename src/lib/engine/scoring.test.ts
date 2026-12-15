import { describe, expect, it } from 'vitest';
import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
import {
	createDefaultQuizState,
	evaluateTools,
	getActivityMultiplier,
	getActivityRank,
	getHealthPenalty,
	getSupportMultiplier,
	isSelfHostable,
	passesMustHaves,
	scoreTool
} from './scoring';

describe('multipliers & helpers', () => {
	it('returns exact support multipliers and zeroes native_paid when subscription_free is Must Have', () => {
		expect(getSupportMultiplier('native_free', { subscriptionFreeMustHave: false })).toBe(1.0);
		expect(getSupportMultiplier('native_paid', { subscriptionFreeMustHave: false })).toBe(0.75);
		expect(getSupportMultiplier('native_paid', { subscriptionFreeMustHave: true })).toBe(0.0);
		expect(getSupportMultiplier('plugin', { subscriptionFreeMustHave: true })).toBe(0.65);
		expect(getSupportMultiplier('self_hosted_only', { subscriptionFreeMustHave: false })).toBe(0.5);
		expect(getSupportMultiplier('limited_buggy', { subscriptionFreeMustHave: false })).toBe(0.25);
		expect(getSupportMultiplier('planned', { subscriptionFreeMustHave: false })).toBe(0.0);
		expect(getSupportMultiplier('none', { subscriptionFreeMustHave: false })).toBe(0.0);
	});

	it('maps activity rank, multiplier, and health penalties consistently', () => {
		expect(getActivityRank('active')).toBeGreaterThan(getActivityRank('slowing'));
		expect(getActivityRank('slowing')).toBeGreaterThan(getActivityRank('maintenance_mode'));
		expect(getActivityRank('maintenance_mode')).toBeGreaterThan(getActivityRank('abandoned'));

		expect(getActivityMultiplier('active')).toBe(1.0);
		expect(getActivityMultiplier('slowing')).toBe(0.4);
		expect(getActivityMultiplier('maintenance_mode')).toBe(0.1);
		expect(getActivityMultiplier('abandoned')).toBe(0.0);

		expect(getHealthPenalty('active')).toBe(0);
		expect(getHealthPenalty('slowing')).toBe(5);
		expect(getHealthPenalty('maintenance_mode')).toBe(15);
		expect(getHealthPenalty('abandoned')).toBe(30);
	});

	it('identifies self-hostable tools accurately', () => {
		expect(isSelfHostable(getToolBySlug('trilium')!)).toBe(true);
		expect(isSelfHostable(getToolBySlug('outline')!)).toBe(true);
		expect(isSelfHostable(getToolBySlug('obsidian')!)).toBe(true);
		expect(isSelfHostable(getToolBySlug('notion')!)).toBe(false);
		expect(isSelfHostable(getToolBySlug('asana')!)).toBe(false);
	});
});

describe('passesMustHaves', () => {
	const obsidian = getToolBySlug('obsidian')!;
	const logseq = getToolBySlug('logseq')!;
	const bear = getToolBySlug('bear')!;
	const notion = getToolBySlug('notion')!;
	const focalboard = getToolBySlug('focalboard')!;
	const roam = getToolBySlug('roam-research')!;

	it('enforces platform Must Haves', () => {
		const state = createDefaultQuizState();
		state.platforms.android = 'mh';
		expect(passesMustHaves(bear, state)).toBe(false);
		expect(passesMustHaves(obsidian, state)).toBe(true);
	});

	it('enforces core Must Haves (active_development, works_offline, self_hostable, open_source, subscription_free, e2ee, plain_text_export)', () => {
		const activeOnly = createDefaultQuizState();
		activeOnly.core.active_development = 'mh';
		expect(passesMustHaves(focalboard, activeOnly)).toBe(false);
		expect(passesMustHaves(obsidian, activeOnly)).toBe(true);

		const offlineOnly = createDefaultQuizState();
		offlineOnly.core.works_offline = 'mh';
		expect(passesMustHaves(notion, offlineOnly)).toBe(false);
		expect(passesMustHaves(obsidian, offlineOnly)).toBe(true);

		const selfHostOnly = createDefaultQuizState();
		selfHostOnly.core.self_hostable = 'mh';
		expect(passesMustHaves(notion, selfHostOnly)).toBe(false);
		expect(passesMustHaves(logseq, selfHostOnly)).toBe(true);

		const ossOnly = createDefaultQuizState();
		ossOnly.core.open_source = 'mh';
		expect(passesMustHaves(obsidian, ossOnly)).toBe(false);
		expect(passesMustHaves(logseq, ossOnly)).toBe(true);

		const subFreeOnly = createDefaultQuizState();
		subFreeOnly.core.subscription_free = 'mh';
		expect(passesMustHaves(roam, subFreeOnly)).toBe(false);
		expect(passesMustHaves(obsidian, subFreeOnly)).toBe(true);

		const e2eeOnly = createDefaultQuizState();
		e2eeOnly.core.e2ee = 'mh';
		expect(passesMustHaves(notion, e2eeOnly)).toBe(false);
		expect(passesMustHaves(obsidian, e2eeOnly)).toBe(true);

		const ptOnly = createDefaultQuizState();
		ptOnly.core.plain_text_export = 'mh';
		expect(passesMustHaves(getToolBySlug('asana')!, ptOnly)).toBe(false);
		expect(passesMustHaves(obsidian, ptOnly)).toBe(true);
	});

	it('enforces feature Must Haves including paid exclusion when subscription_free is Must Have', () => {
		const state = createDefaultQuizState();
		state.features.graph_view = 'mh';
		expect(passesMustHaves(notion, state)).toBe(false);
		expect(passesMustHaves(obsidian, state)).toBe(true);

		state.core.subscription_free = 'mh';
		state.features.cross_device_sync = 'mh';
		// Obsidian sync is native_paid, so eliminated when both subscription_free and cross_device_sync are MH
		expect(passesMustHaves(obsidian, state)).toBe(false);

		const plannedTool = structuredClone(obsidian);
		plannedTool.features.gantt_chart = {
			status: 'planned',
			source_url: 'https://example.com/roadmap'
		};
		const plannedState = createDefaultQuizState();
		plannedState.features.gantt_chart = 'mh';
		expect(passesMustHaves(plannedTool, plannedState)).toBe(false);
	});
});

describe('zero-results relaxation & scoring', () => {
	it('suggests downgrading Must Haves to Nice to Have when zero tools survive', () => {
		const state = createDefaultQuizState();
		state.platforms.ios = 'mh';
		state.platforms.android = 'mh';
		state.platforms.web = 'mh';
		state.platforms.desktop_oss = 'mh';
		state.core.open_source = 'mh';
		state.core.e2ee = 'mh';
		state.features.gantt_chart = 'mh';
		state.features.slack_integration = 'mh';

		const result = evaluateTools(ALL_TOOLS, state);
		expect(result.matches).toHaveLength(0);
		expect(result.eliminatedCount).toBe(ALL_TOOLS.length);
		expect(result.relaxationSuggestions.length).toBeGreaterThan(0);
	});

	it('scores Nice to Have and Must Have criteria and surfaces caveats', () => {
		const state = createDefaultQuizState();
		state.platforms.macos = 'mh';
		state.platforms.web = 'nth';
		state.core.active_development = 'nth';
		state.core.works_offline = 'mh';
		state.core.self_hostable = 'nth';
		state.core.open_source = 'nth';
		state.core.subscription_free = 'nth';
		state.core.e2ee = 'nth';
		state.core.plain_text_export = 'nth';
		state.features.kanban_board = 'nth';
		state.features.bidirectional_links = 'mh';

		const obsidian = getToolBySlug('obsidian')!;
		const scored = scoreTool(obsidian, state);
		expect(scored.score).toBeGreaterThan(50);
		expect(scored.whyItFits.length).toBeGreaterThan(0);
		expect(scored.caveats.some((c) => c.key === 'open_source')).toBe(true);
		expect(scored.caveats.some((c) => c.key === 'kanban_board')).toBe(true);
	});

	it('omits health penalty when active_development is Dont Care', () => {
		const state = createDefaultQuizState();
		state.core.active_development = 'dc';
		const dendron = getToolBySlug('dendron')!;
		const scored = scoreTool(dendron, state);
		expect(scored.healthPenalty).toBe(0);
		expect(scored.score).toBe(100);
	});
});
