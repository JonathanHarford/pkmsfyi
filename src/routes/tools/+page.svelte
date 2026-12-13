<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ToolDataTable from '$lib/components/ToolDataTable.svelte';
	import { ALL_TOOLS } from '$lib/data/tools';
	import {
		ALL_PLATFORMS,
		CORE_CRITERIA_META,
		CORE_CRITERION_KEYS,
		createDefaultQuizState,
		evaluateTools,
		type QuizState
	} from '$lib/engine/scoring';
	import { decodeQuizState, encodeQuizState } from '$lib/engine/url-state';
	import {
		FEATURE_LABELS,
		PLATFORM_LABELS,
		type FeatureKey
	} from '$lib/schema/tool';
	import { wizardStore } from '$lib/stores/wizard.svelte';

	const hasQuery = $derived(browser && page.url.search.length > 1);

	const quizState = $derived<QuizState>(
		hasQuery ? decodeQuizState(page.url.searchParams) : createDefaultQuizState()
	);

	$effect(() => {
		if (browser && page.url.search.length > 1) {
			wizardStore.setQuery(page.url.search);
		}
	});

	const evaluation = $derived(evaluateTools(ALL_TOOLS, quizState));

	const rows = $derived(
		hasQuery
			? evaluation.matches.map((scored) => ({ tool: scored.tool, scored }))
			: ALL_TOOLS.map((tool) => ({ tool }))
	);

	const highlightFeatures = $derived<FeatureKey[]>(
		hasQuery
			? Object.entries(quizState.features)
					.filter(([, level]) => level === 'mh' || level === 'nth')
					.sort(([, a], [, b]) => (a === 'mh' ? -1 : b === 'mh' ? 1 : 0))
					.map(([k]) => k as FeatureKey)
			: []
	);

	const activeSummary = $derived.by(() => {
		if (!hasQuery) return { must: [] as string[], nice: [] as string[] };
		const must: string[] = [];
		const nice: string[] = [];
		for (const p of ALL_PLATFORMS) {
			const lvl = quizState.platforms[p];
			if (lvl === 'mh') must.push(PLATFORM_LABELS[p]);
			else if (lvl === 'nth') nice.push(PLATFORM_LABELS[p]);
		}
		for (const k of CORE_CRITERION_KEYS) {
			const lvl = quizState.core[k];
			if (lvl === 'mh') must.push(CORE_CRITERIA_META[k].label);
			else if (lvl === 'nth') nice.push(CORE_CRITERIA_META[k].label);
		}
		for (const [k, lvl] of Object.entries(quizState.features)) {
			if (lvl === 'mh') must.push(FEATURE_LABELS[k as FeatureKey].label);
			else if (lvl === 'nth') nice.push(FEATURE_LABELS[k as FeatureKey].label);
		}
		return { must, nice };
	});

	function applyRelaxation(relax: (s: QuizState) => QuizState) {
		const nextState = relax(quizState);
		const qs = encodeQuizState(nextState).toString();
		wizardStore.setQuery(qs);
		goto(qs ? `/tools?${qs}` : '/tools', { replaceState: true });
	}

	function clearCriteria() {
		wizardStore.setQuery('');
		goto('/tools', { replaceState: true });
	}
</script>

<svelte:head>
	<title>
		{hasQuery ? `Results (${evaluation.matches.length})` : `All Tools (${ALL_TOOLS.length})`} — pkms.fyi
	</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
				{#if hasQuery}
					Results ({evaluation.matches.length})
				{:else}
					All Tools ({ALL_TOOLS.length})
				{/if}
			</h1>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Select up to four tools to compare side by side.
			</p>
		</div>

		{#if hasQuery}
			<button
				type="button"
				onclick={clearCriteria}
				class="cursor-pointer text-xs font-medium text-[var(--fg-muted)] underline-offset-2 hover:underline"
			>
				Show All Tools
			</button>
		{/if}
	</div>

	{#if activeSummary.must.length > 0 || activeSummary.nice.length > 0}
		<div class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-[var(--fg-muted)]">
			{#if activeSummary.must.length > 0}
				<div>
					<span class="font-semibold text-[var(--fg)]">Must have:</span>
					{activeSummary.must.join(', ')}
				</div>
			{/if}
			{#if activeSummary.nice.length > 0}
				<div>
					<span class="font-semibold text-[var(--fg)]">Nice to have:</span>
					{activeSummary.nice.join(', ')}
				</div>
			{/if}
		</div>
	{/if}

	{#if hasQuery && evaluation.matches.length === 0}
		<section class="border-l-2 border-[var(--warn-fg)] py-2 pl-4">
			<h2 class="text-base font-semibold text-[var(--warn-fg)]">
				No tools satisfy every Must Have simultaneously
			</h2>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Downgrade one Must Have to Nice to Have to immediately unlock candidates:
			</p>
			<div class="mt-3 flex flex-wrap gap-3 text-sm">
				{#each evaluation.relaxationSuggestions as suggestion}
					<button
						type="button"
						onclick={() => applyRelaxation(suggestion.relax)}
						class="cursor-pointer font-medium text-[var(--accent)] underline underline-offset-2"
					>
						Downgrade "{suggestion.label}" (+{suggestion.unlockedCount})
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<ToolDataTable {rows} showMatch={hasQuery} allowCompare={true} {highlightFeatures} />
	{/if}
</div>
