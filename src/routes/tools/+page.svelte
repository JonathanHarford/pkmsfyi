<script lang="ts">
	import ToolDataTable from '$lib/components/ToolDataTable.svelte';
	import { ALL_TOOLS } from '$lib/data/tools';

	const rows = ALL_TOOLS.map((tool) => ({ tool }));
</script>

<svelte:head>
	<title>All Tools — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">All Tools</h1>
		<p class="mt-1 text-sm text-[var(--fg-muted)]">
			Select up to four tools to compare side by side.
		</p>
	</div>

	<ToolDataTable {rows} showMatch={false} />
</div>
