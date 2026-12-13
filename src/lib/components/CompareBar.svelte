<script lang="ts">
	import { page } from '$app/state';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import { getToolBySlug } from '$lib/data/tools';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	const visible = $derived(compareStore.slugs.length > 0 && page.url.pathname === '/tools');
	const compareHref = $derived(`/compare?tools=${compareStore.slugs.join(',')}`);
</script>

{#if visible}
	<aside
		aria-label="Compare tray"
		class="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-4xl px-4"
	>
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-md"
		>
			<div class="flex flex-wrap items-center gap-3">
				<span class="text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
					Compare ({compareStore.slugs.length}/{MAX_COMPARE_TOOLS})
				</span>
				{#each compareStore.slugs as slug}
					{@const tool = getToolBySlug(slug)}
					{#if tool}
						<span class="inline-flex items-center gap-1.5 text-xs font-medium">
							<ToolIcon slug={tool.slug} name={tool.name} size="sm" />
							{tool.name}
							<button
								type="button"
								onclick={() => compareStore.remove(slug)}
								class="cursor-pointer text-[var(--fg-muted)]"
								aria-label={`Remove ${tool.name} from comparison`}
							>
								×
							</button>
						</span>
					{/if}
				{/each}
			</div>
			<div class="flex items-center gap-3">
				<button
					type="button"
					onclick={() => compareStore.clear()}
					class="cursor-pointer text-xs font-medium text-[var(--fg-muted)] underline-offset-2 hover:underline"
				>
					Clear
				</button>
				<a
					href={compareHref}
					class="rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)]"
				>
					Compare {compareStore.slugs.length} {compareStore.slugs.length === 1 ? 'tool' : 'tools'} →
				</a>
			</div>
		</div>
	</aside>
{/if}
