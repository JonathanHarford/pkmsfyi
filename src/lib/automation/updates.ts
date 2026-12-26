import {
	ENCRYPTION_LABELS,
	FEATURE_KEYS,
	FEATURE_LABELS,
	LICENSE_LABELS,
	MAINTENANCE_LABELS,
	PLATFORM_LABELS,
	PRICING_LABELS,
	SUPPORT_LEVEL_META,
	type PKMTool
} from '../schema/tool';
import type { UpdateEntry, UpdateSource } from '../schema/update.ts';

export interface TelemetryStatusChange {
	name: string;
	from: string;
	to: string;
}

export interface TelemetrySummaryInput {
	runDate: string;
	runIso?: string;
	statusChanges: TelemetryStatusChange[];
}

export interface ToolDiffSummaryInput {
	runDate: string;
	runIso?: string;
	beforeTools: PKMTool[];
	afterTools: PKMTool[];
	id?: string;
	title?: string;
	source?: UpdateSource;
}

function diffSingleTool(before: PKMTool, after: PKMTool): string[] {
	const changes: string[] = [];

	if (before.health.maintenance_status !== after.health.maintenance_status) {
		const from = MAINTENANCE_LABELS[before.health.maintenance_status];
		const to = MAINTENANCE_LABELS[after.health.maintenance_status];
		changes.push(`status ${from} → ${to}`);
	}

	if (before.pricing_model !== after.pricing_model) {
		changes.push(
			`pricing ${PRICING_LABELS[before.pricing_model]} → ${PRICING_LABELS[after.pricing_model]}`
		);
	}

	if (before.license_type !== after.license_type) {
		changes.push(
			`license ${LICENSE_LABELS[before.license_type]} → ${LICENSE_LABELS[after.license_type]}`
		);
	}

	if (before.encryption !== after.encryption) {
		changes.push(
			`encryption ${ENCRYPTION_LABELS[before.encryption]} → ${ENCRYPTION_LABELS[after.encryption]}`
		);
	}

	if (before.offline_first !== after.offline_first) {
		changes.push(`offline-first ${before.offline_first ? 'yes' : 'no'} → ${after.offline_first ? 'yes' : 'no'}`);
	}

	if (before.plain_text_export !== after.plain_text_export) {
		changes.push(
			`plain-text export ${SUPPORT_LEVEL_META[before.plain_text_export].shortLabel} → ${SUPPORT_LEVEL_META[after.plain_text_export].shortLabel}`
		);
	}

	const beforePlatforms = new Set(before.platforms);
	const afterPlatforms = new Set(after.platforms);
	const addedPlatforms = after.platforms.filter((p) => !beforePlatforms.has(p));
	const removedPlatforms = before.platforms.filter((p) => !afterPlatforms.has(p));
	if (addedPlatforms.length > 0 || removedPlatforms.length > 0) {
		const parts: string[] = [];
		if (addedPlatforms.length > 0) {
			parts.push(`+${addedPlatforms.map((p) => PLATFORM_LABELS[p]).join(', ')}`);
		}
		if (removedPlatforms.length > 0) {
			parts.push(`-${removedPlatforms.map((p) => PLATFORM_LABELS[p]).join(', ')}`);
		}
		changes.push(`platforms ${parts.join(' / ')}`);
	}

	for (const key of FEATURE_KEYS) {
		const from = before.features[key].status;
		const to = after.features[key].status;
		if (from !== to) {
			changes.push(
				`${FEATURE_LABELS[key].label} ${SUPPORT_LEVEL_META[from].shortLabel} → ${SUPPORT_LEVEL_META[to].shortLabel}`
			);
		}
	}

	return changes;
}

export function diffSubstantiveToolChanges(
	beforeTools: PKMTool[],
	afterTools: PKMTool[]
): string[] {
	const beforeBySlug = new Map(beforeTools.map((t) => [t.slug, t]));
	const afterBySlug = new Map(afterTools.map((t) => [t.slug, t]));
	const entries: Array<{ sortKey: string; line: string }> = [];

	for (const after of afterTools) {
		const before = beforeBySlug.get(after.slug);
		if (!before) {
			entries.push({ sortKey: after.name, line: `Added ${after.name}` });
			continue;
		}
		const changes = diffSingleTool(before, after);
		if (changes.length > 0) {
			entries.push({ sortKey: after.name, line: `${after.name}: ${changes.join(', ')}` });
		}
	}

	for (const before of beforeTools) {
		if (!afterBySlug.has(before.slug)) {
			entries.push({ sortKey: before.name, line: `Removed ${before.name}` });
		}
	}

	return entries.sort((a, b) => a.sortKey.localeCompare(b.sortKey)).map((e) => e.line);
}

export function buildToolDiffUpdateEntry(input: ToolDiffSummaryInput): UpdateEntry | null {
	const lines = diffSubstantiveToolChanges(input.beforeTools, input.afterTools);
	if (lines.length === 0) return null;

	const source = input.source ?? 'manual';
	return {
		id: input.id ?? `${source}-${input.runDate}`,
		date: input.runIso ?? input.runDate,
		title: input.title ?? `Tool updates (${input.runDate})`,
		body: lines.join('\n'),
		source
	};
}

export function sortUpdatesNewestFirst(entries: UpdateEntry[]): UpdateEntry[] {
	return [...entries].sort((a, b) => {
		const dateCmp = b.date.localeCompare(a.date);
		if (dateCmp !== 0) return dateCmp;
		return b.id.localeCompare(a.id);
	});
}

export function buildTelemetryUpdateEntry(input: TelemetrySummaryInput): UpdateEntry | null {
	const changes = [...input.statusChanges]
		.filter((c) => c.from !== c.to)
		.sort((a, b) => a.name.localeCompare(b.name));
	if (changes.length === 0) return null;

	const lines = changes.map((c) => {
		const from = MAINTENANCE_LABELS[c.from as keyof typeof MAINTENANCE_LABELS] ?? c.from;
		const to = MAINTENANCE_LABELS[c.to as keyof typeof MAINTENANCE_LABELS] ?? c.to;
		return `${c.name}: status ${from} → ${to}`;
	});

	return {
		id: `telemetry-${input.runDate}`,
		date: input.runIso ?? input.runDate,
		title: `Telemetry update (${input.runDate})`,
		body: lines.join('\n'),
		source: 'telemetry'
	};
}

export function upsertUpdateEntry(entries: UpdateEntry[], next: UpdateEntry): UpdateEntry[] {
	const filtered = entries.filter((e) => e.id !== next.id);
	return sortUpdatesNewestFirst([next, ...filtered]);
}

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function toRfc822(isoDate: string): string {
	const normalized = isoDate.includes('T') ? isoDate : `${isoDate}T00:00:00Z`;
	return new Date(normalized).toUTCString();
}

export function generateRssXml(
	entries: UpdateEntry[],
	options: {
		siteUrl?: string;
		feedPath?: string;
		aboutPath?: string;
		title?: string;
		description?: string;
		buildDate?: Date;
	} = {}
): string {
	const siteUrl = (options.siteUrl ?? 'https://pkms.fyi').replace(/\/+$/, '');
	const feedPath = options.feedPath ?? '/rss.xml';
	const aboutPath = options.aboutPath ?? '/about';
	const title = options.title ?? 'pkms.fyi';
	const description =
		options.description ?? 'Updates and automated telemetry notes from pkms.fyi.';
	const sorted = sortUpdatesNewestFirst(entries);

	const lastBuildDate = (
		options.buildDate ??
		(sorted[0]
			? new Date(sorted[0].date.includes('T') ? sorted[0].date : `${sorted[0].date}T00:00:00Z`)
			: new Date())
	).toUTCString();

	const itemsXml = sorted
		.map((entry) => {
			const itemUrl = `${siteUrl}${aboutPath}#${entry.id}`;
			const itemTitle = entry.title ?? entry.date.slice(0, 10);
			return [
				'    <item>',
				`      <title>${escapeXml(itemTitle)}</title>`,
				`      <link>${escapeXml(itemUrl)}</link>`,
				`      <guid isPermaLink="true">${escapeXml(itemUrl)}</guid>`,
				`      <pubDate>${toRfc822(entry.date)}</pubDate>`,
				`      <description>${escapeXml(entry.body)}</description>`,
				'    </item>'
			].join('\n');
		})
		.join('\n');

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
		'  <channel>',
		`    <title>${escapeXml(title)}</title>`,
		`    <link>${escapeXml(`${siteUrl}${aboutPath}`)}</link>`,
		`    <description>${escapeXml(description)}</description>`,
		'    <language>en</language>',
		`    <lastBuildDate>${lastBuildDate}</lastBuildDate>`,
		`    <atom:link href="${escapeXml(`${siteUrl}${feedPath}`)}" rel="self" type="application/rss+xml" />`,
		...(itemsXml ? [itemsXml] : []),
		'  </channel>',
		'</rss>',
		''
	].join('\n');
}
