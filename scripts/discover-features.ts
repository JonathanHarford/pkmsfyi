import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	analyzeFeatureSignals,
	formatFeatureRadarMarkdown,
	type FeatureSignal
} from '../src/lib/automation/features.ts';
import { parseRepoUrl } from '../src/lib/automation/telemetry.ts';
import { PKMToolSchema, type PKMTool } from '../src/lib/schema/tool.ts';

const outIdx = process.argv.indexOf('--out');
const outPath = outIdx !== -1 ? process.argv[outIdx + 1] : null;

const headers: Record<string, string> = {
	Accept: 'application/vnd.github+json',
	'User-Agent': 'pkmsfyi-feature-radar'
};
if (process.env.GITHUB_TOKEN) {
	headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function fetchJson(url: string): Promise<any> {
	const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res.json();
}

const toolsDir = join(process.cwd(), 'data', 'tools');
const tools: PKMTool[] = readdirSync(toolsDir)
	.filter((f) => f.endsWith('.json'))
	.sort()
	.map((f) => PKMToolSchema.parse(JSON.parse(readFileSync(join(toolsDir, f), 'utf-8'))));

const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
const signals: FeatureSignal[] = [];

for (const tool of tools) {
	if (!tool.repo_url) continue;
	const parsed = parseRepoUrl(tool.repo_url);
	if (!parsed || parsed.provider !== 'github') continue;

	const { owner, repo } = parsed;

	// 1. Recent releases (last 30 days)
	try {
		const releases = await fetchJson(
			`https://api.github.com/repos/${owner}/${repo}/releases?per_page=10`
		);
		if (Array.isArray(releases)) {
			for (const r of releases) {
				const pubMs = r?.published_at ? Date.parse(r.published_at) : NaN;
				if (!Number.isNaN(pubMs) && pubMs < thirtyDaysAgoMs) continue;
				if (!r?.html_url) continue;
				signals.push({
					toolSlug: tool.slug,
					toolName: tool.name,
					source: 'release',
					title: String(r.name || r.tag_name || 'Release'),
					body: typeof r.body === 'string' ? r.body.slice(0, 4000) : '',
					url: String(r.html_url),
					date: r.published_at ? String(r.published_at).slice(0, 10) : undefined
				});
			}
		}
	} catch (err) {
		console.warn(`Releases fetch failed for ${tool.slug}: ${(err as Error).message}`);
	}

	// 2. Top-voted open issues (proxy for high-demand features)
	try {
		const issues = await fetchJson(
			`https://api.github.com/repos/${owner}/${repo}/issues?state=open&sort=reactions-+1&direction=desc&per_page=8`
		);
		if (Array.isArray(issues)) {
			for (const issue of issues) {
				if (issue?.pull_request || !issue?.html_url || !issue?.title) continue;
				signals.push({
					toolSlug: tool.slug,
					toolName: tool.name,
					source: 'issue',
					title: String(issue.title),
					url: String(issue.html_url),
					reactions: Number(issue.reactions?.['+1'] ?? 0)
				});
			}
		}
	} catch (err) {
		console.warn(`Issues fetch failed for ${tool.slug}: ${(err as Error).message}`);
	}
}

const runDate = new Date().toISOString().slice(0, 10);
const { candidateThemes, plannedGraduations } = analyzeFeatureSignals({ signals, tools });
const markdown = formatFeatureRadarMarkdown({ runDate, candidateThemes, plannedGraduations });

if (outPath) {
	writeFileSync(outPath, markdown + '\n');
}

console.log(
	`Feature radar complete: ${candidateThemes.length} candidate themes, ${plannedGraduations.length} planned graduation hints from ${signals.length} signals.`
);
