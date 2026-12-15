import { FEATURE_LABELS, type FeatureKey, type PKMTool } from '../schema/tool';

export interface CandidateFeatureTheme {
	id: string;
	label: string;
	description: string;
	pattern: RegExp;
}

export const CANDIDATE_FEATURE_THEMES: CandidateFeatureTheme[] = [
	{
		id: 'databases_properties',
		label: 'Structured databases / properties',
		description: 'Typed frontmatter properties, database views, or queryable tables',
		pattern: /\b(database view|frontmatter propert|custom propert|relational table|bases view|table view)\b/i
	},
	{
		id: 'spaced_repetition',
		label: 'Spaced repetition / flashcards',
		description: 'Built-in SRS / FSRS / Anki-style flashcard review',
		pattern: /\b(spaced repetition|flashcards?|fsrs|anki sync)\b/i
	},
	{
		id: 'web_clipper',
		label: 'Web clipper / read-it-later',
		description: 'Official browser extension or read-it-later article capture',
		pattern: /\b(web clipper|browser extension|read[- ]it[- ]later|clip(ping)? web)\b/i
	},
	{
		id: 'pdf_annotation',
		label: 'PDF annotation & OCR',
		description: 'Built-in PDF reader, highlighting, or image/PDF OCR search',
		pattern: /\b(pdf annotat|pdf highlight|pdf reader|\bocr\b|epub reader)\b/i
	},
	{
		id: 'voice_transcription',
		label: 'Voice notes & transcription',
		description: 'Audio recording with automatic speech-to-text transcription',
		pattern: /\b(voice notes?|voice memos?|transcrib\w*|speech[- ]to[- ]text|whisper)\b/i
	},
	{
		id: 'handwriting_stylus',
		label: 'Handwriting / stylus / ink',
		description: 'Freehand ink, Apple Pencil, or stylus drawing inside notes',
		pattern: /\b(handwriting|stylus|apple pencil|freehand ink|drawing pad)\b/i
	},
	{
		id: 'publish_site',
		label: 'Web publishing / digital garden',
		description: 'Publish notes directly as public web pages or a custom-domain site',
		pattern: /\b(publish(ing)? site|digital garden|custom domain|public share link|static site)\b/i
	},
	{
		id: 'daily_notes',
		label: 'Daily notes / journaling',
		description: 'Dedicated daily/periodic notes workflow and templates',
		pattern: /\b(daily notes?|periodic notes?|journal(ing)? mode)\b/i
	},
	{
		id: 'task_management',
		label: 'Recurring tasks & reminders',
		description: 'Due dates, reminders, recurring tasks, or time tracking',
		pattern: /\b(recurring tasks?|task reminders?|due dates?|pomodoro|time[- ]?tracking)\b/i
	},
	{
		id: 'email_capture',
		label: 'Email-to-note / newsletter inbox',
		description: 'Forward emails or subscribe to newsletters directly into notes',
		pattern: /\b(email[- ]to[- ]note|forward email|newsletter inbox)\b/i
	},
	{
		id: 'math_latex',
		label: 'LaTeX / math equations',
		description: 'Inline and block math rendering via KaTeX or MathJax',
		pattern: /\b(latex|katex|mathjax|math equations?)\b/i
	},
	{
		id: 'diagrams_mermaid',
		label: 'Mermaid / text diagrams',
		description: 'Code-based diagrams such as Mermaid or PlantUML',
		pattern: /\b(mermaid|plantuml|diagramming)\b/i
	},
	{
		id: 'vim_emacs_keybindings',
		label: 'Vim / Emacs keybindings',
		description: 'Modal editing or Emacs keybinding support',
		pattern: /\b(vim mode|vim keybind|emacs keybind)\b/i
	},
	{
		id: 'biometric_2fa',
		label: 'Passkeys / 2FA / biometric lock',
		description: 'App-level Touch ID / Face ID lock, TOTP 2FA, or passkey login',
		pattern: /\b(passkeys?|webauthn|biometric lock|touch id|face id|totp)\b/i
	}
];

export const TRACKED_FEATURE_PATTERNS: Record<FeatureKey, RegExp> = {
	plain_text_syntax: /\b(markdown|plain[- ]text)\b/i,
	code_blocks_syntax_highlighting: /\b(code block|syntax highlight)\b/i,
	bidirectional_links: /\b(backlinks?|bidirectional link|wikilinks?)\b/i,
	graph_view: /\b(graph view|knowledge graph|link graph)\b/i,
	kanban_board: /\b(kanban|board view)\b/i,
	gantt_chart: /\b(gantt|timeline view)\b/i,
	mindmap: /\b(mind ?map)\b/i,
	whiteboard_canvas: /\b(whiteboard|canvas|excalidraw)\b/i,
	calendar_view: /\b(calendar view|calendar sync)\b/i,
	local_storage: /\b(local[- ]first|local storage|offline mode)\b/i,
	cloud_storage: /\b(cloud storage|hosted sync)\b/i,
	cross_device_sync: /\b(cross[- ]device sync|mobile sync|end[- ]to[- ]end sync)\b/i,
	collaboration: /\b(real[- ]time collab|multiplayer|shared workspace)\b/i,
	slack_integration: /\b(slack integration|slack bot|slack app)\b/i,
	ai_content_generation: /\b(ai writing|ai assistant|ai generat|llm)\b/i,
	ai_semantic_qa: /\b(semantic search|ask ai|rag|ai q&a|chat with notes)\b/i,
	plugin_marketplace: /\b(plugin marketplace|plugin system|community plugins?|extensions? api)\b/i,
	mcp_or_api_extensibility: /\b(mcp server|model context protocol|public api|rest api)\b/i
};

export interface FeatureSignal {
	toolSlug: string;
	toolName: string;
	source: 'release' | 'issue';
	title: string;
	body?: string;
	url: string;
	date?: string;
	reactions?: number;
}

export interface RankedFeatureTheme {
	theme: CandidateFeatureTheme;
	toolCount: number;
	signals: FeatureSignal[];
}

export interface PlannedGraduationHint {
	toolSlug: string;
	toolName: string;
	featureKey: FeatureKey;
	releaseTitle: string;
	releaseUrl: string;
	releaseDate?: string;
	planUrl?: string;
}

export function analyzeFeatureSignals(params: {
	signals: FeatureSignal[];
	tools: PKMTool[];
	minToolsPerTheme?: number;
}): {
	candidateThemes: RankedFeatureTheme[];
	plannedGraduations: PlannedGraduationHint[];
} {
	const minTools = params.minToolsPerTheme ?? 2;
	const themeMatches = new Map<string, Map<string, FeatureSignal>>();

	for (const signal of params.signals) {
		const text = `${signal.title}\n${signal.body ?? ''}`;
		for (const theme of CANDIDATE_FEATURE_THEMES) {
			if (!theme.pattern.test(text)) continue;
			let byTool = themeMatches.get(theme.id);
			if (!byTool) {
				byTool = new Map();
				themeMatches.set(theme.id, byTool);
			}
			const existing = byTool.get(signal.toolSlug);
			if (
				!existing ||
				(signal.source === 'release' && existing.source === 'issue') ||
				(signal.reactions ?? 0) > (existing.reactions ?? 0)
			) {
				byTool.set(signal.toolSlug, signal);
			}
		}
	}

	const candidateThemes: RankedFeatureTheme[] = [];
	for (const theme of CANDIDATE_FEATURE_THEMES) {
		const byTool = themeMatches.get(theme.id);
		if (!byTool || byTool.size < minTools) continue;
		const signals = [...byTool.values()].sort((a, b) => a.toolName.localeCompare(b.toolName));
		candidateThemes.push({
			theme,
			toolCount: byTool.size,
			signals
		});
	}
	candidateThemes.sort(
		(a, b) => b.toolCount - a.toolCount || a.theme.label.localeCompare(b.theme.label)
	);

	// Check if any release mentions a currently "planned" feature
	const toolMap = new Map(params.tools.map((t) => [t.slug, t]));
	const plannedGraduations: PlannedGraduationHint[] = [];
	const seenHints = new Set<string>();

	for (const signal of params.signals) {
		if (signal.source !== 'release') continue;
		const tool = toolMap.get(signal.toolSlug);
		if (!tool) continue;
		const text = `${signal.title}\n${signal.body ?? ''}`;

		for (const [rawKey, entry] of Object.entries(tool.features)) {
			if (entry.status !== 'planned') continue;
			const key = rawKey as FeatureKey;
			if (!TRACKED_FEATURE_PATTERNS[key].test(text)) continue;
			const hintId = `${tool.slug}:${key}`;
			if (seenHints.has(hintId)) continue;
			seenHints.add(hintId);
			plannedGraduations.push({
				toolSlug: tool.slug,
				toolName: tool.name,
				featureKey: key,
				releaseTitle: signal.title,
				releaseUrl: signal.url,
				releaseDate: signal.date,
				planUrl: entry.source_url
			});
		}
	}

	return { candidateThemes, plannedGraduations };
}

export function formatFeatureRadarMarkdown(params: {
	runDate: string;
	candidateThemes: RankedFeatureTheme[];
	plannedGraduations: PlannedGraduationHint[];
}): string {
	const { runDate, candidateThemes, plannedGraduations } = params;
	if (candidateThemes.length === 0 && plannedGraduations.length === 0) {
		return `No new feature tracking signals discovered on ${runDate}.`;
	}

	const lines: string[] = [`## Weekly Feature Tracking Radar — ${runDate}`, ''];

	if (candidateThemes.length > 0) {
		lines.push(
			'### Candidate features worth tracking',
			'',
			'Recurring feature themes across recent releases and top-voted issues in tracked PKM repositories (not yet in `FEATURE_KEYS`):',
			'',
			'| Feature Theme | Tools | Recent Releases / Top Issues |',
			'| :--- | ---: | :--- |'
		);

		for (const item of candidateThemes) {
			const links = item.signals
				.slice(0, 5)
				.map((s) => `[${s.toolName}](${s.url}) (${s.source})`)
				.join(', ');
			const more = item.signals.length > 5 ? `, +${item.signals.length - 5} more` : '';
			lines.push(`| **${item.theme.label}** — ${item.theme.description} | ${item.toolCount} | ${links}${more} |`);
		}
		lines.push('');
	}

	if (plannedGraduations.length > 0) {
		lines.push(
			'### Planned features that may have shipped',
			'',
			'Recent releases mentioning features currently marked `planned` in `data/tools/*.json`:',
			''
		);
		for (const h of plannedGraduations) {
			const featureLabel = FEATURE_LABELS[h.featureKey].label;
			const planLink = h.planUrl ? ` ([evidence](${h.planUrl}))` : '';
			lines.push(
				`- **${h.toolName}** — \`${h.featureKey}\` (${featureLabel})${planLink}: mentioned in [${h.releaseTitle}](${h.releaseUrl})${h.releaseDate ? ` (${h.releaseDate})` : ''}`
			);
		}
		lines.push('');
	}

	lines.push(
		'To promote a feature into the directory schema, add it to `FeaturesMapSchema` in `src/lib/schema/tool.ts` and populate `data/tools/*.json`.'
	);

	return lines.join('\n');
}
