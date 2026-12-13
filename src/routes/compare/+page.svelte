<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import ToolSpecMatrix from '$lib/components/ToolSpecMatrix.svelte';
	import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
	import type { PKMTool } from '$lib/schema/tool';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	let selectedSlugs = $state<string[]>([]);
	let differencesOnly = $state(false);
	let addSlug = $state('');

	onMount(() => {
		const raw = page.url.searchParams.get('tools');
		if (raw) {
			const valid = raw
				.split(',')
				.map((s) => s.trim())
				.filter((s) => Boolean(getToolBySlug(s)))
				.slice(0, MAX_COMPARE_TOOLS);
			selectedSlugs = [...new Set(valid)];
			compareStore.set(selectedSlugs);
		} else if (compareStore.slugs.length > 0) {
			selectedSlugs = [...compareStore.slugs];
			syncUrl(selectedSlugs);
		}
	});

	function syncUrl(slugs: string[]) {
		if (!browser) return;
		const qs = slugs.length > 0 ? `?tools=${slugs.join(',')}` : '';
		goto(`/compare${qs}`, { replaceState: true, keepFocus: true, noScroll: true });
	}

	function setSelection(slugs: string[]) {
		const clean = [...new Set(slugs)].slice(0, MAX_COMPARE_TOOLS);
		selectedSlugs = clean;
		compareStore.set(clean);
		syncUrl(clean);
	}

	function addTool() {
		if (!addSlug || selectedSlugs.includes(addSlug) || selectedSlugs.length >= MAX_COMPARE_TOOLS) {
			return;
		}
		setSelection([...selectedSlugs, addSlug]);
		addSlug = '';
	}

	function removeTool(slug: string) {
		setSelection(selectedSlugs.filter((s) => s !== slug));
	}

	const tools = $derived(
		selectedSlugs.map((s) => getToolBySlug(s)).filter((t): t is PKMTool => Boolean(t))
	);

	const availableToAdd = $derived(ALL_TOOLS.filter((t) => !selectedSlugs.includes(t.slug)));

	const presets = [
		{ label: 'Obsidian vs Logseq vs Anytype', slugs: ['obsidian', 'logseq', 'anytype'] },
		{ label: 'Notion vs AFFiNE vs AppFlowy', slugs: ['notion', 'affine', 'appflowy'] },
		{ label: 'Bear 2 vs Craft vs Typora', slugs: ['bear', 'craft', 'typora'] },
		{ label: 'Joplin vs TriliumNext vs SiYuan', slugs: ['joplin', 'trilium', 'siyuan'] }
	];
</script>

<svelte:head>
	<title>Compare PKM Tools — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Side-by-Side Comparison</h1>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Compare 2–{MAX_COMPARE_TOOLS} tools across privacy, pricing, activity, and granular feature nuance.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			{#if tools.length >= 2}
				<label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium">
					<input type="checkbox" bind:checked={differencesOnly} />
					Show differences only
				</label>
			{/if}

			{#if selectedSlugs.length < MAX_COMPARE_TOOLS}
				<div class="flex items-center gap-1.5">
					<select
						bind:value={addSlug}
						aria-label="Add a tool to compare"
						class="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
					>
						<option value="">+ Add tool…</option>
						{#each availableToAdd as t}
							<option value={t.slug}>{t.name}</option>
						{/each}
					</select>
					<button
						type="button"
						onclick={addTool}
						disabled={!addSlug}
						class="rounded-lg bg-[var(--fg)] px-3 py-2 text-xs font-medium text-[var(--bg)] disabled:opacity-40"
					>
						Add
					</button>
				</div>
			{/if}
		</div>
	</div>

	{#if tools.length === 0}
		<section class="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
			<h2 class="text-base font-semibold">Pick 2–4 tools to compare</h2>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Choose tools from the dropdown above, from the <a href="/tools" class="text-[var(--accent)] hover:underline">Directory</a>,
				or start with a popular comparison:
			</p>
			<div class="mt-5 flex flex-wrap justify-center gap-2.5">
				{#each presets as preset}
					<button
						type="button"
						onclick={() => setSelection(preset.slugs)}
						class="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-hover)]"
					>
						{preset.label}
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<ToolSpecMatrix {tools} {differencesOnly} showToolHeaders={true} onRemove={removeTool} />
	{/if}
</div>
