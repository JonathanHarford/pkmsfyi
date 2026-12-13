import { describe, expect, it } from 'vitest';
import {
	filterNewCandidates,
	formatDiscoveryDigestMarkdown,
	normalizeUrlKey,
	type DiscoveryCandidate
} from './discover';

describe('discovery radar filtering & formatting', () => {
	const baseCandidate: DiscoveryCandidate = {
		fullName: 'siyuan-note/siyuan',
		name: 'siyuan',
		description: 'Privacy-first, self-hosted, fully open source personal knowledge management software',
		repoUrl: 'https://github.com/siyuan-note/siyuan',
		homepageUrl: 'https://b3log.org/siyuan/',
		stars: 20000,
		license: 'AGPL-3.0',
		pushedAt: '2026-12-10T00:00:00Z',
		matchedTopic: 'pkm'
	};

	it('normalizes URLs consistently', () => {
		expect(normalizeUrlKey('https://www.github.com/Logseq/logseq/')).toBe(
			'github.com/logseq/logseq'
		);
		expect(normalizeUrlKey('not-a-url')).toBeNull();
	});

	it('deduplicates existing repos, websites, ignored repos, and low-star noise', () => {
		const filtered = filterNewCandidates({
			candidates: [
				baseCandidate,
				{ ...baseCandidate }, // duplicate
				{
					...baseCandidate,
					fullName: 'logseq/logseq',
					repoUrl: 'https://github.com/logseq/logseq'
				},
				{
					...baseCandidate,
					fullName: 'example/obsidian-mirror',
					repoUrl: 'https://github.com/example/obsidian-mirror',
					homepageUrl: 'https://obsidian.md/'
				},
				{
					...baseCandidate,
					fullName: 'ignored/repo',
					repoUrl: 'https://github.com/ignored/repo'
				},
				{
					...baseCandidate,
					fullName: 'tiny/notes',
					repoUrl: 'https://github.com/tiny/notes',
					stars: 42
				}
			],
			existingRepoUrls: ['https://github.com/logseq/logseq'],
			existingWebsiteUrls: ['https://obsidian.md/'],
			ignoredRepos: ['ignored/repo'],
			minStars: 500
		});

		expect(filtered).toHaveLength(1);
		expect(filtered[0].fullName).toBe('siyuan-note/siyuan');
	});

	it('formats a clean Markdown table digest', () => {
		const md = formatDiscoveryDigestMarkdown([baseCandidate], '2026-12-13');
		expect(md).toContain('PKM Discovery Radar — 2026-12-13');
		expect(md).toContain('siyuan-note/siyuan');
		expect(md).toContain('AGPL-3.0');

		expect(formatDiscoveryDigestMarkdown([], '2026-12-13')).toContain('No new PKM candidates');
	});
});
