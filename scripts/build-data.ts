import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	CATEGORY_LABELS,
	ENCRYPTION_LABELS,
	FEATURE_KEYS,
	FEATURE_LABELS,
	LICENSE_LABELS,
	MAINTENANCE_LABELS,
	PLATFORM_LABELS,
	PRICING_LABELS,
	SUPPORT_LEVEL_META,
	type PKMTool
} from '../src/lib/schema/tool.ts';
import {
	generateRssXml,
	sortUpdatesNewestFirst
} from '../src/lib/automation/updates.ts';
import { loadAndValidateTools, loadAndValidateUpdates } from './validate-data.ts';

function toYaml(value: unknown, indent = 0): string {
	const pad = '  '.repeat(indent);

	if (value === null || value === undefined) return 'null';
	if (typeof value === 'boolean' || typeof value === 'number') return String(value);
	if (typeof value === 'string') {
		if (
			value === '' ||
			/[:#\-\n\r\t"'{}[\],&*!?|>%@`]/.test(value) ||
			/^\s|\s$/.test(value) ||
			/^(true|false|null|yes|no|on|off|\d+(\.\d+)?)$/i.test(value)
		) {
			return JSON.stringify(value);
		}
		return value;
	}

	if (Array.isArray(value)) {
		if (value.length === 0) return '[]';
		return value
			.map((item) => {
				if (item !== null && typeof item === 'object') {
					const nested = toYaml(item, indent + 1);
					const lines = nested.split('\n');
					return `${pad}- ${lines[0].trimStart()}\n${lines.slice(1).join('\n')}`.trimEnd();
				}
				return `${pad}- ${toYaml(item, indent + 1)}`;
			})
			.join('\n');
	}

	if (typeof value === 'object') {
		const entries = Object.entries(value as Record<string, unknown>).filter(
			([, v]) => v !== undefined
		);
		if (entries.length === 0) return '{}';
		return entries
			.map(([k, v]) => {
				if (v !== null && typeof v === 'object') {
					const isEmptyArr = Array.isArray(v) && v.length === 0;
					const isEmptyObj = !Array.isArray(v) && Object.keys(v).length === 0;
					if (isEmptyArr || isEmptyObj) {
						return `${pad}${k}: ${isEmptyArr ? '[]' : '{}'}`;
					}
					return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
				}
				return `${pad}${k}: ${toYaml(v, indent + 1)}`;
			})
			.join('\n');
	}

	return String(value);
}

function csvCell(val: unknown): string {
	const s = val === null || val === undefined ? '' : String(val);
	if (/[",\n\r]/.test(s)) {
		return `"${s.replace(/"/g, '""')}"`;
	}
	return s;
}

function isSelfHostable(tool: PKMTool): boolean {
	if (
		tool.features.local_storage.status === 'self_hosted_only' ||
		tool.features.cloud_storage.status === 'self_hosted_only' ||
		tool.features.cross_device_sync.status === 'self_hosted_only'
	) {
		return true;
	}
	if (tool.features.local_storage.status === 'native_free') {
		if (tool.license_type !== 'proprietary') return true;
		if (tool.features.cloud_storage.status === 'none' || tool.slug === 'obsidian') return true;
	}
	return false;
}

function toCsv(tools: PKMTool[]): string {
	const headers = [
		'Name',
		'Slug',
		'Tagline',
		'Category',
		'Activity',
		'Last Release',
		'Commits (6m)',
		'Releases (6m)',
		'Pricing',
		'License',
		'License Type',
		'Works Offline',
		'Can Be Self-Hosted',
		'Encryption',
		'Plain-Text Export',
		'Platforms',
		...FEATURE_KEYS.map((k) => FEATURE_LABELS[k].label),
		'Website URL',
		'Repo URL'
	];

	const lines = [headers.map(csvCell).join(',')];

	for (const t of tools) {
		const row = [
			t.name,
			t.slug,
			t.tagline,
			CATEGORY_LABELS[t.primary_category],
			MAINTENANCE_LABELS[t.health.maintenance_status],
			t.health.last_release_date ?? '',
			t.health.commits_6m ?? '',
			t.health.releases_6m ?? '',
			PRICING_LABELS[t.pricing_model],
			t.license_name ?? LICENSE_LABELS[t.license_type],
			LICENSE_LABELS[t.license_type],
			t.offline_first ? 'Yes' : 'No',
			isSelfHostable(t) ? 'Yes' : 'No',
			ENCRYPTION_LABELS[t.encryption],
			SUPPORT_LEVEL_META[t.plain_text_export].shortLabel,
			t.platforms.map((p) => PLATFORM_LABELS[p]).join('; '),
			...FEATURE_KEYS.map((k) => SUPPORT_LEVEL_META[t.features[k].status].shortLabel),
			t.website_url,
			t.repo_url ?? ''
		];
		lines.push(row.map(csvCell).join(','));
	}

	return lines.join('\n') + '\n';
}

const { tools, errors: toolErrors } = loadAndValidateTools();
const { updates, errors: updateErrors } = loadAndValidateUpdates();
const errors = [...toolErrors, ...updateErrors];

if (errors.length > 0) {
	console.error(`Build failed: ${errors.length} schema error(s):`);
	for (const e of errors) console.error(`  - ${e}`);
	process.exit(1);
}

const sorted = [...tools].sort((a, b) => a.name.localeCompare(b.name));
const sortedUpdates = sortUpdatesNewestFirst(updates);

const genDir = join(process.cwd(), 'src', 'lib', 'generated');
mkdirSync(genDir, { recursive: true });
const jsonPath = join(genDir, 'tools.json');
writeFileSync(jsonPath, JSON.stringify(sorted));
const updatesJsonPath = join(genDir, 'updates.json');
writeFileSync(updatesJsonPath, JSON.stringify(sortedUpdates));

const publicDataDir = join(process.cwd(), 'static', 'data');
mkdirSync(publicDataDir, { recursive: true });

const yamlPath = join(publicDataDir, 'tools.yaml');
const yamlHeader = [
	'# pkms.fyi — Open PKM Dataset',
	`# Tools: ${sorted.length}`,
	`# Generated: ${new Date().toISOString().slice(0, 10)}`,
	'# License: Open data — primary source URLs included per claim.',
	'',
	''
].join('\n');
writeFileSync(yamlPath, yamlHeader + toYaml({ tools: sorted }) + '\n');

const csvPath = join(publicDataDir, 'tools.csv');
writeFileSync(csvPath, toCsv(sorted));

const today = new Date().toISOString().slice(0, 10);
const staticRoutes = ['/', '/tools', '/compare', '/open-data', '/about'];
const sitemapEntries = [
	...staticRoutes.map(
		(path) => `  <url><loc>https://pkms.fyi${path}</loc><lastmod>${today}</lastmod></url>`
	),
	...sorted.map(
		(t) =>
			`  <url><loc>https://pkms.fyi/tools/${t.slug}</loc><lastmod>${t.health.last_verified_date}</lastmod></url>`
	)
];
const sitemapPath = join(process.cwd(), 'static', 'sitemap.xml');
writeFileSync(
	sitemapPath,
	`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>\n`
);

const rssPath = join(process.cwd(), 'static', 'rss.xml');
writeFileSync(rssPath, generateRssXml(sortedUpdates));

console.log(
	`✓ Bundled ${sorted.length} tools and ${sortedUpdates.length} updates into generated JSON, static/data/tools.{yaml,csv}, static/sitemap.xml, and static/rss.xml`
);
