import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	filterNewCandidates,
	formatDiscoveryDigestMarkdown,
	type DiscoveryCandidate
} from '../src/lib/automation/discover.ts';
import type { PKMTool } from '../src/lib/schema/tool.ts';

const TOPICS = ['pkm', 'note-taking', 'knowledge-base', 'second-brain', 'local-first'];
const MIN_STARS = 500;

const outIdx = process.argv.indexOf('--out');
const outPath = outIdx !== -1 ? process.argv[outIdx + 1] : null;

const headers: Record<string, string> = {
	Accept: 'application/vnd.github+json',
	'User-Agent': 'pkmsfyi-discovery-bot'
};
if (process.env.GITHUB_TOKEN) {
	headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const toolsDir = join(process.cwd(), 'data', 'tools');
const existingTools = readdirSync(toolsDir)
	.filter((f) => f.endsWith('.json'))
	.map((f) => JSON.parse(readFileSync(join(toolsDir, f), 'utf-8')) as PKMTool);

const ignoredPath = join(process.cwd(), 'data', 'ignored.json');
const ignoredRepos: string[] = existsSync(ignoredPath)
	? (JSON.parse(readFileSync(ignoredPath, 'utf-8')).ignored_repos ?? [])
	: [];

const cutoff = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const rawCandidates: DiscoveryCandidate[] = [];

for (const topic of TOPICS) {
	const q = `topic:${topic} stars:>=${MIN_STARS} pushed:>=${cutoff} archived:false`;
	const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=25`;
	try {
		const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
		if (!res.ok) {
			console.warn(`Topic "${topic}" failed: HTTP ${res.status}`);
			continue;
		}
		const data = (await res.json()) as { items?: any[] };
		for (const item of data.items ?? []) {
			rawCandidates.push({
				fullName: item.full_name,
				name: item.name,
				description: item.description ?? '',
				repoUrl: item.html_url,
				homepageUrl: item.homepage || undefined,
				stars: item.stargazers_count ?? 0,
				license: item.license?.spdx_id ?? undefined,
				pushedAt: item.pushed_at ?? '',
				matchedTopic: topic
			});
		}
	} catch (err) {
		console.warn(`Topic "${topic}" error: ${(err as Error).message}`);
	}
}

const filtered = filterNewCandidates({
	candidates: rawCandidates,
	existingRepoUrls: existingTools.map((t) => t.repo_url).filter((u): u is string => Boolean(u)),
	existingWebsiteUrls: existingTools.map((t) => t.website_url),
	ignoredRepos,
	minStars: MIN_STARS
});

const runDate = new Date().toISOString().slice(0, 10);
const markdown = formatDiscoveryDigestMarkdown(filtered, runDate);

if (outPath) {
	writeFileSync(outPath, markdown + '\n');
}

console.log(`Discovery complete: ${filtered.length} new candidates.`);
