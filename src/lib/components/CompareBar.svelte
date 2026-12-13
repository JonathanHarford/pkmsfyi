<script lang="ts">
	import { page } from '$app/state';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import { getToolBySlug } from '$lib/data/tools';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	const visible = $derived(compareStore.slugs.length > 0 && page.url.pathname !== '/compare');
	const compareHref = $derived(`/compare?tools=${compareStore.slugs.join(',')}`);
</script>

{#if visible}
	<aside
		aria-label="Compare tray"
		class="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-4xl px-4"
	>
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-lg"
		>
			<div class="flex flex-wrap items-center gap-2">
				<span class="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
					Compare ({compareStore.slugs.length}/{MAX_COMPARE_TOOLS})
				</span>
				{#each compareStore.slugs as slug}
					{@const tool = getToolBySlug(slug)}
					{#if tool}
						<span
							class="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium"
						>
							<ToolIcon slug={tool.slug} name={tool.name} size="sm" />
							{tool.name}
							<button
								type="button"
								onclick={() => compareStore.remove(slug)}
								class="text-[var(--fg-muted)] hover:text-[var(--fg)]"
								aria-label={`Remove ${tool.name} from comparison`}
							>
								×
							</button>
						</span>
					{/if}
				{/each}
			</div>
			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={() => compareStore.clear()}
					class="rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
				>
					Clear
				</button>
				<a
					href={compareHref}
					class="rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
				>
					Compare {compareStore.slugs.length} {compareStore.slugs.length === 1 ? 'tool' : 'tools'} →
				</a>
			</div>
		</div>
	</aside>
{/if}
