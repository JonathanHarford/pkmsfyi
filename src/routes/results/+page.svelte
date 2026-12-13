<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ToolDataTable from '$lib/components/ToolDataTable.svelte';
	import { ALL_TOOLS } from '$lib/data/tools';
	import { wizardStore } from '$lib/stores/wizard.svelte';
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

	const quizState = $derived<QuizState>(
		browser ? decodeQuizState(page.url.searchParams) : createDefaultQuizState()
	);

	const evaluation = $derived(evaluateTools(ALL_TOOLS, quizState));
	const currentQuery = $derived(browser ? page.url.search : '');

	$effect(() => {
		if (browser) {
			wizardStore.setQuery(page.url.search);
		}
	});

	const tableRows = $derived(
		evaluation.matches.map((scored) => ({
			tool: scored.tool,
			scored
		}))
	);

	const highlightFeatures = $derived<FeatureKey[]>(
		Object.entries(quizState.features)
			.filter(([, level]) => level === 'mh' || level === 'nth')
			.sort(([, a], [, b]) => (a === 'mh' ? -1 : b === 'mh' ? 1 : 0))
			.map(([k]) => k as FeatureKey)
	);

	const activeChips = $derived.by(() => {
		const chips: Array<{ label: string; level: 'mh' | 'nth' }> = [];
		for (const p of ALL_PLATFORMS) {
			const lvl = quizState.platforms[p];
			if (lvl !== 'dc') chips.push({ label: PLATFORM_LABELS[p], level: lvl });
		}
		for (const k of CORE_CRITERION_KEYS) {
			const lvl = quizState.core[k];
			if (lvl !== 'dc') chips.push({ label: CORE_CRITERIA_META[k].label, level: lvl });
		}
		for (const [k, lvl] of Object.entries(quizState.features)) {
			if (lvl === 'mh' || lvl === 'nth') {
				chips.push({ label: FEATURE_LABELS[k as FeatureKey].label, level: lvl });
			}
		}
		return chips;
	});

	let copied = $state(false);

	function applyRelaxation(relax: (s: QuizState) => QuizState) {
		const nextState = relax(quizState);
		const qs = encodeQuizState(nextState).toString();
		goto(qs ? `/results?${qs}` : '/results', { replaceState: true });
	}

	async function copyShareUrl() {
		if (!browser) return;
		try {
			await navigator.clipboard.writeText(window.location.href);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {}
	}
</script>

<svelte:head>
	<title>Quiz Results — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<!-- Header -->
	<div class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
		<div class="space-y-1.5">
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
				Ranked PKM Matches
			</h1>
			<p class="text-sm text-[var(--fg-muted)]">
				<strong class="text-[var(--fg)]">{evaluation.matches.length}</strong>
				{evaluation.matches.length === 1 ? 'tool matches' : 'tools match'} your criteria
				{#if evaluation.eliminatedCount > 0}
					({evaluation.eliminatedCount} eliminated by Must Haves)
				{/if}
				· Click any tool for its full breakdown.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a
				href={currentQuery ? `/${currentQuery}` : '/'}
				class="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-hover)]"
			>
				← Edit Criteria
			</a>
			<button
				type="button"
				onclick={copyShareUrl}
				class="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-hover)]"
			>
				{copied ? '✓ Link Copied' : 'Share Results Link'}
			</button>
		</div>
	</div>

	<!-- Active Criteria Summary -->
	{#if activeChips.length > 0}
		<div class="flex flex-wrap items-center gap-1.5">
			{#each activeChips as chip}
				<span
					class={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
						chip.level === 'mh'
							? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
							: 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]'
					}`}
				>
					<span class="font-mono text-[10px] uppercase">{chip.level === 'mh' ? 'Must' : 'Nice'}</span>
					{chip.label}
				</span>
			{/each}
		</div>
	{/if}

	<!-- Zero-results Relaxation -->
	{#if evaluation.matches.length === 0}
		<section class="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-6">
			<h2 class="text-lg font-semibold text-[var(--warn-fg)]">
				No tools satisfy every Must Have simultaneously
			</h2>
			<p class="mt-1.5 text-sm text-[var(--fg-muted)]">
				Downgrade one Must Have to Nice to Have to immediately unlock candidates:
			</p>
			<div class="mt-4 flex flex-wrap gap-2.5">
				{#each evaluation.relaxationSuggestions as suggestion}
					<button
						type="button"
						onclick={() => applyRelaxation(suggestion.relax)}
						class="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-hover)]"
					>
						Downgrade "{suggestion.label}" (+{suggestion.unlockedCount})
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<ToolDataTable rows={tableRows} showMatch={true} allowCompare={false} {highlightFeatures} />
	{/if}
</div>
