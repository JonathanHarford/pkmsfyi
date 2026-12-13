import { describe, expect, it } from 'vitest';
import {
	filterNewReviews,
	formatReviewDigestMarkdown,
	isReviewOlderThanMonths,
	type ReviewCandidate
} from './reviews';

describe('review discovery helpers', () => {
	const sample: ReviewCandidate = {
		toolSlug: 'obsidian',
		toolName: 'Obsidian',
		title: 'Three years with Obsidian: what held up and what broke',
		source: 'Hacker News / blog.example.com',
		date: '2026-10-15',
		url: 'https://blog.example.com/obsidian-three-years',
		points: 240
	};

	it('detects reviews older than 18 months', () => {
		const now = new Date('2026-12-13T00:00:00Z');
		expect(isReviewOlderThanMonths('2026-06-01', 18, now)).toBe(false);
		expect(isReviewOlderThanMonths('2024-01-01', 18, now)).toBe(true);
		expect(isReviewOlderThanMonths('not-a-date', 18, now)).toBe(false);
	});

	it('deduplicates, blocks spam domains, and caps per tool', () => {
		const filtered = filterNewReviews({
			candidates: [
				sample,
				{ ...sample, url: 'https://blog.example.com/obsidian-three-years/' }, // duplicate
				{
					...sample,
					title: 'Affiliate spam listicle',
					url: 'https://spam-listicle.example/top-10'
				},
				{
					...sample,
					title: 'Already linked review',
					url: 'https://existing.example/review'
				},
				{
					...sample,
					title: 'Older review',
					date: '2026-01-01',
					url: 'https://blog.example.com/older'
				}
			],
			existingUrls: ['https://existing.example/review'],
			blockedDomains: ['spam-listicle.example'],
			maxPerTool: 1
		});

		expect(filtered).toHaveLength(1);
		expect(filtered[0].title).toBe(sample.title);
	});

	it('formats grouped Markdown digest', () => {
		const md = formatReviewDigestMarkdown([sample], '2026-12-13');
		expect(md).toContain('Recent PKM Review Candidates — 2026-12-13');
		expect(md).toContain('Obsidian (`obsidian`)');
		expect(md).toContain('240 pts');
		expect(formatReviewDigestMarkdown([], '2026-12-13')).toContain('No new review candidates');
	});
});
