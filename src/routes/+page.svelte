<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import CriterionIcon from '$lib/components/CriterionIcon.svelte';
	import TriStateToggle from '$lib/components/TriStateToggle.svelte';
	import { ALL_TOOLS } from '$lib/data/tools';
	import { wizardStore } from '$lib/stores/wizard.svelte';
	import {
		ALL_PLATFORMS,
		CORE_CRITERIA_META,
		CORE_CRITERION_KEYS,
		QUIZ_FEATURE_KEYS,
		createDefaultQuizState,
		evaluateTools,
		type CoreCriterionKey,
		type PreferenceLevel,
		type QuizState
	} from '$lib/engine/scoring';
	import { decodeQuizState, encodeQuizState } from '$lib/engine/url-state';
	import {
		FEATURE_LABELS,
		PLATFORM_LABELS,
		type FeatureKey,
		type Platform
	} from '$lib/schema/tool';

	let quiz = $state<QuizState>(createDefaultQuizState());
	let hydrated = $state(false);

	onMount(() => {
		if (page.url.search.length > 1) {
			quiz = decodeQuizState(page.url.searchParams);
			wizardStore.setQuery(page.url.search);
		} else if (wizardStore.query) {
			quiz = decodeQuizState(new URLSearchParams(wizardStore.query));
			goto(`/?${wizardStore.query}`, { replaceState: true, keepFocus: true, noScroll: true });
		}
		hydrated = true;
	});

	$effect(() => {
		if (!browser || !hydrated) return;
		const qs = encodeQuizState(quiz).toString();
		wizardStore.setQuery(qs);
		const currentQs = page.url.search.startsWith('?') ? page.url.search.slice(1) : '';
		if (qs !== currentQs) {
			goto(qs ? `/?${qs}` : '/', { replaceState: true, keepFocus: true, noScroll: true });
		}
	});

	const liveResult = $derived(evaluateTools(ALL_TOOLS, quiz));
	const survivingCount = $derived(liveResult.matches.length);

	const counts = $derived.by(() => {
		let mh = 0;
		let nth = 0;
		for (const p of ALL_PLATFORMS) {
			if (quiz.platforms[p] === 'mh') mh++;
			else if (quiz.platforms[p] === 'nth') nth++;
		}
		for (const k of CORE_CRITERION_KEYS) {
			if (quiz.core[k] === 'mh') mh++;
			else if (quiz.core[k] === 'nth') nth++;
		}
		for (const v of Object.values(quiz.features)) {
			if (v === 'mh') mh++;
			else if (v === 'nth') nth++;
		}
		return { mh, nth };
	});

	const featureGroups: Array<'Authoring' | 'Views' | 'Storage & Sync' | 'Collaboration & AI'> = [
		'Authoring',
		'Views',
		'Storage & Sync',
		'Collaboration & AI'
	];

	function featuresInGroup(group: (typeof featureGroups)[number]): FeatureKey[] {
		return QUIZ_FEATURE_KEYS.filter((k) => FEATURE_LABELS[k].group === group);
	}

	function setPlatform(p: Platform, level: PreferenceLevel) {
		quiz.platforms = { ...quiz.platforms, [p]: level };
	}

	function setCore(k: CoreCriterionKey, level: PreferenceLevel) {
		quiz.core = { ...quiz.core, [k]: level };
	}

	function setFeature(k: FeatureKey, level: PreferenceLevel) {
		const next = { ...quiz.features };
		if (level === 'dc') {
			delete next[k];
		} else {
			next[k] = level;
		}
		quiz.features = next;
	}

	function submitQuiz() {
		const qs = encodeQuizState(quiz).toString();
		wizardStore.setQuery(qs);
		goto(qs ? `/tools?${qs}` : '/tools');
	}

	function resetQuiz() {
		quiz = createDefaultQuizState();
	}
</script>

<div class="mx-auto max-w-4xl space-y-8">
	<!-- Editorial Hero -->
	<section class="space-y-3 pt-2">
		<p class="text-sm text-[var(--fg-muted)]">
			There are just too many god-danged PKMSes out there. It's enough to drive a certain kind of sicko around the bend.
		</p>
		<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">
			Find your perfect <br />Personal Knowledge Management System.
		</h1>
	</section>

	<!-- Zero-Results Relaxation Alert -->
	{#if survivingCount === 0}
		<div
			role="alert"
			class="border-l-2 border-[var(--warn-fg)] py-2 pl-4 text-sm"
		>
			<p class="font-semibold text-[var(--warn-fg)]">
				No tool meets every Must Have requirement simultaneously.
			</p>
			<p class="mt-1 text-xs text-[var(--fg-muted)]">
				Downgrade one Must Have to Nice to Have to immediately unlock candidates:
			</p>
			<div class="mt-3 flex flex-wrap gap-3">
				{#each liveResult.relaxationSuggestions as suggestion}
					<button
						type="button"
						onclick={() => (quiz = suggestion.relax(quiz))}
						class="cursor-pointer text-xs font-medium text-[var(--accent)] underline underline-offset-2"
					>
						Downgrade "{suggestion.label}" (+{suggestion.unlockedCount} {suggestion.unlockedCount === 1 ? 'tool' : 'tools'})
					</button>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Unboxed Single Vertical Checklist -->
	<div class="space-y-8">
		<!-- Platforms -->
		<section>
			<h2 class="border-b-2 border-[var(--fg)] pb-1.5 text-sm font-bold tracking-tight">
				Platforms
			</h2>
			<div class="divide-y divide-[var(--border)] border-b border-[var(--border)]">
				{#each ALL_PLATFORMS as p}
					<div class="flex flex-wrap items-center justify-between gap-3 py-3">
						<div class="flex items-center gap-3">
							<CriterionIcon name={p} class="h-5 w-5 shrink-0 text-[var(--fg-muted)]" />
							<span class="text-sm font-medium">{PLATFORM_LABELS[p]}</span>
						</div>
						<TriStateToggle
							value={quiz.platforms[p]}
							label={`${PLATFORM_LABELS[p]} priority`}
							onchange={(v) => setPlatform(p, v)}
						/>
					</div>
				{/each}
			</div>
		</section>

		<!-- Ownership, Cost & Development Activity -->
		<section>
			<h2 class="border-b-2 border-[var(--fg)] pb-1.5 text-sm font-bold tracking-tight">
				Ownership, Cost & Development Activity
			</h2>
			<div class="divide-y divide-[var(--border)] border-b border-[var(--border)]">
				{#each CORE_CRITERION_KEYS as key}
					{@const meta = CORE_CRITERIA_META[key]}
					<div class="flex flex-wrap items-center justify-between gap-3 py-3">
						<div class="flex items-center gap-3">
							<CriterionIcon name={key} class="h-5 w-5 shrink-0 text-[var(--fg-muted)]" />
							<div class="max-w-lg">
								<div class="text-sm font-medium">{meta.label}</div>
								<div class="text-xs text-[var(--fg-muted)]">{meta.hint}</div>
							</div>
						</div>
						<TriStateToggle
							value={quiz.core[key]}
							label={`${meta.label} priority`}
							onchange={(v) => setCore(key, v)}
						/>
					</div>
				{/each}
			</div>
		</section>

		<!-- Feature Groups -->
		{#each featureGroups as group}
			<section>
				<h2 class="border-b-2 border-[var(--fg)] pb-1.5 text-sm font-bold tracking-tight">
					{group}
				</h2>
				<div class="divide-y divide-[var(--border)] border-b border-[var(--border)]">
					{#each featuresInGroup(group) as key}
						{@const feat = FEATURE_LABELS[key]}
						<div class="flex flex-wrap items-center justify-between gap-3 py-3">
							<div class="flex items-center gap-3">
								<CriterionIcon name={key} class="h-5 w-5 shrink-0 text-[var(--fg-muted)]" />
								<div class="max-w-lg">
									<div class="text-sm font-medium">{feat.label}</div>
									<div class="text-xs text-[var(--fg-muted)]">{feat.description}</div>
								</div>
							</div>
							<TriStateToggle
								value={quiz.features[key] ?? 'dc'}
								label={`${feat.label} priority`}
								onchange={(v) => setFeature(key, v)}
							/>
						</div>
					{/each}
				</div>
			</section>
		{/each}
	</div>

	<!-- Floating Match & Action Bar (sticks to viewport bottom, lands below list above footer) -->
	<aside aria-label="Wizard match summary" class="sticky bottom-3 z-40">
		<div class="flex flex-wrap items-center justify-between gap-3 border border-[var(--fg)] bg-[var(--bg)] px-4 py-2.5">
			<div class="flex flex-wrap items-center gap-3 text-xs">
				<span class="font-mono text-sm">
					<strong class={survivingCount === 0 ? 'text-[var(--warn-fg)]' : 'text-[var(--fg)]'}>
						{survivingCount}
					</strong>
					<span class="text-[var(--fg-muted)]">of {ALL_TOOLS.length} tools match</span>
				</span>
				<span class="text-[var(--border)]">|</span>
				<span class="text-[var(--fg-muted)]">
					<strong class="text-[var(--accent)]">{counts.mh}</strong> Must Have ·
					<strong class="text-[var(--fg)]">{counts.nth}</strong> Nice to Have
				</span>
			</div>

			<div class="flex items-center gap-4">
				<button
					type="button"
					onclick={resetQuiz}
					class="cursor-pointer text-xs font-medium text-[var(--fg-muted)] underline-offset-2 hover:underline"
				>
					Reset
				</button>
				<button
					type="button"
					onclick={submitQuiz}
					class="cursor-pointer bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-fg)]"
				>
					View Results
				</button>
			</div>
		</div>
	</aside>
</div>
