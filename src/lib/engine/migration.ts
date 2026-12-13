import type { PKMTool } from '$lib/schema/tool';
import { getActivityRank } from './scoring';

export type MigrationQuality = 'direct' | 'clean' | 'partial' | 'manual_only';

export interface MigrationPath {
	source: PKMTool;
	target: PKMTool;
	quality: MigrationQuality;
	directImporter?: string;
	cleanFormats: string[];
	structuredFormats: string[];
	allMatchedFormats: string[];
	summary: string;
}

/** Source-tool slug -> native importer format token used in target.migration.import_formats */
const SOURCE_NATIVE_IMPORTER: Record<string, string> = {
	notion: 'notion_zip',
	obsidian: 'obsidian',
	'roam-research': 'roam_json',
	trello: 'trello_json',
	bear: 'bear_bear2bk',
	joplin: 'jex'
};

const CLEAN_PLAIN_TEXT_FORMATS = new Set([
	'markdown',
	'plain_text',
	'org_mode',
	'textbundle',
	'opml'
]);

const STRUCTURED_FORMATS = new Set(['html', 'csv', 'json', 'ical', 'edn']);

export const FORMAT_LABELS: Record<string, string> = {
	markdown: 'Markdown (.md)',
	plain_text: 'Plain Text (.txt)',
	org_mode: 'Org-mode',
	textbundle: 'TextBundle',
	opml: 'OPML',
	html: 'HTML',
	csv: 'CSV',
	json: 'JSON',
	ical: 'iCal (.ics)',
	edn: 'EDN',
	pdf: 'PDF',
	docx: 'Word (.docx)',
	epub: 'EPUB',
	latex: 'LaTeX',
	png: 'PNG',
	notion_zip: 'Notion ZIP Importer',
	obsidian: 'Obsidian Vault Importer',
	roam_json: 'Roam JSON Importer',
	trello_json: 'Trello JSON Importer',
	bear_bear2bk: 'Bear Backup Importer',
	evernote_enex: 'Evernote (.enex)',
	anki_apkg: 'Anki (.apkg)',
	jex: 'Joplin (.jex)',
	protobuf_anyblock: 'Anytype Protobuf',
	focalboard_archive: 'Focalboard Archive'
};

export const QUALITY_META: Record<
	MigrationQuality,
	{ label: string; rank: number; tone: 'direct' | 'clean' | 'partial' | 'manual' }
> = {
	direct: { label: 'Direct Importer', rank: 4, tone: 'direct' },
	clean: { label: 'Clean Plain-Text', rank: 3, tone: 'clean' },
	partial: { label: 'Partial / Structured', rank: 2, tone: 'partial' },
	manual_only: { label: 'Manual / Lossy', rank: 1, tone: 'manual' }
};

export function formatDisplayName(fmt: string): string {
	return FORMAT_LABELS[fmt] ?? fmt.replace(/_/g, ' ');
}

export function evaluateMigrationPath(source: PKMTool, target: PKMTool): MigrationPath {
	const targetImports = new Set(target.migration.import_formats);
	const sourceExports = new Set(source.migration.export_formats);

	const nativeToken = SOURCE_NATIVE_IMPORTER[source.slug];
	const directImporter = nativeToken && targetImports.has(nativeToken) ? nativeToken : undefined;

	const cleanFormats: string[] = [];
	const structuredFormats: string[] = [];

	for (const fmt of sourceExports) {
		if (!targetImports.has(fmt)) continue;
		if (CLEAN_PLAIN_TEXT_FORMATS.has(fmt)) {
			cleanFormats.push(fmt);
		} else if (STRUCTURED_FORMATS.has(fmt)) {
			structuredFormats.push(fmt);
		}
	}

	// Plain-text <-> Markdown compatibility when source exports plain_text and target imports markdown (or vice versa)
	if (cleanFormats.length === 0) {
		if (sourceExports.has('markdown') && targetImports.has('plain_text')) {
			cleanFormats.push('plain_text');
		} else if (sourceExports.has('plain_text') && targetImports.has('markdown')) {
			cleanFormats.push('markdown');
		}
	}

	const allMatchedFormats = [
		...(directImporter ? [directImporter] : []),
		...cleanFormats,
		...structuredFormats
	];

	let quality: MigrationQuality;
	let summary: string;

	if (directImporter) {
		quality = 'direct';
		const extras = cleanFormats.length > 0 ? ` + ${cleanFormats.map(formatDisplayName).join(', ')}` : '';
		summary = `Dedicated ${formatDisplayName(directImporter)}${extras}`;
	} else if (cleanFormats.length > 0) {
		quality = 'clean';
		summary = `Clean transfer via ${cleanFormats.map(formatDisplayName).join(', ')}`;
	} else if (structuredFormats.length > 0) {
		quality = 'partial';
		summary = `Structured export/import via ${structuredFormats.map(formatDisplayName).join(', ')} (some formatting/links may need cleanup)`;
	} else {
		quality = 'manual_only';
		summary = 'No overlapping automated format — requires manual copy/paste or third-party converter';
	}

	return {
		source,
		target,
		quality,
		directImporter,
		cleanFormats,
		structuredFormats,
		allMatchedFormats,
		summary
	};
}

const lockInRank = { low: 1, medium: 2, high: 3 } as const;

export function computeMigrationPaths(source: PKMTool, allTools: PKMTool[]): MigrationPath[] {
	return allTools
		.filter((t) => t.slug !== source.slug)
		.map((target) => evaluateMigrationPath(source, target))
		.sort((a, b) => {
			const qDiff = QUALITY_META[b.quality].rank - QUALITY_META[a.quality].rank;
			if (qDiff !== 0) return qDiff;
			const actDiff =
				getActivityRank(b.target.health.maintenance_status) -
				getActivityRank(a.target.health.maintenance_status);
			if (actDiff !== 0) return actDiff;
			const lockDiff =
				lockInRank[a.target.migration.lock_in_risk] -
				lockInRank[b.target.migration.lock_in_risk];
			if (lockDiff !== 0) return lockDiff;
			return a.target.name.localeCompare(b.target.name);
		});
}
