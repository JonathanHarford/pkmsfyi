import type { UpdateEntry } from '../schema/update.ts';

export interface TelemetrySummaryInput {
	runDate: string;
	runIso?: string;
	updatedToolNames: string[];
	statusChanges?: Array<{ name: string; from: string; to: string }>;
}

export function sortUpdatesNewestFirst(entries: UpdateEntry[]): UpdateEntry[] {
	return [...entries].sort((a, b) => {
		const dateCmp = b.date.localeCompare(a.date);
		if (dateCmp !== 0) return dateCmp;
		return b.id.localeCompare(a.id);
	});
}

export function buildTelemetryUpdateEntry(input: TelemetrySummaryInput): UpdateEntry | null {
	const names = [...new Set(input.updatedToolNames)].sort((a, b) => a.localeCompare(b));
	if (names.length === 0) return null;

	const maxListed = 5;
	const listed =
		names.length <= maxListed
			? names.join(', ')
			: `${names.slice(0, maxListed).join(', ')}, and ${names.length - maxListed} more`;

	const noun = names.length === 1 ? 'tool' : 'tools';
	const sentences: string[] = [
		`Automated telemetry refreshed activity data for ${names.length} ${noun} (${listed}).`
	];

	const statusChanges = input.statusChanges ?? [];
	if (statusChanges.length > 0) {
		const formatted = statusChanges.map((c) => `${c.name} (${c.from} → ${c.to})`).join(', ');
		sentences.push(`Status changes: ${formatted}.`);
	}

	return {
		id: `telemetry-${input.runDate}`,
		date: input.runIso ?? input.runDate,
		title: `Telemetry update (${input.runDate})`,
		body: sentences.join(' '),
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
