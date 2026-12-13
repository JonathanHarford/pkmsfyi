<script lang="ts">
	import { ALL_TOOLS, GITHUB_REPO_URL } from '$lib/data/tools';
</script>

<svelte:head>
	<title>Open Data — pkms.fyi</title>
</svelte:head>

<article class="mx-auto max-w-2xl space-y-8">
	<header class="space-y-2 border-b border-[var(--border)] pb-6">
		<h1 class="text-3xl font-semibold tracking-tight">Open Data</h1>
		<p class="text-base leading-relaxed text-[var(--fg-muted)]">
			All {ALL_TOOLS.length} PKM tool profiles on pkms.fyi are maintained in Git and published as
			clean, machine-readable static files you can download, inspect, or reuse freely.
		</p>
	</header>

	<section class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
		<div class="flex flex-wrap items-center justify-between gap-4 py-5">
			<div class="max-w-md space-y-1">
				<h2 class="text-base font-semibold">Full Dataset (YAML)</h2>
				<p class="text-sm text-[var(--fg-muted)]">
					Complete structured data for all {ALL_TOOLS.length} tools, including feature nuance notes,
					primary source URLs, trust notes, import/export formats, and curated reviews.
				</p>
			</div>
			<a
				href="/data/tools.yaml"
				download="pkmsfyi-tools.yaml"
				class="rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
			>
				Download tools.yaml
			</a>
		</div>

		<div class="flex flex-wrap items-center justify-between gap-4 py-5">
			<div class="max-w-md space-y-1">
				<h2 class="text-base font-semibold">Table Data (CSV)</h2>
				<p class="text-sm text-[var(--fg-muted)]">
					Flat spreadsheet-ready table covering activity, pricing, SPDX licenses, offline &
					self-hosting support, platforms, and every feature column.
				</p>
			</div>
			<a
				href="/data/tools.csv"
				download="pkmsfyi-tools.csv"
				class="rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)]"
			>
				Download tools.csv
			</a>
		</div>
	</section>

	<section class="space-y-2 text-sm text-[var(--fg-muted)]">
		<h2 class="text-base font-semibold text-[var(--fg)]">Source Files & Contributions</h2>
		<p>
			Each tool is stored as an individual Zod-validated JSON file in
			<a
				href={`${GITHUB_REPO_URL}/tree/main/data/tools`}
				target="_blank"
				rel="noopener noreferrer"
				class="font-mono text-xs text-[var(--fg)] underline underline-offset-2"
			>
				data/tools/
			</a>
			on GitHub. Pull requests with primary documentation links are always welcome.
		</p>
	</section>
</article>
