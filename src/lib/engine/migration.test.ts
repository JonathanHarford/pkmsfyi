import { describe, expect, it } from 'vitest';
import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
import {
	computeMigrationPaths,
	evaluateMigrationPath,
	formatDisplayName,
	QUALITY_META
} from './migration';

describe('migration engine', () => {
	const notion = getToolBySlug('notion')!;
	const obsidian = getToolBySlug('obsidian')!;
	const affine = getToolBySlug('affine')!;
	const bear = getToolBySlug('bear')!;
	const asana = getToolBySlug('asana')!;
	const daybridge = getToolBySlug('daybridge')!;
	const ticktick = getToolBySlug('ticktick')!;

	it('detects direct dedicated importers (e.g., Notion -> Obsidian / AFFiNE)', () => {
		const path = evaluateMigrationPath(notion, obsidian);
		expect(path.quality).toBe('direct');
		expect(path.directImporter).toBe('notion_zip');
		expect(path.summary).toContain('Notion ZIP Importer');

		const pathAffine = evaluateMigrationPath(notion, affine);
		expect(pathAffine.quality).toBe('direct');
	});

	it('detects clean plain-text / Markdown paths', () => {
		const path = evaluateMigrationPath(obsidian, bear);
		expect(path.quality).toBe('clean');
		expect(path.cleanFormats).toContain('markdown');
	});

	it('detects structured/partial paths (e.g., Asana CSV -> TickTick CSV)', () => {
		const path = evaluateMigrationPath(asana, ticktick);
		expect(path.quality).toBe('partial');
		expect(path.structuredFormats).toContain('csv');
	});

	it('flags manual_only when no automated formats overlap', () => {
		const path = evaluateMigrationPath(daybridge, obsidian);
		expect(path.quality).toBe('manual_only');
		expect(path.allMatchedFormats).toHaveLength(0);
	});

	it('computes and sorts all candidate destinations excluding source tool', () => {
		const paths = computeMigrationPaths(notion, ALL_TOOLS);
		expect(paths).toHaveLength(ALL_TOOLS.length - 1);
		expect(paths.some((p) => p.target.slug === 'notion')).toBe(false);
		for (let i = 1; i < paths.length; i++) {
			expect(QUALITY_META[paths[i - 1].quality].rank).toBeGreaterThanOrEqual(
				QUALITY_META[paths[i].quality].rank
			);
		}
	});

	it('formats known and unknown format labels cleanly', () => {
		expect(formatDisplayName('notion_zip')).toBe('Notion ZIP Importer');
		expect(formatDisplayName('custom_xml')).toBe('custom xml');
	});
});
