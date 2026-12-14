import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	deriveMaintenanceStatus,
	hashPricingHtml,
	parseLatestRssDate,
	parseRepoUrl
} from '../src/lib/automation/telemetry.ts';
import {
	buildTelemetryUpdateEntry,
	upsertUpdateEntry
} from '../src/lib/automation/updates.ts';
import { PKMToolSchema, type PKMTool } from '../src/lib/schema/tool.ts';
import { UpdatesFileSchema } from '../src/lib/schema/update.ts';

interface TelemetryReport {
	runDate: string;
	updatedTools: string[];
	abandonedAlerts: Array<{ slug: string; name: string; reason: string; url?: string }>;
	pricingAlerts: Array<{ slug: string; name: string; pricing_url: string }>;
	errors: Array<{ slug: string; step: string; message: string }>;
}

const toolsDir = join(process.cwd(), 'data', 'tools');
const pricingHashesPath = join(process.cwd(), 'data', '.pricing-hashes.json');
const updatesPath = join(process.cwd(), 'data', 'updates.json');
const reportArgIdx = process.argv.indexOf('--report');
const reportOutPath = reportArgIdx !== -1 ? process.argv[reportArgIdx + 1] : null;
const dryRun = process.argv.includes('--dry-run');

const githubHeaders: Record<string, string> = {
	Accept: 'application/vnd.github+json',
	'User-Agent': 'pkmsfyi-telemetry-bot'
};
if (process.env.GITHUB_TOKEN) {
	githubHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<any> {
	const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res.json();
}

async function pollGitHub(owner: string, repo: string) {
	const repoData = await fetchJson(`https://api.github.com/repos/${owner}/${repo}`, githubHeaders);
	const sixMonthsAgoMs = Date.now() - 180 * 24 * 60 * 60 * 1000;
	const since6m = new Date(sixMonthsAgoMs).toISOString();

	let lastReleaseDate: string | undefined;
	let releases6m: number | undefined;
	try {
		const releases = await fetchJson(
			`https://api.github.com/repos/${owner}/${repo}/releases?per_page=30`,
			githubHeaders
		);
		if (Array.isArray(releases)) {
			if (releases[0]?.published_at) {
				lastReleaseDate = String(releases[0].published_at).slice(0, 10);
			}
			releases6m = releases.filter(
				(r: any) => r?.published_at && Date.parse(r.published_at) >= sixMonthsAgoMs
			).length;
		}
	} catch {
		// Some repos use tags instead of GitHub Releases
	}

	let commits6m: number | undefined;
	try {
		const statsRes = await fetch(
			`https://api.github.com/repos/${owner}/${repo}/stats/commit_activity`,
			{ headers: githubHeaders, signal: AbortSignal.timeout(15000) }
		);
		if (statsRes.status === 200) {
			const weeks = (await statsRes.json()) as Array<{ total?: number }>;
			if (Array.isArray(weeks) && weeks.length > 0) {
				commits6m = weeks.slice(-26).reduce((sum, w) => sum + (w.total ?? 0), 0);
			}
		}
	} catch {
		// Fall through to commits list
	}
	if (commits6m === undefined) {
		try {
			const commits = await fetchJson(
				`https://api.github.com/repos/${owner}/${repo}/commits?since=${encodeURIComponent(since6m)}&per_page=100`,
				githubHeaders
			);
			if (Array.isArray(commits)) commits6m = commits.length;
		} catch {
			// Ignore commit count failure
		}
	}

	const pushedDate = repoData?.pushed_at ? String(repoData.pushed_at).slice(0, 10) : undefined;
	return {
		archived: Boolean(repoData?.archived),
		lastReleaseDate: lastReleaseDate ?? pushedDate,
		lastActivityIso: pushedDate ?? lastReleaseDate,
		commits6m,
		releases6m
	};
}

async function pollGitLab(host: string, projectPath: string) {
	const encoded = encodeURIComponent(projectPath);
	const project = await fetchJson(`${host}/api/v4/projects/${encoded}`, {
		'User-Agent': 'pkmsfyi-telemetry-bot'
	});
	const sixMonthsAgoMs = Date.now() - 180 * 24 * 60 * 60 * 1000;
	const since6m = new Date(sixMonthsAgoMs).toISOString();

	let commits6m: number | undefined;
	try {
		const commits = await fetchJson(
			`${host}/api/v4/projects/${encoded}/repository/commits?since=${encodeURIComponent(since6m)}&per_page=100`,
			{ 'User-Agent': 'pkmsfyi-telemetry-bot' }
		);
		if (Array.isArray(commits)) commits6m = commits.length;
	} catch {
		// Ignore
	}

	let releases6m: number | undefined;
	try {
		const releases = await fetchJson(
			`${host}/api/v4/projects/${encoded}/releases?per_page=30`,
			{ 'User-Agent': 'pkmsfyi-telemetry-bot' }
		);
		if (Array.isArray(releases)) {
			releases6m = releases.filter(
				(r: any) => r?.released_at && Date.parse(r.released_at) >= sixMonthsAgoMs
			).length;
		}
	} catch {
		// Ignore
	}

	const lastActivity = project?.last_activity_at
		? String(project.last_activity_at).slice(0, 10)
		: undefined;
	return {
		archived: Boolean(project?.archived),
		lastReleaseDate: lastActivity,
		lastActivityIso: lastActivity,
		commits6m,
		releases6m
	};
}

const existingHashes: Record<string, string> = existsSync(pricingHashesPath)
	? JSON.parse(readFileSync(pricingHashesPath, 'utf-8'))
	: {};
const nextHashes: Record<string, string> = { ...existingHashes };

const runNow = new Date();
const report: TelemetryReport = {
	runDate: runNow.toISOString().slice(0, 10),
	updatedTools: [],
	abandonedAlerts: [],
	pricingAlerts: [],
	errors: []
};
const updatedToolNames: string[] = [];
const statusChanges: Array<{ name: string; from: string; to: string }> = [];

const files = readdirSync(toolsDir)
	.filter((f) => f.endsWith('.json'))
	.sort();

for (const file of files) {
	const fullPath = join(toolsDir, file);
	const tool = PKMToolSchema.parse(JSON.parse(readFileSync(fullPath, 'utf-8'))) as PKMTool;
	const beforeJson = JSON.stringify(tool);

	// 1. Open-source repository polling
	if (tool.repo_url) {
		const parsed = parseRepoUrl(tool.repo_url);
		if (parsed) {
			try {
				const stats =
					parsed.provider === 'github'
						? await pollGitHub(parsed.owner, parsed.repo)
						: await pollGitLab(parsed.host, parsed.projectPath);

				if (stats.lastReleaseDate) {
					tool.health.last_release_date = stats.lastReleaseDate;
				}
				if (stats.commits6m !== undefined) {
					tool.health.commits_6m = stats.commits6m;
				}
				if (stats.releases6m !== undefined) {
					tool.health.releases_6m = stats.releases6m;
				}

				const prevStatus = tool.health.maintenance_status;
				const nextStatus = deriveMaintenanceStatus({
					currentStatus: prevStatus,
					archived: stats.archived,
					lastActivityIso: stats.lastActivityIso
				});
				tool.health.maintenance_status = nextStatus;

				if (nextStatus !== prevStatus) {
					statusChanges.push({ name: tool.name, from: prevStatus, to: nextStatus });
				}

				if (nextStatus === 'abandoned' && prevStatus !== 'abandoned') {
					report.abandonedAlerts.push({
						slug: tool.slug,
						name: tool.name,
						reason: stats.archived
							? 'Repository is archived'
							: `No activity since ${stats.lastActivityIso ?? 'unknown'}`,
						url: tool.repo_url
					});
				}
			} catch (err) {
				report.errors.push({
					slug: tool.slug,
					step: 'repo_poll',
					message: (err as Error).message
				});
			}
		}
	}

	// 2. Closed-source changelog RSS polling
	if (tool.changelog_rss) {
		try {
			const res = await fetch(tool.changelog_rss, {
				headers: { 'User-Agent': 'pkmsfyi-telemetry-bot' },
				signal: AbortSignal.timeout(15000)
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const xml = await res.text();
			const latest = parseLatestRssDate(xml);
			if (latest && (!tool.health.last_release_date || latest > tool.health.last_release_date)) {
				tool.health.last_release_date = latest;
			}
		} catch (err) {
			report.errors.push({
				slug: tool.slug,
				step: 'changelog_rss',
				message: (err as Error).message
			});
		}
	}

	// 3. Pricing page normalized hash watcher
	if (tool.pricing_url) {
		try {
			const res = await fetch(tool.pricing_url, {
				headers: { 'User-Agent': 'pkmsfyi-telemetry-bot' },
				signal: AbortSignal.timeout(15000)
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const html = await res.text();
			const hash = hashPricingHtml(html);
			const prevHash = existingHashes[tool.slug];
			if (prevHash && prevHash !== hash) {
				report.pricingAlerts.push({
					slug: tool.slug,
					name: tool.name,
					pricing_url: tool.pricing_url
				});
			}
			nextHashes[tool.slug] = hash;
		} catch (err) {
			report.errors.push({
				slug: tool.slug,
				step: 'pricing_watch',
				message: (err as Error).message
			});
		}
	}

	if (JSON.stringify(tool) !== beforeJson) {
		PKMToolSchema.parse(tool);
		if (!dryRun) {
			writeFileSync(fullPath, JSON.stringify(tool, null, 2) + '\n');
		}
		report.updatedTools.push(tool.slug);
		updatedToolNames.push(tool.name);
	}
}

if (!dryRun && updatedToolNames.length > 0) {
	const existingUpdates = existsSync(updatesPath)
		? UpdatesFileSchema.parse(JSON.parse(readFileSync(updatesPath, 'utf-8')))
		: [];
	const entry = buildTelemetryUpdateEntry({
		runDate: report.runDate,
		runIso: runNow.toISOString(),
		updatedToolNames,
		statusChanges
	});
	if (entry) {
		const nextUpdates = UpdatesFileSchema.parse(upsertUpdateEntry(existingUpdates, entry));
		writeFileSync(updatesPath, JSON.stringify(nextUpdates, null, 2) + '\n');
	}
}

if (!dryRun && JSON.stringify(nextHashes) !== JSON.stringify(existingHashes)) {
	writeFileSync(pricingHashesPath, JSON.stringify(nextHashes, null, 2) + '\n');
}

if (reportOutPath) {
	writeFileSync(reportOutPath, JSON.stringify(report, null, 2) + '\n');
}

console.log(
	`Telemetry complete: ${report.updatedTools.length} updated, ${report.abandonedAlerts.length} abandoned alerts, ${report.pricingAlerts.length} pricing alerts, ${report.errors.length} errors.`
);
