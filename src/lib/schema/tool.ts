import { z } from 'zod';

export const SupportLevelSchema = z.enum([
	'native_free',
	'native_paid',
	'plugin',
	'self_hosted_only',
	'limited_buggy',
	'planned',
	'none'
]);
export type SupportLevel = z.infer<typeof SupportLevelSchema>;

export const FeatureEntrySchema = z
	.object({
		status: SupportLevelSchema,
		note: z.string().min(1).optional(),
		source_url: z.string().url().optional()
	})
	.refine((entry) => entry.status !== 'planned' || Boolean(entry.source_url), {
		message: 'Planned features must include a source_url with evidence of the plan',
		path: ['source_url']
	});
export type FeatureEntry = z.infer<typeof FeatureEntrySchema>;

export const MentalModelSchema = z.enum([
	'files_and_folders',
	'outliner_blocks',
	'pages_and_databases',
	'object_based',
	'spatial_canvas',
	'ai_sorted'
]);
export type MentalModel = z.infer<typeof MentalModelSchema>;

export const PricingModelSchema = z.enum([
	'free_oss',
	'freemium_generous',
	'freemium_capped',
	'one_time_purchase',
	'subscription_only'
]);
export type PricingModel = z.infer<typeof PricingModelSchema>;

export const LicenseTypeSchema = z.enum([
	'open_source_osi',
	'source_available',
	'proprietary'
]);
export type LicenseType = z.infer<typeof LicenseTypeSchema>;

export const MaintenanceStatusSchema = z.enum([
	'active',
	'slowing',
	'maintenance_mode',
	'abandoned'
]);
export type MaintenanceStatus = z.infer<typeof MaintenanceStatusSchema>;

export const PrimaryCategorySchema = z.enum([
	'pkm_networked',
	'team_wiki',
	'task_manager',
	'minimal_editor',
	'all_in_one'
]);
export type PrimaryCategory = z.infer<typeof PrimaryCategorySchema>;

export const UpkeepModelSchema = z.enum([
	'manual',
	'semi_automated',
	'ai_automated'
]);
export type UpkeepModel = z.infer<typeof UpkeepModelSchema>;

export const PlatformSchema = z.enum([
	'windows',
	'macos',
	'desktop_oss',
	'web',
	'ios',
	'android'
]);
export type Platform = z.infer<typeof PlatformSchema>;

export const EncryptionSchema = z.enum([
	'e2ee_default',
	'e2ee_optional',
	'transit_and_rest_only',
	'none'
]);
export type Encryption = z.infer<typeof EncryptionSchema>;

export const RatingScaleSchema = z.union([
	z.literal(1),
	z.literal(2),
	z.literal(3),
	z.literal(4),
	z.literal(5)
]);
export type RatingScale = z.infer<typeof RatingScaleSchema>;

export const LockInRiskSchema = z.enum(['low', 'medium', 'high']);
export type LockInRisk = z.infer<typeof LockInRiskSchema>;

export const TrustNoteSchema = z.object({
	date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD'),
	severity: z.enum(['info', 'warning']),
	summary: z.string().min(1),
	source_url: z.string().url()
});
export type TrustNote = z.infer<typeof TrustNoteSchema>;

export const ReviewLinkSchema = z.object({
	title: z.string().min(1),
	source: z.string().min(1),
	date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD'),
	url: z.string().url()
});
export type ReviewLink = z.infer<typeof ReviewLinkSchema>;

export const FeaturesMapSchema = z.object({
	plain_text_syntax: FeatureEntrySchema,
	code_blocks_syntax_highlighting: FeatureEntrySchema,
	bidirectional_links: FeatureEntrySchema,
	graph_view: FeatureEntrySchema,
	kanban_board: FeatureEntrySchema,
	gantt_chart: FeatureEntrySchema,
	mindmap: FeatureEntrySchema,
	whiteboard_canvas: FeatureEntrySchema,
	calendar_view: FeatureEntrySchema,
	local_storage: FeatureEntrySchema,
	cloud_storage: FeatureEntrySchema,
	cross_device_sync: FeatureEntrySchema,
	collaboration: FeatureEntrySchema,
	slack_integration: FeatureEntrySchema,
	ai_content_generation: FeatureEntrySchema,
	ai_semantic_qa: FeatureEntrySchema,
	plugin_marketplace: FeatureEntrySchema,
	mcp_or_api_extensibility: FeatureEntrySchema
});
export type FeaturesMap = z.infer<typeof FeaturesMapSchema>;
export type FeatureKey = keyof FeaturesMap;

export const PKMToolSchema = z.object({
	slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
	name: z.string().min(1),
	tagline: z.string().min(1).max(180),
	website_url: z.string().url(),
	repo_url: z.string().url().optional(),
	changelog_rss: z.string().url().optional(),
	pricing_url: z.string().url().optional(),

	// Classification
	primary_category: PrimaryCategorySchema,
	mental_models: z.array(MentalModelSchema).min(1),
	upkeep_model: UpkeepModelSchema,
	learning_curve: RatingScaleSchema,
	tinkering_ceiling: RatingScaleSchema,

	// Access, Cost & Privacy
	pricing_model: PricingModelSchema,
	license_type: LicenseTypeSchema,
	license_name: z.string().min(1).optional(),
	platforms: z.array(PlatformSchema).min(1),
	offline_first: z.boolean(),
	mobile_quick_capture: RatingScaleSchema,
	encryption: EncryptionSchema,
	plain_text_export: SupportLevelSchema,

	// Granular Features
	features: FeaturesMapSchema,

	// Migration Matrix
	migration: z.object({
		import_formats: z.array(z.string().min(1)),
		export_formats: z.array(z.string().min(1)),
		lock_in_risk: LockInRiskSchema
	}),

	// Automated & Audited Health Signals
	health: z.object({
		maintenance_status: MaintenanceStatusSchema,
		last_verified_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD'),
		last_release_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD').optional(),
		commits_90d: z.number().int().nonnegative().optional(),
		commits_6m: z.number().int().nonnegative().optional(),
		releases_6m: z.number().int().nonnegative().optional(),
		open_closed_issue_ratio: z.number().nonnegative().optional(),
		trust_notes: z.array(TrustNoteSchema)
	}),

	// Curated recent reviews (newest first)
	reviews: z.array(ReviewLinkSchema).optional()
});

export type PKMTool = z.infer<typeof PKMToolSchema>;

export const FEATURE_KEYS = Object.keys(FeaturesMapSchema.shape) as FeatureKey[];

export const SUPPORT_LEVEL_META: Record<
	SupportLevel,
	{
		label: string;
		shortLabel: string;
		tone: 'positive' | 'paid' | 'plugin' | 'selfhost' | 'warning' | 'planned' | 'muted';
	}
> = {
	native_free: { label: 'Yes', shortLabel: 'Yes', tone: 'positive' },
	native_paid: { label: 'Paid', shortLabel: 'Paid', tone: 'paid' },
	plugin: { label: 'Plugin / Add-on', shortLabel: 'Plugin', tone: 'plugin' },
	self_hosted_only: { label: 'Self-Hosted Only', shortLabel: 'Self-Host', tone: 'selfhost' },
	limited_buggy: { label: 'Limited / Buggy', shortLabel: 'Limited', tone: 'warning' },
	planned: { label: 'Planned', shortLabel: 'Planned', tone: 'planned' },
	none: { label: 'No', shortLabel: 'No', tone: 'muted' }
};

export const FEATURE_LABELS: Record<
	FeatureKey,
	{
		label: string;
		description: string;
		group: 'Authoring' | 'Views' | 'Storage & Sync' | 'Collaboration & AI';
	}
> = {
	plain_text_syntax: {
		label: 'Markdown / Plain-text syntax',
		description: 'Write using portable Markdown formatting instead of a proprietary rich-text editor',
		group: 'Authoring'
	},
	code_blocks_syntax_highlighting: {
		label: 'Code blocks & syntax highlighting',
		description: 'Format technical snippets with language-aware syntax highlighting',
		group: 'Authoring'
	},
	bidirectional_links: {
		label: 'Bidirectional links (backlinks)',
		description: 'Link notes together and automatically see every note that references the current one',
		group: 'Authoring'
	},
	graph_view: {
		label: 'Graph view',
		description: 'Visual node-and-edge map showing how your notes connect to one another',
		group: 'Views'
	},
	kanban_board: {
		label: 'Kanban board',
		description: 'Column-based boards (e.g. To Do / Doing / Done) for tracking tasks and projects',
		group: 'Views'
	},
	gantt_chart: {
		label: 'Gantt / timeline chart',
		description: 'Horizontal schedule bars showing dates, durations, and project timelines',
		group: 'Views'
	},
	mindmap: {
		label: 'Mindmap view',
		description: 'Branching tree diagrams for brainstorming and outlining ideas visually',
		group: 'Views'
	},
	whiteboard_canvas: {
		label: 'Whiteboard / spatial canvas',
		description: 'Freeform 2D board to arrange notes, cards, arrows, and sketches spatially',
		group: 'Views'
	},
	calendar_view: {
		label: 'Calendar view',
		description: 'Browse daily notes, deadlines, or dated items on a calendar grid',
		group: 'Views'
	},
	local_storage: {
		label: 'Local storage',
		description: "Keep a full copy of your notes directly on your device's disk",
		group: 'Storage & Sync'
	},
	cloud_storage: {
		label: 'Hosted cloud storage',
		description: "Vendor stores and backs up your notes on their servers (not self-hosted)",
		group: 'Storage & Sync'
	},
	cross_device_sync: {
		label: 'Cross-device sync',
		description: 'Keeps edits synced across desktop and mobile (via vendor cloud, P2P, or your own server)',
		group: 'Storage & Sync'
	},
	collaboration: {
		label: 'Collaboration & sharing',
		description: 'Share notes or workspaces with others (real-time co-editing or async sharing)',
		group: 'Collaboration & AI'
	},
	slack_integration: {
		label: 'Slack integration',
		description: 'Search, preview, or capture notes directly from Slack channels',
		group: 'Collaboration & AI'
	},
	ai_content_generation: {
		label: 'AI writing / generation',
		description: 'Draft, summarize, or rewrite notes using built-in or plugin AI',
		group: 'Collaboration & AI'
	},
	ai_semantic_qa: {
		label: 'AI semantic Q&A',
		description: 'Ask natural-language questions and get answers synthesized from your notes',
		group: 'Collaboration & AI'
	},
	plugin_marketplace: {
		label: 'Plugin marketplace',
		description: 'Install community-built plugins, themes, or extensions directly inside the app',
		group: 'Collaboration & AI'
	},
	mcp_or_api_extensibility: {
		label: 'API / MCP extensibility',
		description: 'Official API or MCP server to automate workflows and connect external tools',
		group: 'Collaboration & AI'
	}
};

export const PLATFORM_LABELS: Record<Platform, string> = {
	windows: 'Windows',
	macos: 'macOS',
	desktop_oss: 'Linux',
	web: 'Web',
	ios: 'iOS',
	android: 'Android'
};

export const CATEGORY_LABELS: Record<PrimaryCategory, string> = {
	pkm_networked: 'Networked PKM',
	team_wiki: 'Team Wiki',
	task_manager: 'Task Manager',
	minimal_editor: 'Minimal Editor',
	all_in_one: 'All-in-One Workspace'
};

export const MENTAL_MODEL_LABELS: Record<MentalModel, string> = {
	files_and_folders: 'Files & Folders',
	outliner_blocks: 'Outliner / Blocks',
	pages_and_databases: 'Pages & Databases',
	object_based: 'Object-Based',
	spatial_canvas: 'Spatial Canvas',
	ai_sorted: 'AI-Sorted'
};

export const PRICING_LABELS: Record<PricingModel, string> = {
	free_oss: 'Free & Open Source',
	freemium_generous: 'Generous Free Tier',
	freemium_capped: 'Capped Freemium',
	one_time_purchase: 'One-Time Purchase',
	subscription_only: 'Subscription Only'
};

export const LICENSE_LABELS: Record<LicenseType, string> = {
	open_source_osi: 'Open Source (OSI)',
	source_available: 'Source-Available',
	proprietary: 'Proprietary'
};

export const ENCRYPTION_LABELS: Record<Encryption, string> = {
	e2ee_default: 'E2EE by default',
	e2ee_optional: 'Optional E2EE',
	transit_and_rest_only: 'In transit & at rest',
	none: 'None (local / unencrypted)'
};

export const MAINTENANCE_LABELS: Record<MaintenanceStatus, string> = {
	active: 'Active',
	slowing: 'Slowing',
	maintenance_mode: 'Maintenance Mode',
	abandoned: 'Abandoned'
};
