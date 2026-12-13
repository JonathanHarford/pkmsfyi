<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import CompareBar from '$lib/components/CompareBar.svelte';
	import { buildSuggestToolUrl } from '$lib/data/tools';
	import { wizardStore } from '$lib/stores/wizard.svelte';

	let { children } = $props();

	const navItems = $derived([
		{ href: wizardStore.wizardHref, matchPath: '/', label: 'Wizard' },
		{
			href: wizardStore.resultsHref,
			matchPath: '/tools',
			label: wizardStore.hasCriteria ? `Results (${wizardStore.matchCount})` : 'All Tools'
		}
	]);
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
			<a href="/" class="font-mono text-base font-bold tracking-tight">
				pkms.fyi
			</a>

			<nav aria-label="Primary" class="flex items-center gap-1 sm:gap-2">
				{#each navItems as item}
					{@const active =
						item.matchPath === '/'
							? page.url.pathname === '/' || page.url.pathname === '/results'
							: page.url.pathname.startsWith(item.matchPath)}
					<a
						href={item.href}
						class={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
							active
								? 'bg-[var(--bg-subtle)] text-[var(--fg)]'
								: 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]'
						}`}
					>
						{item.label}
					</a>
				{/each}
			</nav>
		</div>
	</header>

	<main class="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
		{@render children()}
	</main>

	<footer class="mt-16 border-t border-[var(--border)] bg-[var(--bg-subtle)]/50">
		<div class="mx-auto flex max-w-7xl items-center justify-center gap-6 px-4 py-6 text-xs text-[var(--fg-muted)] sm:px-6">
			<a
				href={buildSuggestToolUrl()}
				target="_blank"
				rel="noopener noreferrer"
				class="hover:text-[var(--fg)] hover:underline"
			>
				Suggest a Tool
			</a>
			<a href="/data/tools.yaml" class="hover:text-[var(--fg)] hover:underline">
				Open Data
			</a>
			<a href="/about" class="hover:text-[var(--fg)] hover:underline">
				About Us
			</a>
		</div>
	</footer>

	<CompareBar />
</div>
