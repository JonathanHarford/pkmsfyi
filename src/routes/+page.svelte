<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { ALL_TOOLS } from '$lib/data/tools';
	import {
		createDefaultQuizState,
		evaluateTools,
		type BudgetCeiling,
		type CollaborationScope,
		type PriorityWeight,
		type QuizState,
		type TinkeringTolerance
	} from '$lib/engine/scoring';
	import { decodeQuizState, encodeQuizState } from '$lib/engine/url-state';
	import {
		MENTAL_MODEL_LABELS,
		PLATFORM_LABELS,
		type FeatureKey,
		type MentalModel,
		type Platform,
		type UpkeepModel
	} from '$lib/schema/tool';

	let quiz = $state<QuizState>(createDefaultQuizState());
	let activeStage = $state<1 | 2>(1);

	onMount(() => {
		if (page.url.search.length > 1) {
			quiz = decodeQuizState(page.url.searchParams);
		}
	});

	const liveResult = $derived(evaluateTools(ALL_TOOLS, quiz));
	const survivingCount = $derived(liveResult.matches.length);

	const platforms: Platform[] = ['macos', 'windows', 'desktop_oss', 'web', 'ios', 'android'];

	const mentalModels: Array<{ id: MentalModel; label: string; desc: string }> = [
		{
			id: 'files_and_folders',
			label: MENTAL_MODEL_LABELS.files_and_folders,
			desc: 'Documents organized in notebooks, folders, or nested tags.'
		},
		{
			id: 'outliner_blocks',
			label: MENTAL_MODEL_LABELS.outliner_blocks,
			desc: 'Infinite nested bullets, daily logs, and block-level references.'
		},
		{
			id: 'pages_and_databases',
			label: MENTAL_MODEL_LABELS.pages_and_databases,
			desc: 'Structured tables, properties, and filtered views on pages.'
		},
		{
			id: 'object_based',
			label: MENTAL_MODEL_LABELS.object_based,
			desc: 'Typed entities (Books, People, Projects) linked by relations.'
		},
		{
			id: 'spatial_canvas',
			label: MENTAL_MODEL_LABELS.spatial_canvas,
			desc: '2D whiteboards, spatial cards, and visual arrangement.'
		}
	];

	const featureQuestions: Array<{ key: FeatureKey; label: string; hint: string }> = [
		{ key: 'plain_text_syntax', label: 'Markdown / Plain-text', hint: 'Write and store in standard Markdown' },
		{ key: 'bidirectional_links', label: 'Backlinks & Wiki-links', hint: 'Connect related notes automatically' },
		{ key: 'graph_view', label: 'Graph View', hint: 'Visual map of note connections' },
		{ key: 'code_blocks_syntax_highlighting', label: 'Code Blocks', hint: 'Syntax-highlighted technical snippets' },
		{ key: 'kanban_board', label: 'Kanban Board', hint: 'Column-based task & project boards' },
		{ key: 'calendar_view', label: 'Calendar / Daily Notes', hint: 'Schedule or journal on a calendar' },
		{ key: 'whiteboard_canvas', label: 'Whiteboard / Canvas', hint: 'Infinite spatial diagramming surface' },
		{ key: 'gantt_chart', label: 'Gantt / Timeline', hint: 'Time-bound project roadmaps' },
		{ key: 'mindmap', label: 'Mindmap', hint: 'Branching visual idea maps' },
		{ key: 'cross_device_sync', label: 'Cross-Device Sync', hint: 'Built-in sync across desktop & mobile' },
		{ key: 'ai_semantic_qa', label: 'AI Q&A / Search', hint: 'Ask questions across your notes' },
		{ key: 'mcp_or_api_extensibility', label: 'API / MCP / Plugins', hint: 'Automate or connect external tools' }
	];

	function togglePlatform(p: Platform) {
		if (quiz.filters.platforms.includes(p)) {
			quiz.filters.platforms = quiz.filters.platforms.filter((x) => x !== p);
		} else {
			quiz.filters.platforms = [...quiz.filters.platforms, p];
		}
	}

	function toggleMentalModel(m: MentalModel) {
		if (quiz.preferences.mentalModels.includes(m)) {
			quiz.preferences.mentalModels = quiz.preferences.mentalModels.filter((x) => x !== m);
		} else {
			quiz.preferences.mentalModels = [...quiz.preferences.mentalModels, m];
		}
	}

	function setFeatureWeight(key: FeatureKey, weight: PriorityWeight) {
		const next = { ...quiz.preferences.featurePriorities };
		if (weight === 0) {
			delete next[key];
		} else {
			next[key] = weight;
		}
		quiz.preferences.featurePriorities = next;
	}

	function submitQuiz() {
		const params = encodeQuizState(quiz);
		const qs = params.toString();
		goto(qs ? `/results?${qs}` : '/results');
	}

	function resetQuiz() {
		quiz = createDefaultQuizState();
		activeStage = 1;
	}
</script>

<div class="space-y-10">
	<!-- Editorial Hero -->
	<section class="max-w-3xl space-y-4">
		<div class="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
			<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
			{ALL_TOOLS.length} verified PKM tools · Nuance over checkboxes
		</div>
		<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">
			Find a PKM tool that fits how you actually work.
		</h1>
		<p class="text-base leading-relaxed text-[var(--fg-muted)]">
			No affiliate rankings, no binary feature tables. Set your hard technical constraints first, then
			weight the workflows that matter—every match explains both why it fits and what the catch is.
		</p>
	</section>

	<!-- Stage Indicator & Live Pool Counter -->
	<div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={() => (activeStage = 1)}
				class={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
					activeStage === 1
						? 'bg-[var(--fg)] text-[var(--bg)]'
						: 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]'
				}`}
			>
				1. Hard Dealbreakers
			</button>
			<span class="text-[var(--fg-subtle)]" aria-hidden="true">/</span>
			<button
				type="button"
				onclick={() => (activeStage = 2)}
				class={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
					activeStage === 2
						? 'bg-[var(--fg)] text-[var(--bg)]'
						: 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]'
				}`}
			>
				2. Workflow & Preferences
			</button>
		</div>

		<div class="flex items-center gap-3 text-sm">
			<span class="font-mono text-xs text-[var(--fg-muted)]">
				<strong class={survivingCount === 0 ? 'text-[var(--warn-fg)]' : 'text-[var(--fg)]'}>
					{survivingCount}
				</strong>
				of {ALL_TOOLS.length} tools eligible
			</span>
			<button
				type="button"
				onclick={resetQuiz}
				class="text-xs font-medium text-[var(--fg-muted)] underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--fg)]"
			>
				Reset
			</button>
		</div>
	</div>

	{#if survivingCount === 0}
		<div
			role="alert"
			class="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-5 text-sm"
		>
			<p class="font-semibold text-[var(--warn-fg)]">
				Your current hard constraints eliminate all {ALL_TOOLS.length} tools.
			</p>
			<p class="mt-1 text-[var(--fg-muted)]">
				Relax a single constraint below to immediately open up matching candidates:
			</p>
			<div class="mt-3 flex flex-wrap gap-2">
				{#each liveResult.relaxationSuggestions as suggestion}
					<button
						type="button"
						onclick={() => (quiz.filters = suggestion.relax(quiz.filters))}
						class="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-hover)]"
					>
						Relax "{suggestion.label}" (+{suggestion.unlockedCount} {suggestion.unlockedCount === 1 ? 'tool' : 'tools'})
					</button>
				{/each}
			</div>
		</div>
	{/if}

	<!-- STAGE 1: HARD DEALBREAKERS -->
	{#if activeStage === 1}
		<section class="space-y-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
			<div>
				<h2 class="text-lg font-semibold">Stage 1: Hard Dealbreakers</h2>
				<p class="mt-1 text-sm text-[var(--fg-muted)]">
					Strict binary filters. Tools that fail any active constraint are eliminated before scoring.
				</p>
			</div>

			<!-- Platforms -->
			<fieldset class="space-y-3">
				<legend class="text-sm font-semibold">Required Platforms</legend>
				<p class="text-xs text-[var(--fg-muted)]">
					Select every platform you need native or web access on. Leave all unchecked if platform-agnostic.
				</p>
				<div class="flex flex-wrap gap-2">
					{#each platforms as p}
						{@const selected = quiz.filters.platforms.includes(p)}
						<button
							type="button"
							aria-pressed={selected}
							onclick={() => togglePlatform(p)}
							class={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
								selected
									? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
									: 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--border-strong)]'
							}`}
						>
							{PLATFORM_LABELS[p]}
						</button>
					{/each}
				</div>
			</fieldset>

			<!-- Budget Ceiling -->
			<fieldset class="space-y-3">
				<legend class="text-sm font-semibold">Budget Ceiling</legend>
				<div class="grid gap-3 sm:grid-cols-3">
					{#each [
						{ id: 'free_only', title: 'Free only', desc: 'Must have a usable free tier or be free OSS. Paid add-ons score 0.' },
						{ id: 'one_time_ok', title: 'One-time purchase OK', desc: 'Allows paid licenses like Typora or Things 3; excludes subscription-only.' },
						{ id: 'subscription_ok', title: 'Subscriptions OK', desc: 'Include all pricing models (SaaS, paid sync, AI tiers).' }
					] as opt}
						<label
							class={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3.5 transition ${
								quiz.filters.budget === opt.id
									? 'border-[var(--accent)] bg-[var(--accent-soft)]'
									: 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
							}`}
						>
							<span class="flex items-center gap-2 text-sm font-medium">
								<input
									type="radio"
									name="budget"
									value={opt.id}
									checked={quiz.filters.budget === opt.id}
									onchange={() => (quiz.filters.budget = opt.id as BudgetCeiling)}
								/>
								{opt.title}
							</span>
							<span class="pl-5 text-xs text-[var(--fg-muted)]">{opt.desc}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<!-- Privacy, Offline & Health -->
			<fieldset class="space-y-3">
				<legend class="text-sm font-semibold">Privacy, Ownership & Health</legend>
				<div class="grid gap-3 sm:grid-cols-2">
					<label class="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 hover:border-[var(--border-strong)]">
						<input
							type="checkbox"
							class="mt-0.5"
							bind:checked={quiz.filters.requireLocalStorage}
						/>
						<span>
							<span class="block text-sm font-medium">Require local storage</span>
							<span class="block text-xs text-[var(--fg-muted)]">Notes stored on your own disk or self-hosted server.</span>
						</span>
					</label>

					<label class="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 hover:border-[var(--border-strong)]">
						<input
							type="checkbox"
							class="mt-0.5"
							bind:checked={quiz.filters.requireOfflineFirst}
						/>
						<span>
							<span class="block text-sm font-medium">Require offline-first</span>
							<span class="block text-xs text-[var(--fg-muted)]">Full read/write reliability without an internet connection.</span>
						</span>
					</label>

					<label class="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 hover:border-[var(--border-strong)]">
						<input
							type="checkbox"
							class="mt-0.5"
							bind:checked={quiz.filters.requireE2EE}
						/>
						<span>
							<span class="block text-sm font-medium">Require end-to-end encryption (E2EE)</span>
							<span class="block text-xs text-[var(--fg-muted)]">Default or optional E2EE so the vendor cannot read your notes.</span>
						</span>
					</label>

					<label class="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 hover:border-[var(--border-strong)]">
						<input
							type="checkbox"
							class="mt-0.5"
							bind:checked={quiz.filters.requireOSS}
						/>
						<span>
							<span class="block text-sm font-medium">Require OSI open-source license</span>
							<span class="block text-xs text-[var(--fg-muted)]">Excludes proprietary and source-available (BSL/ASAL) apps.</span>
						</span>
					</label>

					<label class="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 hover:border-[var(--border-strong)] sm:col-span-2">
						<input
							type="checkbox"
							class="mt-0.5"
							bind:checked={quiz.filters.excludeAbandoned}
						/>
						<span>
							<span class="block text-sm font-medium">Exclude abandoned tools</span>
							<span class="block text-xs text-[var(--fg-muted)]">Recommended. Hides tools with no active maintainer or 12+ months of inactivity.</span>
						</span>
					</label>
				</div>
			</fieldset>

			<div class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
				<button
					type="button"
					onclick={submitQuiz}
					class="text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:underline"
				>
					Skip preferences & view {survivingCount} eligible tools →
				</button>
				<button
					type="button"
					onclick={() => (activeStage = 2)}
					class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
				>
					Continue to Workflow Preferences →
				</button>
			</div>
		</section>
	{:else}
		<!-- STAGE 2: WORKFLOW & PREFERENCES -->
		<section class="space-y-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
			<div>
				<h2 class="text-lg font-semibold">Stage 2: Workflow & Preferences</h2>
				<p class="mt-1 text-sm text-[var(--fg-muted)]">
					Tell us how you think and organize. Answers weight the scoring engine without eliminating tools outright.
				</p>
			</div>

			<!-- Structure / Mental Models -->
			<fieldset class="space-y-3">
				<legend class="text-sm font-semibold">How do you prefer to structure notes?</legend>
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each mentalModels as mm}
						{@const selected = quiz.preferences.mentalModels.includes(mm.id)}
						<button
							type="button"
							aria-pressed={selected}
							onclick={() => toggleMentalModel(mm.id)}
							class={`flex flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition ${
								selected
									? 'border-[var(--accent)] bg-[var(--accent-soft)]'
									: 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
							}`}
						>
							<span class="text-sm font-medium">{mm.label}</span>
							<span class="text-xs text-[var(--fg-muted)]">{mm.desc}</span>
						</button>
					{/each}
				</div>
			</fieldset>

			<!-- Tinkering Tolerance -->
			<fieldset class="space-y-3">
				<legend class="text-sm font-semibold">Tinkering & Plugin Tolerance</legend>
				<div class="grid gap-3 sm:grid-cols-3">
					{#each [
						{ id: 'plug_and_play', title: 'Works out of the box', desc: 'Heavy penalty on plugin-dependent or self-hosted features.' },
						{ id: 'moderate', title: 'Balanced', desc: 'Native preferred, but an occasional plugin is fine.' },
						{ id: 'power_user', title: 'Love to tinker', desc: 'Rewards high extensibility, scripting, and plugin ecosystems.' }
					] as opt}
						<label
							class={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3.5 transition ${
								quiz.preferences.tinkering === opt.id
									? 'border-[var(--accent)] bg-[var(--accent-soft)]'
									: 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
							}`}
						>
							<span class="flex items-center gap-2 text-sm font-medium">
								<input
									type="radio"
									name="tinkering"
									value={opt.id}
									checked={quiz.preferences.tinkering === opt.id}
									onchange={() => (quiz.preferences.tinkering = opt.id as TinkeringTolerance)}
								/>
								{opt.title}
							</span>
							<span class="pl-5 text-xs text-[var(--fg-muted)]">{opt.desc}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<!-- Collaboration & Upkeep -->
			<div class="grid gap-6 sm:grid-cols-2">
				<fieldset class="space-y-2.5">
					<legend class="text-sm font-semibold">Collaboration Scope</legend>
					<div class="flex flex-col gap-2">
						{#each [
							{ id: 'solo', label: 'Strictly solo' },
							{ id: 'occasional', label: 'Occasional sharing (nice to have)' },
							{ id: 'team', label: 'Real-time team editing (must have)' }
						] as opt}
							<label class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm">
								<input
									type="radio"
									name="collaboration"
									value={opt.id}
									checked={quiz.preferences.collaboration === opt.id}
									onchange={() => (quiz.preferences.collaboration = opt.id as CollaborationScope)}
								/>
								{opt.label}
							</label>
						{/each}
					</div>
				</fieldset>

				<fieldset class="space-y-2.5">
					<legend class="text-sm font-semibold">Upkeep Style</legend>
					<div class="flex flex-col gap-2">
						{#each [
							{ id: 'any', label: 'No strong preference' },
							{ id: 'manual', label: 'Manual filing & deliberate linking' },
							{ id: 'semi_automated', label: 'Templates, recurring views & rules' },
							{ id: 'ai_automated', label: 'AI-assisted capture & retrieval' }
						] as opt}
							<label class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm">
								<input
									type="radio"
									name="upkeep"
									value={opt.id}
									checked={quiz.preferences.upkeep === opt.id}
									onchange={() => (quiz.preferences.upkeep = opt.id as UpkeepModel | 'any')}
								/>
								{opt.label}
							</label>
						{/each}
					</div>
				</fieldset>
			</div>

			<!-- Views & Granular Features -->
			<fieldset class="space-y-3">
				<legend class="text-sm font-semibold">Views, Authoring & Ecosystem Features</legend>
				<p class="text-xs text-[var(--fg-muted)]">
					Mark each capability as None, Nice to have (1× weight), or Must have (3× weight).
				</p>
				<div class="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--bg)]">
					{#each featureQuestions as fq}
						{@const current = quiz.preferences.featurePriorities[fq.key] ?? 0}
						<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
							<div>
								<div class="text-sm font-medium">{fq.label}</div>
								<div class="text-xs text-[var(--fg-muted)]">{fq.hint}</div>
							</div>
							<div class="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
								{#each [
									{ w: 0, label: 'None' },
									{ w: 1, label: 'Nice to have' },
									{ w: 3, label: 'Must have' }
								] as choice}
									<button
										type="button"
										onclick={() => setFeatureWeight(fq.key, choice.w as PriorityWeight)}
										class={`rounded-md px-2.5 py-1 font-medium transition ${
											current === choice.w
												? 'bg-[var(--fg)] text-[var(--bg)]'
												: 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
										}`}
									>
										{choice.label}
									</button>
								{/each}
							</div>
						</div>
					{/each}

					<!-- Mobile Capture & Portability -->
					<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
						<div>
							<div class="text-sm font-medium">Fast Mobile Quick Capture</div>
							<div class="text-xs text-[var(--fg-muted)]">Snappy mobile launch & note entry on the go</div>
						</div>
						<div class="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
							{#each [
								{ w: 0, label: 'None' },
								{ w: 1, label: 'Nice to have' },
								{ w: 3, label: 'Must have' }
							] as choice}
								<button
									type="button"
									onclick={() => (quiz.preferences.mobileCapturePriority = choice.w as PriorityWeight)}
									class={`rounded-md px-2.5 py-1 font-medium transition ${
										quiz.preferences.mobileCapturePriority === choice.w
											? 'bg-[var(--fg)] text-[var(--bg)]'
											: 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
									}`}
								>
									{choice.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
						<div>
							<div class="text-sm font-medium">Plain-Text Portability / Low Lock-In</div>
							<div class="text-xs text-[var(--fg-muted)]">Clean exit path without proprietary traps</div>
						</div>
						<div class="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
							{#each [
								{ w: 0, label: 'None' },
								{ w: 1, label: 'Nice to have' },
								{ w: 3, label: 'Must have' }
							] as choice}
								<button
									type="button"
									onclick={() => (quiz.preferences.portabilityPriority = choice.w as PriorityWeight)}
									class={`rounded-md px-2.5 py-1 font-medium transition ${
										quiz.preferences.portabilityPriority === choice.w
											? 'bg-[var(--fg)] text-[var(--bg)]'
											: 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
									}`}
								>
									{choice.label}
								</button>
							{/each}
						</div>
					</div>
				</div>
			</fieldset>

			<div class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
				<button
					type="button"
					onclick={() => (activeStage = 1)}
					class="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-subtle)]"
				>
					← Back to Dealbreakers
				</button>
				<button
					type="button"
					onclick={submitQuiz}
					class="rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
				>
					See Ranked Matches ({survivingCount}) →
				</button>
			</div>
		</section>
	{/if}
</div>
