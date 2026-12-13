<script lang="ts">
	import '../app.css';
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import CompareBar from '$lib/components/CompareBar.svelte';
	import { compareStore } from '$lib/stores/compare.svelte';
	import { GITHUB_REPO_URL } from '$lib/data/tools';

	let { children } = $props();

	function toggleColorScheme() {
		if (!browser) return;
		const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
		if (!meta) return;
		const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		const stored = localStorage.getItem('color-scheme');
		const rendered = stored === 'light' || stored === 'dark' ? stored : systemDark ? 'dark' : 'light';
		const target = rendered === 'dark' ? 'light' : 'dark';
		const systemScheme = systemDark ? 'dark' : 'light';

		if (target === systemScheme) {
			try {
				localStorage.removeItem('color-scheme');
			} catch {}
			meta.content = 'light dark';
		} else {
			try {
				localStorage.setItem('color-scheme', target);
			} catch {}
			meta.content = target;
		}
	}

	onMount(() => {
		const onStorage = (e: StorageEvent) => {
			if (e.key !== 'color-scheme') return;
			const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
			if (!meta) return;
			meta.content = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
		};
		window.addEventListener('storage', onStorage);
		return () => window.removeEventListener('storage', onStorage);
	});

	const navItems = [
		{ href: '/', label: 'Finder Quiz' },
		{ href: '/tools', label: 'Directory' },
		{ href: '/compare', label: 'Compare' }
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
	<header class="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur">
		<div class="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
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

				<button
					type="button"
					onclick={toggleColorScheme}
					class="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] text-[var(--fg-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
					title="Toggle color theme"
				>
					<span class="theme-icon-light items-center">
						<span class="sr-only">Switch to dark theme</span>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
						</svg>
					</span>
					<span class="theme-icon-dark items-center">
						<span class="sr-only">Switch to light theme</span>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="12" cy="12" r="4" />
							<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
						</svg>
					</span>
				</button>
			</nav>
		</div>
	</header>

	<main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
		{@render children()}
	</main>

	<footer class="mt-16 border-t border-[var(--border)] bg-[var(--bg-subtle)]/50">
		<div class="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-[var(--fg-muted)] sm:flex-row sm:items-center sm:px-6">
			<p>
				<span class="font-mono font-semibold text-[var(--fg)]">pkms.fyi</span> — Independent,
				evidence-backed PKM guide. Zero affiliate links, zero tracking scripts, zero cookies.
			</p>
			<div class="flex items-center gap-4">
				<a href="/tools" class="hover:text-[var(--fg)] hover:underline">All 28 Tools</a>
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
