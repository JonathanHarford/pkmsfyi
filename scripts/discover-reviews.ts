import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	filterNewReviews,
	formatReviewDigestMarkdown,
	type ReviewCandidate
} from '../src/lib/automation/reviews.ts';
import type { PKMTool } from '../src/lib/schema/tool.ts';

const outIdx = process.argv.indexOf('--out');
const outPath = outIdx !== -1 ? process.argv[outIdx + 1] : null;

const toolsDir = join(process.cwd(), 'data', 'tools');
const tools = readdirSync(toolsDir)
	.filter((f) => f.endsWith('.json'))
	.sort()
	.map((f) => JSON.parse(readFileSync(join(toolsDir, f), 'utf-8')) as PKMTool);

const cfgPath = join(process.cwd(), 'data', 'review-sources.json');
const cfg = existsSync(cfgPath)
	? JSON.parse(readFileSync(cfgPath, 'utf-8'))
	: { hn_min_points: 50, lookback_days: 540, blocked_domains: [] };

const minPoints: number = cfg.hn_min_points ?? 50;
const lookbackDays: number = cfg.lookback_days ?? 540;
const blockedDomains: string[] = cfg.blocked_domains ?? [];
const minTimestamp = Math.floor((Date.now() - lookbackDays * 24 * 60 * 60 * 1000) / 1000);

const existingUrls = tools.flatMap((t) => (t.reviews ?? []).map((r) => r.url));
const rawCandidates: ReviewCandidate[] = [];

for (const tool of tools) {
	// Skip very generic single words that cause noisy HN hits unless paired with context
	const genericNames = new Set(['Outline', 'Craft', 'Saga', 'Bear 2', 'Things 3', 'Asana']);
	const query = genericNames.has(tool.name) ? `"${tool.name}" notes` : `"${tool.name}"`;
	const numericFilters = `points>=${minPoints},created_at_i>=${minTimestamp}`;
	const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=story&restrictSearchableAttributes=title&numericFilters=${encodeURIComponent(numericFilters)}&hitsPerPage=5`;

	try {
		const res = await fetch(url, {
			headers: { 'User-Agent': 'pkmsfyi-review-radar' },
			signal: AbortSignal.timeout(12000)
		});
		if (!res.ok) continue;
		const data = (await res.json()) as { hits?: any[] };
		for (const hit of data.hits ?? []) {
			if (!hit.title || !hit.created_at) continue;
			const storyUrl: string =
				hit.url && String(hit.url).startsWith('http')
					? hit.url
					: `https://news.ycombinator.com/item?id=${hit.objectID}`;
			// Skip direct links to the tool's own homepage
			try {
				const hitHost = new URL(storyUrl).hostname.replace(/^www\./, '');
				const toolHost = new URL(tool.website_url).hostname.replace(/^www\./, '');
				if (hitHost === toolHost) continue;
			} catch {
				continue;
			}

			let sourceHost = 'Hacker News';
			try {
				const h = new URL(storyUrl).hostname.replace(/^www\./, '');
				if (h !== 'news.ycombinator.com') sourceHost = `${h} (via HN)`;
			} catch {
				// keep Hacker News
			}

			rawCandidates.push({
				toolSlug: tool.slug,
				toolName: tool.name,
				title: String(hit.title),
				source: sourceHost,
				date: String(hit.created_at).slice(0, 10),
				url: storyUrl,
				points: typeof hit.points === 'number' ? hit.points : undefined
			});
		}
	} catch {
		// Ignore transient network errors per tool
	}
}

const filtered = filterNewReviews({
	candidates: rawCandidates,
	existingUrls,
	blockedDomains,
	maxPerTool: 3
});

const runDate = new Date().toISOString().slice(0, 10);
const markdown = formatReviewDigestMarkdown(filtered, runDate);

if (outPath) {
	writeFileSync(outPath, markdown + '\n');
}

console.log(`Review radar complete: ${filtered.length} candidates across ${new Set(filtered.map((c) => c.toolSlug)).size} tools.`);
