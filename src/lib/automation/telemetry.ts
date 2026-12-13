import type { MaintenanceStatus } from '$lib/schema/tool';

export type ParsedRepo =
	| { provider: 'github'; owner: string; repo: string }
	| { provider: 'gitlab'; host: string; projectPath: string };

export function parseRepoUrl(repoUrl: string): ParsedRepo | null {
	let url: URL;
	try {
		url = new URL(repoUrl);
	} catch {
		return null;
	}

	const parts = url.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
	if (parts.length < 2) return null;

	const host = url.hostname.toLowerCase();
	if (host === 'github.com' || host === 'www.github.com') {
		return {
			provider: 'github',
			owner: parts[0],
			repo: parts[1].replace(/\.git$/, '')
		};
	}

	if (host.includes('gitlab') || host === 'invent.kde.org') {
		return {
			provider: 'gitlab',
			host: url.origin,
			projectPath: parts.join('/').replace(/\.git$/, '')
		};
	}

	return null;
}

export function deriveMaintenanceStatus(params: {
	currentStatus: MaintenanceStatus;
	archived?: boolean;
	lastActivityIso?: string;
	now?: Date;
}): MaintenanceStatus {
	if (params.archived) return 'abandoned';
	if (!params.lastActivityIso) return params.currentStatus;

	const last = new Date(params.lastActivityIso);
	if (Number.isNaN(last.getTime())) return params.currentStatus;

	const now = params.now ?? new Date();
	const diffDays = Math.floor((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));

	if (diffDays >= 365) return 'abandoned';
	if (diffDays >= 180) {
		return params.currentStatus === 'maintenance_mode' ? 'maintenance_mode' : 'slowing';
	}
	return 'active';
}

export function parseLatestRssDate(xml: string): string | null {
	const matches: number[] = [];
	const tagRegex = /<(?:pubDate|updated|published)>([^<]+)<\/(?:pubDate|updated|published)>/gi;

	let match: RegExpExecArray | null;
	while ((match = tagRegex.exec(xml)) !== null) {
		const raw = match[1].trim();
		const parsed = Date.parse(raw);
		if (!Number.isNaN(parsed)) {
			matches.push(parsed);
		}
	}

	if (matches.length === 0) return null;
	const newest = new Date(Math.max(...matches));
	return newest.toISOString().slice(0, 10);
}

export function normalizePricingHtml(html: string): string {
	return html
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
		.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '')
		.replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
}

export function hashPricingHtml(html: string): string {
	const normalized = normalizePricingHtml(html);
	let h1 = 0x811c9dc5;
	let h2 = 0x01000193;
	for (let i = 0; i < normalized.length; i++) {
		const c = normalized.charCodeAt(i);
		h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
		h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
	}
	return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
