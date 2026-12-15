<script lang="ts">
	import { SUPPORT_LEVEL_META, type SupportLevel } from '$lib/schema/tool';

	interface Props {
		status: SupportLevel;
		note?: string;
		sourceUrl?: string;
		compact?: boolean;
	}

	let { status, note, sourceUrl, compact = false }: Props = $props();

	const meta = $derived(SUPPORT_LEVEL_META[status]);
	const label = $derived(compact ? meta.shortLabel : meta.label);
	const isLinkedPlanned = $derived(status === 'planned' && Boolean(sourceUrl));

	const toneClasses: Record<typeof meta.tone, string> = {
		positive: 'text-[var(--pos-fg)] font-medium',
		paid: 'text-[var(--paid-fg)] font-medium',
		plugin: 'text-[var(--plugin-fg)] font-medium',
		selfhost: 'text-[var(--selfhost-fg)] font-medium',
		warning: 'text-[var(--warn-fg)] font-medium',
		planned: 'text-[var(--accent)] font-medium',
		muted: 'text-[var(--fg-subtle)]'
	};
</script>

<div class="inline-flex flex-col gap-0.5">
	{#if isLinkedPlanned}
		<a
			href={sourceUrl}
			target="_blank"
			rel="noopener noreferrer"
			class={`text-xs leading-tight underline underline-offset-2 ${toneClasses[meta.tone]}`}
		>
			{label}
		</a>
	{:else}
		<span class={`text-xs leading-tight ${toneClasses[meta.tone]}`}>
			{label}
		</span>
	{/if}
	{#if !compact && note}
		<span class="text-xs leading-snug text-[var(--fg-muted)]">
			{note}
			{#if sourceUrl && !isLinkedPlanned}
				<a
					href={sourceUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="ml-1 underline decoration-[var(--border-strong)] underline-offset-2"
				>
					source
				</a>
			{/if}
		</span>
	{/if}
</div>
