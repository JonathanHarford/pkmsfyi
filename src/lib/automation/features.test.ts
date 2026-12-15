import { describe, expect, it } from 'vitest';
import { ALL_TOOLS } from '$lib/data/tools';
import {
	analyzeFeatureSignals,
	formatFeatureRadarMarkdown,
	type FeatureSignal
} from './features';

describe('weekly feature tracking radar', () => {
	it('ranks recurring untracked feature themes across >= 2 tools', () => {
		const signals: FeatureSignal[] = [
			{
				toolSlug: 'obsidian',
				toolName: 'Obsidian',
				source: 'release',
				title: 'Official Web Clipper extension',
				url: 'https://github.com/obsidianmd/obsidian-clipper/releases/tag/v1.0'
			},
			{
				toolSlug: 'joplin',
				toolName: 'Joplin',
				source: 'issue',
				title: 'Improve web clipper PDF capture',
				url: 'https://github.com/laurent22/joplin/issues/123',
				reactions: 42
			},
			{
				toolSlug: 'logseq',
				toolName: 'Logseq',
				source: 'release',
				title: 'FSRS spaced repetition flashcards',
				url: 'https://github.com/logseq/logseq/releases/tag/v0.11'
			}
		];

		const { candidateThemes } = analyzeFeatureSignals({ signals, tools: ALL_TOOLS });
		expect(candidateThemes.map((c) => c.theme.id)).toEqual(['web_clipper']);
		expect(candidateThemes[0].toolCount).toBe(2);
	});

	it('flags planned features that appear in a new release', () => {
		const sample = structuredClone(ALL_TOOLS[0]);
		sample.features.gantt_chart = {
			status: 'planned',
			source_url: 'https://example.com/roadmap'
		};

		const { plannedGraduations } = analyzeFeatureSignals({
			tools: [sample],
			signals: [
				{
					toolSlug: sample.slug,
					toolName: sample.name,
					source: 'release',
					title: 'v2.0 — New Gantt chart timeline view',
					url: 'https://github.com/example/repo/releases/tag/v2.0',
					date: '2026-12-15'
				}
			]
		});

		expect(plannedGraduations).toHaveLength(1);
		expect(plannedGraduations[0].featureKey).toBe('gantt_chart');
	});

	it('formats a clean markdown digest', () => {
		const empty = formatFeatureRadarMarkdown({
			runDate: '2026-12-15',
			candidateThemes: [],
			plannedGraduations: []
		});
		expect(empty).toContain('No new feature tracking signals');
	});
});
