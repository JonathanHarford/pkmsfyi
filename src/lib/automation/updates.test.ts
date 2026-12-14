import { describe, expect, it } from 'vitest';
import {
	buildTelemetryUpdateEntry,
	generateRssXml,
	upsertUpdateEntry
} from './updates';
import { UpdateEntrySchema } from '../schema/update';

describe('updates microblog & RSS helpers', () => {
	it('returns null when no tools changed', () => {
		expect(
			buildTelemetryUpdateEntry({
				runDate: '2026-12-20',
				updatedToolNames: []
			})
		).toBeNull();
	});

	it('builds a concise telemetry entry for a few tools and status changes', () => {
		const entry = buildTelemetryUpdateEntry({
			runDate: '2026-12-20',
			runIso: '2026-12-20T06:00:00Z',
			updatedToolNames: ['Obsidian', 'Logseq', 'Logseq'],
			statusChanges: [{ name: 'Dendron', from: 'slowing', to: 'abandoned' }]
		});

		expect(entry).not.toBeNull();
		expect(UpdateEntrySchema.parse(entry)).toEqual(entry);
		expect(entry?.id).toBe('telemetry-2026-12-20');
		expect(entry?.source).toBe('telemetry');
		expect(entry?.body).toContain('2 tools (Logseq, Obsidian)');
		expect(entry?.body).toContain('Dendron (slowing → abandoned)');
	});

	it('truncates long tool lists cleanly', () => {
		const entry = buildTelemetryUpdateEntry({
			runDate: '2026-12-20',
			updatedToolNames: ['A', 'B', 'C', 'D', 'E', 'F', 'G']
		});

		expect(entry?.body).toBe(
			'Automated telemetry refreshed activity data for 7 tools (A, B, C, D, E, and 2 more).'
		);
	});

	it('upserts by id and sorts newest first', () => {
		const initial = [
			{
				id: '2026-12-14-launch',
				date: '2026-12-14',
				body: 'Initial release.',
				source: 'manual' as const
			},
			{
				id: 'telemetry-2026-12-20',
				date: '2026-12-20T06:00:00Z',
				body: 'First run.',
				source: 'telemetry' as const
			}
		];

		const updated = upsertUpdateEntry(initial, {
			id: 'telemetry-2026-12-20',
			date: '2026-12-20T07:00:00Z',
			body: 'Second run.',
			source: 'telemetry'
		});

		expect(updated).toHaveLength(2);
		expect(updated[0].id).toBe('telemetry-2026-12-20');
		expect(updated[0].body).toBe('Second run.');
		expect(updated[1].id).toBe('2026-12-14-launch');
	});

	it('generates valid RSS 2.0 XML with escaped entities and permalinks', () => {
		const xml = generateRssXml(
			[
				{
					id: '2026-12-14-note',
					date: '2026-12-14',
					title: 'Notes & <updates>',
					body: 'Added "quoted" entry & more.',
					source: 'manual'
				}
			],
			{ buildDate: new Date('2026-12-14T12:00:00Z') }
		);

		expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
		expect(xml).toContain(
			'<atom:link href="https://pkms.fyi/rss.xml" rel="self" type="application/rss+xml" />'
		);
		expect(xml).toContain('<title>Notes &amp; &lt;updates&gt;</title>');
		expect(xml).toContain('<description>Added &quot;quoted&quot; entry &amp; more.</description>');
		expect(xml).toContain('<link>https://pkms.fyi/about#2026-12-14-note</link>');
		expect(xml).toContain(
			'<guid isPermaLink="true">https://pkms.fyi/about#2026-12-14-note</guid>'
		);
		expect(xml).toContain('<pubDate>Mon, 14 Dec 2026 00:00:00 GMT</pubDate>');
	});
});
