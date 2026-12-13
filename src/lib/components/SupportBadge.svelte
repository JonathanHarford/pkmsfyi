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

	const toneClasses: Record<typeof meta.tone, string> = {
		positive: 'text-[var(--pos-fg)] font-medium',
		paid: 'text-[var(--paid-fg)] font-medium',
		plugin: 'text-[var(--plugin-fg)] font-medium',
		selfhost: 'text-[var(--selfhost-fg)] font-medium',
		warning: 'text-[var(--warn-fg)] font-medium',
		muted: 'text-[var(--fg-subtle)]'
	};
</script>

<div class="inline-flex flex-col gap-0.5">
	<span class={`text-xs leading-tight ${toneClasses[meta.tone]}`}>
		{compact ? meta.shortLabel : meta.label}
	</span>
	{#if !compact && note}
		<span class="text-xs leading-snug text-[var(--fg-muted)]">
			{note}
			{#if sourceUrl}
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
