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
	<title>Personal Knowledge Management Systems For Your Information</title>
	<meta
		name="description"
		content="Find personal knowledge management software suited to your tastes."
	/>
	<link rel="canonical" href={`https://pkms.fyi${page.url.pathname}`} />
	<meta property="og:site_name" content="pkms.fyi" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Personal Knowledge Management Systems For Your Information" />
	<meta
		property="og:description"
		content="Find personal knowledge management software suited to your tastes."
	/>
	<meta property="og:url" content={`https://pkms.fyi${page.url.pathname}`} />
	<meta name="twitter:card" content="summary" />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]">
		<div class="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
			<a href="/" class="font-mono text-base font-bold tracking-tight">
				pkms.fyi
			</a>

			<nav aria-label="Primary" class="flex items-center gap-5">
				{#each navItems as item}
					{@const active =
						item.matchPath === '/'
							? page.url.pathname === '/' || page.url.pathname === '/results'
							: page.url.pathname.startsWith(item.matchPath)}
					<a
						href={item.href}
						class={`text-sm underline-offset-4 hover:underline ${
							active ? 'font-semibold text-[var(--fg)] underline' : 'text-[var(--fg-muted)]'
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

	<footer class="mt-16 border-t border-[var(--border)]">
		<div class="mx-auto flex max-w-7xl flex-col items-center gap-2.5 px-4 py-6 text-center text-xs text-[var(--fg-muted)] sm:px-6">
			<div class="flex items-center justify-center gap-6">
				<a
					href={buildSuggestToolUrl()}
					target="_blank"
					rel="noopener noreferrer"
					class="underline-offset-2 hover:underline"
				>
					Suggest a Tool
				</a>
				<a href="/open-data" class="underline-offset-2 hover:underline">
					Open Data
				</a>
				<a href="/about" class="underline-offset-2 hover:underline">
					About
				</a>
			</div>
			<p class="text-[var(--fg-subtle)]">
				pkms.fyi has never accepted affiliate commissions, sponsorships, or paid placements.
			</p>
		</div>
	</footer>

	<CompareBar />
</div>
