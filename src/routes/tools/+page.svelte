<script lang="ts">
	import ToolDataTable from '$lib/components/ToolDataTable.svelte';
	import { ALL_TOOLS, buildSuggestToolUrl } from '$lib/data/tools';
	import { MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	const rows = ALL_TOOLS.map((tool) => ({ tool }));
</script>

<svelte:head>
	<title>PKM Directory — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">PKM Tool Directory</h1>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				All {ALL_TOOLS.length} evidence-backed tools in one sortable, filterable table. Select up to
				{MAX_COMPARE_TOOLS} tools to compare side-by-side, or click any tool for its full breakdown.
			</p>
		</div>
		<a
			href={buildSuggestToolUrl()}
			target="_blank"
			rel="noopener noreferrer"
			class="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-hover)]"
		>
			+ Suggest a tool ↗
		</a>
	</div>

	<ToolDataTable {rows} showMatch={false} />
</div>
