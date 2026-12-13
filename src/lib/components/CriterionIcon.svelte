<script lang="ts">
	import type { CoreCriterionKey } from '$lib/engine/scoring';
	import type { FeatureKey, Platform } from '$lib/schema/tool';

	export type CriterionIconName = Platform | CoreCriterionKey | FeatureKey;

	interface Props {
		name: CriterionIconName;
		class?: string;
	}

	let { name, class: className = 'h-4 w-4 shrink-0 text-[var(--fg-muted)]' }: Props = $props();
</script>

<svg
	class={className}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.75"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'macos'}
		<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
	{:else if name === 'windows'}
		<rect x="3" y="3" width="8" height="8" rx="1" />
		<rect x="13" y="3" width="8" height="8" rx="1" />
		<rect x="3" y="13" width="8" height="8" rx="1" />
		<rect x="13" y="13" width="8" height="8" rx="1" />
	{:else if name === 'desktop_oss'}
		<polyline points="4 17 10 11 4 5" />
		<line x1="12" x2="20" y1="19" y2="19" />
	{:else if name === 'web'}
		<circle cx="12" cy="12" r="9" />
		<path d="M3.6 9h16.8M3.6 15h16.8" />
		<path d="M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
	{:else if name === 'ios'}
		<rect x="6" y="2" width="12" height="20" rx="2.5" />
		<path d="M12 18h.01" />
	{:else if name === 'android'}
		<rect x="5" y="3" width="14" height="18" rx="2" />
		<path d="M9 17h6" />
	{:else if name === 'active_development'}
		<path d="M22 12h-4l-3 9L9 3l-3 9H2" />
	{:else if name === 'works_offline'}
		<path d="M12 20h.01" />
		<path d="M8.5 16.429a5 5 0 0 1 7 0" />
		<path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
		<path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
		<path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
		<path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
		<path d="m2 2 20 20" />
	{:else if name === 'self_hostable'}
		<rect x="2" y="3" width="20" height="7" rx="2" />
		<rect x="2" y="14" width="20" height="7" rx="2" />
		<path d="M6 6.5h.01M6 17.5h.01" />
	{:else if name === 'open_source'}
		<circle cx="18" cy="18" r="3" />
		<circle cx="6" cy="6" r="3" />
		<path d="M6 21V9a9 9 0 0 0 9 9" />
	{:else if name === 'subscription_free'}
		<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
		<path d="M7 7h.01" />
	{:else if name === 'e2ee'}
		<rect x="4" y="11" width="16" height="10" rx="2" />
		<path d="M8 11V7a4 4 0 0 1 8 0v4" />
	{:else if name === 'plain_text_export'}
		<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
		<polyline points="14 2 14 8 20 8" />
		<path d="M12 18v-6" />
		<path d="m9 15 3 3 3-3" />
	{:else if name === 'plain_text_syntax'}
		<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
		<polyline points="14 2 14 8 20 8" />
		<line x1="8" y1="13" x2="16" y2="13" />
		<line x1="8" y1="17" x2="13" y2="17" />
	{:else if name === 'code_blocks_syntax_highlighting'}
		<polyline points="16 18 22 12 16 6" />
		<polyline points="8 6 2 12 8 18" />
	{:else if name === 'bidirectional_links'}
		<path d="M9 17H7A5 5 0 0 1 7 7h2" />
		<path d="M15 7h2a5 5 0 1 1 0 10h-2" />
		<line x1="8" y1="12" x2="16" y2="12" />
	{:else if name === 'graph_view'}
		<circle cx="18" cy="5" r="2.5" />
		<circle cx="6" cy="12" r="2.5" />
		<circle cx="18" cy="19" r="2.5" />
		<line x1="8.2" y1="13.2" x2="15.8" y2="17.8" />
		<line x1="15.8" y1="6.2" x2="8.2" y2="10.8" />
	{:else if name === 'kanban_board'}
		<rect x="3" y="3" width="18" height="18" rx="2" />
		<path d="M8 7v7M12 7v4M16 7v10" />
	{:else if name === 'gantt_chart'}
		<path d="M3 3v18h18" />
		<path d="M7 8h6M10 13h8M12 18h5" />
	{:else if name === 'mindmap'}
		<circle cx="5" cy="12" r="2.5" />
		<circle cx="19" cy="6" r="2.5" />
		<circle cx="19" cy="18" r="2.5" />
		<path d="M7.5 11 16.5 7M7.5 13l9 4" />
	{:else if name === 'whiteboard_canvas'}
		<rect x="3" y="3" width="7" height="7" rx="1.5" />
		<circle cx="17.5" cy="17.5" r="3.5" />
		<path d="M14 6h5v5" />
		<path d="M10 14 19 6" />
	{:else if name === 'calendar_view'}
		<rect x="3" y="4" width="18" height="18" rx="2" />
		<line x1="16" y1="2" x2="16" y2="6" />
		<line x1="8" y1="2" x2="8" y2="6" />
		<line x1="3" y1="10" x2="21" y2="10" />
	{:else if name === 'local_storage'}
		<line x1="22" y1="12" x2="2" y2="12" />
		<path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
		<line x1="6" y1="16" x2="6.01" y2="16" />
		<line x1="10" y1="16" x2="10.01" y2="16" />
	{:else if name === 'cloud_storage'}
		<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
	{:else if name === 'cross_device_sync'}
		<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
		<path d="M3 3v5h5" />
		<path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
		<path d="M16 16h5v5" />
	{:else if name === 'collaboration'}
		<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
		<circle cx="9" cy="7" r="4" />
		<path d="M22 21v-2a4 4 0 0 0-3-3.87" />
		<path d="M16 3.13a4 4 0 0 1 0 7.75" />
	{:else if name === 'slack_integration'}
		<line x1="4" y1="9" x2="20" y2="9" />
		<line x1="4" y1="15" x2="20" y2="15" />
		<line x1="10" y1="3" x2="8" y2="21" />
		<line x1="16" y1="3" x2="14" y2="21" />
	{:else if name === 'ai_content_generation'}
		<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
	{:else if name === 'ai_semantic_qa'}
		<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
		<path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
		<path d="M12 17h.01" />
	{:else if name === 'plugin_marketplace'}
		<path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z" />
	{:else if name === 'mcp_or_api_extensibility'}
		<path d="M12 22v-5" />
		<path d="M9 8V2" />
		<path d="M15 8V2" />
		<path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
	{/if}
</svg>
