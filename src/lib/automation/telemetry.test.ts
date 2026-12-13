import { describe, expect, it } from 'vitest';
import {
	deriveMaintenanceStatus,
	hashPricingHtml,
	normalizePricingHtml,
	parseLatestRssDate,
	parseRepoUrl
} from './telemetry';

describe('parseRepoUrl', () => {
	it('parses GitHub and GitLab/KDE URLs', () => {
		expect(parseRepoUrl('https://github.com/logseq/logseq')).toEqual({
			provider: 'github',
			owner: 'logseq',
			repo: 'logseq'
		});
		expect(parseRepoUrl('https://gitlab.gnome.org/World/apostrophe')).toEqual({
			provider: 'gitlab',
			host: 'https://gitlab.gnome.org',
			projectPath: 'World/apostrophe'
		});
		expect(parseRepoUrl('https://invent.kde.org/office/ghostwriter')).toEqual({
			provider: 'gitlab',
			host: 'https://invent.kde.org',
			projectPath: 'office/ghostwriter'
		});
		expect(parseRepoUrl('not-a-url')).toBeNull();
		expect(parseRepoUrl('https://example.com/foo/bar')).toBeNull();
	});
});

describe('deriveMaintenanceStatus', () => {
	const now = new Date('2026-12-13T00:00:00Z');

	it('flags archived repos as abandoned', () => {
		expect(
			deriveMaintenanceStatus({
				currentStatus: 'active',
				archived: true,
				lastActivityIso: '2026-12-01',
				now
			})
		).toBe('abandoned');
	});

	it('applies 180d slowing and 365d abandoned thresholds', () => {
		expect(
			deriveMaintenanceStatus({
				currentStatus: 'slowing',
				lastActivityIso: '2026-11-15',
				now
			})
		).toBe('active');

		expect(
			deriveMaintenanceStatus({
				currentStatus: 'active',
				lastActivityIso: '2026-04-01',
				now
			})
		).toBe('slowing');

		expect(
			deriveMaintenanceStatus({
				currentStatus: 'maintenance_mode',
				lastActivityIso: '2026-04-01',
				now
			})
		).toBe('maintenance_mode');

		expect(
			deriveMaintenanceStatus({
				currentStatus: 'active',
				lastActivityIso: '2025-10-01',
				now
			})
		).toBe('abandoned');
	});
});

describe('parseLatestRssDate', () => {
	it('extracts newest date from RSS or Atom XML', () => {
		const xml = `
			<feed>
				<entry><updated>2026-05-10T12:00:00Z</updated></entry>
				<entry><pubDate>Mon, 01 Dec 2026 08:00:00 GMT</pubDate></entry>
			</feed>
		`;
		expect(parseLatestRssDate(xml)).toBe('2026-12-01');
		expect(parseLatestRssDate('<feed></feed>')).toBeNull();
	});
});

describe('pricing HTML hashing', () => {
	it('ignores scripts, comments, UUIDs, and timestamps', () => {
		const pageA = `
			<html>
				<script>window.nonce="abc"</script>
				<!-- build 123 -->
				<body><h1>Pro Plan $8/mo</h1><span>2026-12-13T09:00:00Z</span><span>550e8400-e29b-41d4-a716-446655440000</span></body>
			</html>
		`;
		const pageB = `
			<html>
				<script>window.nonce="xyz"</script>
				<body><h1>Pro Plan $8/mo</h1><span>2026-12-20T18:30:00Z</span><span>11111111-2222-3333-4444-555555555555</span></body>
			</html>
		`;
		const pageC = `<html><body><h1>Pro Plan $12/mo</h1></body></html>`;

		expect(normalizePricingHtml(pageA)).toBe(normalizePricingHtml(pageB));
		expect(hashPricingHtml(pageA)).toBe(hashPricingHtml(pageB));
		expect(hashPricingHtml(pageA)).not.toBe(hashPricingHtml(pageC));
	});
});
