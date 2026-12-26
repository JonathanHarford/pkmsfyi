import { describe, expect, it } from 'vitest';
import {
	buildTelemetryUpdateEntry,
	buildToolDiffUpdateEntry,
	diffSubstantiveToolChanges,
	generateRssXml,
	upsertUpdateEntry
} from './updates';
import type { PKMTool } from '../schema/tool';
import { UpdateEntrySchema } from '../schema/update';

function makeTool(overrides: Partial<PKMTool> = {}): PKMTool {
	const feature = { status: 'none' as const };
	return {
		slug: 'affine',
		name: 'AFFiNE',
		tagline: 'Workspace.',
		website_url: 'https://affine.pro',
		primary_category: 'all_in_one',
		mental_models: ['pages_and_databases'],
		upkeep_model: 'manual',
		learning_curve: 2,
		tinkering_ceiling: 3,
		pricing_model: 'freemium_generous',
		license_type: 'open_source_osi',
		platforms: ['macos', 'web'],
		offline_first: true,
		mobile_quick_capture: 3,
		encryption: 'transit_and_rest_only',
		plain_text_export: 'native_free',
		features: {
			plain_text_syntax: feature,
			code_blocks_syntax_highlighting: feature,
			bidirectional_links: feature,
			graph_view: feature,
			kanban_board: feature,
			gantt_chart: feature,
			mindmap: feature,
			whiteboard_canvas: feature,
			calendar_view: feature,
			local_storage: feature,
			cloud_storage: feature,
			cross_device_sync: feature,
			collaboration: feature,
			slack_integration: feature,
			ai_content_generation: feature,
			ai_semantic_qa: feature,
			plugin_marketplace: feature,
			mcp_or_api_extensibility: feature
		},
		migration: { import_formats: ['Markdown'], export_formats: ['Markdown'], lock_in_risk: 'low' },
		health: {
			maintenance_status: 'active',
			last_verified_date: '2026-12-13',
			last_release_date: '2026-12-12',
			commits_6m: 434,
			releases_6m: 29,
			trust_notes: []
		},
		...overrides
	};
}

describe('updates microblog & RSS helpers', () => {
	it('returns null when no maintenance statuses changed', () => {
		expect(
			buildTelemetryUpdateEntry({
				runDate: '2026-12-20',
				statusChanges: []
			})
		).toBeNull();
	});

	it('lists exact per-tool maintenance status changes sorted by tool name', () => {
		const entry = buildTelemetryUpdateEntry({
			runDate: '2026-12-20',
			runIso: '2026-12-20T06:00:00Z',
			statusChanges: [
				{ name: 'Obsidian', from: 'slowing', to: 'active' },
				{ name: 'Dendron', from: 'slowing', to: 'abandoned' },
				{ name: 'Unchanged', from: 'active', to: 'active' }
			]
		});

		expect(entry).not.toBeNull();
		expect(UpdateEntrySchema.parse(entry)).toEqual(entry);
		expect(entry?.id).toBe('telemetry-2026-12-20');
		expect(entry?.source).toBe('telemetry');
		expect(entry?.body).toBe(
			['Dendron: status Slowing → Abandoned', 'Obsidian: status Slowing → Active'].join('\n')
		);
	});

	it('never truncates long status-change lists', () => {
		const entry = buildTelemetryUpdateEntry({
			runDate: '2026-12-20',
			statusChanges: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name) => ({
				name,
				from: 'active',
				to: 'slowing'
			}))
		});

		const lines = entry?.body.split('\n') ?? [];
		expect(lines).toHaveLength(7);
		expect(entry?.body).not.toContain('more');
		expect(lines[6]).toBe('G: status Active → Slowing');
	});

	it('ignores commit, release, and date telemetry noise in substantive diffs', () => {
		const before = makeTool();
		const after = makeTool({
			health: {
				...before.health,
				last_verified_date: '2026-12-20',
				last_release_date: '2026-12-20',
				commits_6m: 999,
				releases_6m: 40
			}
		});

		expect(diffSubstantiveToolChanges([before], [after])).toEqual([]);
		expect(
			buildToolDiffUpdateEntry({
				runDate: '2026-12-20',
				beforeTools: [before],
				afterTools: [after]
			})
		).toBeNull();
	});

	it('reports feature, pricing, platform, status, and added/removed tool changes', () => {
		const affineBefore = makeTool();
		const affineAfter = makeTool({
			pricing_model: 'subscription_only',
			platforms: ['macos', 'web', 'ios'],
			features: {
				...affineBefore.features,
				plugin_marketplace: { status: 'native_free' }
			},
			health: {
				...affineBefore.health,
				maintenance_status: 'slowing'
			}
		});
		const removed = makeTool({ slug: 'old-tool', name: 'Old Tool' });
		const added = makeTool({ slug: 'new-tool', name: 'New Tool' });

		const entry = buildToolDiffUpdateEntry({
			runDate: '2026-12-27',
			beforeTools: [affineBefore, removed],
			afterTools: [affineAfter, added]
		});

		expect(entry).not.toBeNull();
		expect(UpdateEntrySchema.parse(entry)).toEqual(entry);
		expect(entry?.body).toBe(
			[
				'AFFiNE: status Active → Slowing, pricing Generous Free Tier → Subscription Only, platforms +iOS, Plugin marketplace No → Yes',
				'Added New Tool',
				'Removed Old Tool'
			].join('\n')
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
