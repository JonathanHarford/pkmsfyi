import type { ReviewLink } from '$lib/schema/tool';

export interface ReviewCandidate extends ReviewLink {
	toolSlug: string;
	toolName: string;
	points?: number;
}

export function isReviewOlderThanMonths(
	isoDate: string,
	months = 18,
	now = new Date()
): boolean {
	const parsed = Date.parse(isoDate);
	if (Number.isNaN(parsed)) return false;
	const cutoff = new Date(now);
	cutoff.setMonth(cutoff.getMonth() - months);
	return parsed < cutoff.getTime();
}

export function filterNewReviews(params: {
	candidates: ReviewCandidate[];
	existingUrls: string[];
	blockedDomains?: string[];
	maxPerTool?: number;
}): ReviewCandidate[] {
	const existing = new Set(params.existingUrls.map((u) => u.replace(/\/+$/, '').toLowerCase()));
	const blocked = new Set((params.blockedDomains ?? []).map((d) => d.toLowerCase()));
	const maxPerTool = params.maxPerTool ?? 5;

	const seen = new Set<string>();
	const perToolCount = new Map<string, number>();

	const sorted = [...params.candidates].sort((a, b) => {
		const dateDiff = b.date.localeCompare(a.date);
		if (dateDiff !== 0) return dateDiff;
		return (b.points ?? 0) - (a.points ?? 0);
	});

	const out: ReviewCandidate[] = [];
	for (const c of sorted) {
		const normUrl = c.url.replace(/\/+$/, '').toLowerCase();
		if (seen.has(normUrl) || existing.has(normUrl)) continue;

		try {
			const host = new URL(c.url).hostname.toLowerCase().replace(/^www\./, '');
			if (blocked.has(host)) continue;
		} catch {
			continue;
		}

		const count = perToolCount.get(c.toolSlug) ?? 0;
		if (count >= maxPerTool) continue;

		seen.add(normUrl);
		perToolCount.set(c.toolSlug, count + 1);
		out.push(c);
	}

	return out;
}

export function formatReviewDigestMarkdown(
	candidates: ReviewCandidate[],
	runDate: string
): string {
	if (candidates.length === 0) {
		return `No new review candidates found on ${runDate}.`;
	}

	const byTool = new Map<string, ReviewCandidate[]>();
	for (const c of candidates) {
		const list = byTool.get(c.toolSlug) ?? [];
		list.push(c);
		byTool.set(c.toolSlug, list);
	}

	const lines = [
		`## Recent PKM Review Candidates — ${runDate}`,
		'',
		`Found **${candidates.length}** candidate reviews/write-ups across **${byTool.size}** tools.`,
		''
	];

	for (const [slug, list] of [...byTool.entries()].sort(([a], [b]) => a.localeCompare(b))) {
		lines.push(`### ${list[0].toolName} (\`${slug}\`)`);
		for (const item of list) {
			const pts = item.points ? ` · ${item.points} pts` : '';
			lines.push(`- **${item.date}** — [${item.title}](${item.url}) (*${item.source}*${pts})`);
		}
		lines.push('');
	}

	lines.push('To publish a review, add it to the `reviews` array in `data/tools/<slug>.json`.');
	return lines.join('\n');
}
