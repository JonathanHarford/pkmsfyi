<script lang="ts">
	import { SUPPORT_LEVEL_META, type FeatureEntry, type SupportLevel } from '$lib/schema/tool';

	interface Props {
		status: SupportLevel;
		note?: string;
		sourceUrl?: string;
		compact?: boolean;
	}

	let { status, note, sourceUrl, compact = false }: Props = $props();

	const meta = $derived(SUPPORT_LEVEL_META[status]);

	const toneClasses: Record<typeof meta.tone, string> = {
		positive: 'bg-[var(--pos-bg)] text-[var(--pos-fg)] border-[var(--pos-border)]',
		paid: 'bg-[var(--paid-bg)] text-[var(--paid-fg)] border-[var(--paid-border)]',
		plugin: 'bg-[var(--plugin-bg)] text-[var(--plugin-fg)] border-[var(--plugin-border)]',
		selfhost: 'bg-[var(--selfhost-bg)] text-[var(--selfhost-fg)] border-[var(--selfhost-border)]',
		warning: 'bg-[var(--warn-bg)] text-[var(--warn-fg)] border-[var(--warn-border)]',
		muted: 'bg-[var(--bg-subtle)] text-[var(--fg-subtle)] border-[var(--border)]'
	};
</script>

<div class="inline-flex flex-col gap-1">
	<span
		class={`inline-flex w-fit items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight ${toneClasses[meta.tone]}`}
	>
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
					class="ml-1 underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--fg)]"
				>
					source
				</a>
			{/if}
		</span>
	{/if}
</div>
