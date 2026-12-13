export interface DiscoveryCandidate {
	fullName: string;
	name: string;
	description: string;
	repoUrl: string;
	homepageUrl?: string;
	stars: number;
	license?: string;
	pushedAt: string;
	matchedTopic: string;
}

export function normalizeUrlKey(raw?: string): string | null {
	if (!raw) return null;
	try {
		const url = new URL(raw);
		const host = url.hostname.toLowerCase().replace(/^www\./, '');
		const path = url.pathname.replace(/\/+$/, '').toLowerCase();
		return `${host}${path}`;
	} catch {
		return null;
	}
}

export function filterNewCandidates(params: {
	candidates: DiscoveryCandidate[];
	existingRepoUrls: string[];
	existingWebsiteUrls: string[];
	ignoredRepos: string[];
	minStars?: number;
}): DiscoveryCandidate[] {
	const minStars = params.minStars ?? 500;
	const knownRepos = new Set(
		params.existingRepoUrls.map((u) => normalizeUrlKey(u)).filter(Boolean)
	);
	const knownSites = new Set(
		params.existingWebsiteUrls
			.map((u) => {
				try {
					return new URL(u).hostname.toLowerCase().replace(/^www\./, '');
				} catch {
					return null;
				}
			})
			.filter(Boolean)
	);
	const ignored = new Set(params.ignoredRepos.map((r) => r.toLowerCase()));

	const seen = new Set<string>();
	const result: DiscoveryCandidate[] = [];

	for (const c of params.candidates) {
		if (c.stars < minStars) continue;
		const repoKey = normalizeUrlKey(c.repoUrl);
		if (!repoKey || seen.has(repoKey) || knownRepos.has(repoKey)) continue;
		if (ignored.has(c.fullName.toLowerCase())) continue;

		if (c.homepageUrl) {
			try {
				const host = new URL(c.homepageUrl).hostname.toLowerCase().replace(/^www\./, '');
				if (knownSites.has(host)) continue;
			} catch {
				// Ignore malformed homepage URL
			}
		}

		seen.add(repoKey);
		result.push(c);
	}

	return result.sort((a, b) => b.stars - a.stars);
}

export function formatDiscoveryDigestMarkdown(
	candidates: DiscoveryCandidate[],
	runDate: string
): string {
	if (candidates.length === 0) {
		return `No new PKM candidates discovered on ${runDate}.`;
	}

	const lines = [
		`## PKM Discovery Radar — ${runDate}`,
		'',
		`Found **${candidates.length}** candidate repositories not yet in \`data/tools/\` or \`data/ignored.json\`.`,
		'',
		'| Repository | Stars | License | Last Push | Homepage | Description |',
		'| :--- | ---: | :--- | :--- | :--- | :--- |'
	];

	for (const c of candidates.slice(0, 30)) {
		const desc = (c.description || '—').replace(/\|/g, '\\|').slice(0, 120);
		const home = c.homepageUrl ? `[site](${c.homepageUrl})` : '—';
		lines.push(
			`| [${c.fullName}](${c.repoUrl}) | ${c.stars.toLocaleString('en-US')} | ${c.license ?? 'Unknown'} | ${c.pushedAt.slice(0, 10)} | ${home} | ${desc} |`
		);
	}

	lines.push(
		'',
		'To decline a repo permanently, add its `owner/repo` to `data/ignored.json`. To include it, add a validated profile in `data/tools/<slug>.json`.'
	);

	return lines.join('\n');
}
