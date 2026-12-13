<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import CompareBar from '$lib/components/CompareBar.svelte';
	import { compareStore } from '$lib/stores/compare.svelte';
	import { ALL_TOOLS, GITHUB_REPO_URL, buildSuggestToolUrl } from '$lib/data/tools';

	let { children } = $props();

	const navItems = [
		{ href: '/', label: 'Finder Quiz' },
		{ href: '/tools', label: 'Directory' },
		{ href: '/compare', label: 'Compare' },
		{ href: '/migrate', label: 'Migrate' }
	];
</script>

<svelte:head>
	<title>pkms.fyi — Independent, Evidence-Backed PKM Comparison</title>
	<meta
		name="description"
		content="Find personal knowledge management software suited to your actual workflows, technical constraints, and privacy requirements — without affiliate bias."
	/>
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur">
		<div class="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
			<a href="/" class="flex items-center gap-2 font-mono text-sm font-bold tracking-tight">
				<span class="rounded bg-[var(--fg)] px-1.5 py-0.5 text-xs text-[var(--bg)]">pk</span>
				<span>pkms.fyi</span>
			</a>

			<nav aria-label="Primary" class="flex items-center gap-1 sm:gap-2">
				{#each navItems as item}
					{@const active =
						item.href === '/'
							? page.url.pathname === '/' || page.url.pathname === '/results'
							: page.url.pathname.startsWith(item.href)}
					<a
						href={item.href === '/compare' && compareStore.slugs.length > 0
							? `/compare?tools=${compareStore.slugs.join(',')}`
							: item.href}
						class={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
							active
								? 'bg-[var(--bg-subtle)] text-[var(--fg)]'
								: 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]'
						}`}
					>
						{item.label}
						{#if item.href === '/compare' && compareStore.slugs.length > 0}
							<span class="ml-1 rounded-full bg-[var(--accent)] px-1.5 py-0.2 font-mono text-[11px] text-[var(--accent-fg)]">
								{compareStore.slugs.length}
							</span>
						{/if}
					</a>
				{/each}
			</nav>
		</div>
	</header>

	<main class="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
		{@render children()}
	</main>

	<footer class="mt-16 border-t border-[var(--border)] bg-[var(--bg-subtle)]/50">
		<div class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-[var(--fg-muted)] sm:flex-row sm:items-center sm:px-6">
			<p>
				<span class="font-mono font-semibold text-[var(--fg)]">pkms.fyi</span> — Independent,
				evidence-backed PKM guide. Zero affiliate links, zero tracking scripts, zero cookies.
			</p>
			<div class="flex items-center gap-4">
				<a href="/tools" class="hover:text-[var(--fg)] hover:underline">All {ALL_TOOLS.length} Tools</a>
				<a
					href={buildSuggestToolUrl()}
					target="_blank"
					rel="noopener noreferrer"
					class="hover:text-[var(--fg)] hover:underline"
				>
					Suggest a Tool
				</a>
				<a
					href={GITHUB_REPO_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="hover:text-[var(--fg)] hover:underline"
				>
					Open Data (GitHub)
				</a>
			</div>
		</div>
	</footer>

	<CompareBar />
</div>
