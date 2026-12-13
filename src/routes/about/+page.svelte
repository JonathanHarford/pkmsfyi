<script lang="ts">
	import { ALL_TOOLS, buildSuggestToolUrl } from '$lib/data/tools';
</script>

<svelte:head>
	<title>About Us — pkms.fyi</title>
</svelte:head>

<article class="mx-auto max-w-2xl space-y-8">
	<header class="space-y-2 border-b border-[var(--border)] pb-6">
		<h1 class="text-3xl font-semibold tracking-tight">About pkms.fyi</h1>
		<p class="text-base leading-relaxed text-[var(--fg-muted)]">
			An independent, evidence-backed guide to personal knowledge management (PKM) software—built to
			help you choose tools by real requirements instead of affiliate rankings.
		</p>
	</header>

	<section class="space-y-3 text-sm leading-relaxed text-[var(--fg-muted)]">
		<h2 class="text-base font-semibold text-[var(--fg)]">Core Principles</h2>
		<ul class="list-disc space-y-2 pl-5">
			<li>
				<strong class="text-[var(--fg)]">Nuance over checkboxes:</strong> Features are tracked by how
				they are actually delivered (Yes, Paid, Plugin, Self-Host, Limited/Buggy, or No), not
				misleading yes/no flags.
			</li>
			<li>
				<strong class="text-[var(--fg)]">Evidence-backed:</strong> Every claim, caveat, and warning
				links back to primary documentation, pricing pages, changelogs, or public issue trackers.
			</li>
			<li>
				<strong class="text-[var(--fg)]">Automated freshness:</strong> Weekly GitHub Actions poll
				open-source repositories (6-month commit and release counts), changelog feeds, and pricing
				pages so stale or abandoned tools are surfaced automatically.
			</li>
			<li>
				<strong class="text-[var(--fg)]">Zero lock-in, zero bias:</strong> No affiliate links, no
				sponsored placements, no cookies, and no tracking scripts.
			</li>
		</ul>
	</section>

	<section class="space-y-3 text-sm leading-relaxed text-[var(--fg-muted)]">
		<h2 class="text-base font-semibold text-[var(--fg)]">Open Data</h2>
		<p>
			The entire dataset of {ALL_TOOLS.length} tools is published as a single machine-readable YAML
			file you can download, audit, or reuse freely:
		</p>
		<div class="flex flex-wrap items-center gap-3 pt-1">
			<a
				href="/data/tools.yaml"
				class="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-hover)]"
			>
				Download tools.yaml
			</a>
			<a
				href={buildSuggestToolUrl()}
				target="_blank"
				rel="noopener noreferrer"
				class="text-xs font-medium text-[var(--accent)] hover:underline"
			>
				Suggest a tool or correction ↗
			</a>
		</div>
	</section>
</article>
