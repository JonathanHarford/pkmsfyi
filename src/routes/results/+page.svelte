<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import { ALL_TOOLS } from '$lib/data/tools';
	import {
		createDefaultQuizState,
		evaluateTools,
		type HardFilters,
		type QuizState
	} from '$lib/engine/scoring';
	import { decodeQuizState, encodeQuizState } from '$lib/engine/url-state';
	import {
		CATEGORY_LABELS,
		PLATFORM_LABELS,
		PRICING_LABELS
	} from '$lib/schema/tool';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	const quizState = $derived<QuizState>(
		browser ? decodeQuizState(page.url.searchParams) : createDefaultQuizState()
	);

	const evaluation = $derived(evaluateTools(ALL_TOOLS, quizState));
	const currentQuery = $derived(browser ? page.url.search : '');

	let copied = $state(false);

	function applyRelaxation(relax: (f: HardFilters) => HardFilters) {
		const nextState: QuizState = {
			...quizState,
			filters: relax(quizState.filters)
		};
		const params = encodeQuizState(nextState).toString();
		goto(params ? `/results?${params}` : '/results', { replaceState: true });
	}

	async function copyShareUrl() {
		if (!browser) return;
		try {
			await navigator.clipboard.writeText(window.location.href);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {}
	}

	function formatMonthYear(iso: string): string {
		const [y, m] = iso.split('-');
		const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
		const idx = Number(m) - 1;
		return idx >= 0 && idx < 12 ? `${months[idx]} ${y}` : iso;
	}
</script>

<svelte:head>
	<title>Quiz Results — pkms.fyi</title>
</svelte:head>

<div class="space-y-8">
	<!-- Header -->
	<div class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
		<div class="space-y-1.5">
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
				Recommended PKM Tools
			</h1>
			<p class="text-sm text-[var(--fg-muted)]">
				Showing <strong class="text-[var(--fg)]">{evaluation.matches.length}</strong> matching
				{evaluation.matches.length === 1 ? 'tool' : 'tools'}
				{#if evaluation.eliminatedCount > 0}
					({evaluation.eliminatedCount} eliminated by Stage 1 dealbreakers)
				{/if}
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a
				href={currentQuery ? `/${currentQuery}` : '/'}
				class="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-hover)]"
			>
				← Edit Quiz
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

	<!-- Zero-results Relaxation -->
	{#if evaluation.matches.length === 0}
		<section class="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-6">
			<h2 class="text-lg font-semibold text-[var(--warn-fg)]">
				No tools satisfy every hard constraint simultaneously
			</h2>
			<p class="mt-1.5 text-sm text-[var(--fg-muted)]">
				Here are the single constraints that unlock the most candidates if relaxed:
			</p>
			<div class="mt-4 flex flex-wrap gap-2.5">
				{#each evaluation.relaxationSuggestions as suggestion}
					<button
						type="button"
						onclick={() => applyRelaxation(suggestion.relax)}
						class="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-hover)]"
					>
						Relax "{suggestion.label}" (+{suggestion.unlockedCount})
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<!-- Ranked Results List -->
		<ol class="space-y-5">
			{#each evaluation.matches as item, idx}
				{@const tool = item.tool}
				{@const inCompare = compareStore.has(tool.slug)}
				<li class="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--border-strong)] sm:p-6">
					<!-- Card Header -->
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div class="space-y-1">
							<div class="flex flex-wrap items-center gap-2.5">
								<span class="font-mono text-xs text-[var(--fg-subtle)]">#{idx + 1}</span>
								<a
									href={`/tools/${tool.slug}`}
									class="text-xl font-semibold tracking-tight hover:text-[var(--accent)] hover:underline"
								>
									{tool.name}
								</a>
								<HealthBadge status={tool.health.maintenance_status} />
								<span class="text-xs text-[var(--fg-subtle)]">
									Verified {formatMonthYear(tool.health.last_verified_date)}
								</span>
							</div>
							<p class="text-sm text-[var(--fg-muted)]">{tool.tagline}</p>
							<div class="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--fg-muted)]">
								<span class="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-medium">
									{CATEGORY_LABELS[tool.primary_category]}
								</span>
								<span>·</span>
								<span>{PRICING_LABELS[tool.pricing_model]}</span>
								<span>·</span>
								<span>{tool.platforms.map((p) => PLATFORM_LABELS[p]).join(', ')}</span>
							</div>
						</div>

						<!-- Match Score Pill -->
						<div class="flex flex-col items-end">
							<div
								class={`rounded-lg border px-3 py-1.5 font-mono text-lg font-bold ${
									item.score >= 80
										? 'border-[var(--pos-border)] bg-[var(--pos-bg)] text-[var(--pos-fg)]'
										: item.score >= 60
											? 'border-[var(--paid-border)] bg-[var(--paid-bg)] text-[var(--paid-fg)]'
											: 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]'
								}`}
							>
								{item.score}% <span class="text-xs font-normal">match</span>
							</div>
							{#if item.healthPenalty > 0}
								<span class="mt-1 text-[11px] text-[var(--warn-fg)]">
									−{item.healthPenalty}% health penalty
								</span>
							{/if}
						</div>
					</div>

					<!-- Explainability Grid -->
					<div class="mt-5 grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
						<!-- Why It Fits -->
						<div>
							<h3 class="text-xs font-semibold uppercase tracking-wide text-[var(--pos-fg)]">
								Why It Fits
							</h3>
							{#if item.whyItFits.length > 0}
								<ul class="mt-2 space-y-1.5 text-sm">
									{#each item.whyItFits as fit}
										<li class="flex items-start gap-2">
											<span class="mt-0.5 text-[var(--pos-fg)]" aria-hidden="true">✓</span>
											<span>{fit.detail ?? fit.label}</span>
										</li>
									{/each}
								</ul>
							{:else}
								<p class="mt-2 text-xs text-[var(--fg-muted)]">
									Passes all Stage 1 hard constraints. Add Stage 2 preferences for tailored highlights.
								</p>
							{/if}
						</div>

						<!-- Explicit Caveats & Trust Warnings -->
						<div>
							<h3 class="text-xs font-semibold uppercase tracking-wide text-[var(--paid-fg)]">
								Explicit Caveats
							</h3>
							{#if item.caveats.length === 0 && item.warningTrustNotes.length === 0}
								<p class="mt-2 text-xs text-[var(--fg-muted)]">
									No trade-offs flagged against your selected preferences.
								</p>
							{:else}
								<ul class="mt-2 space-y-1.5 text-sm">
									{#each item.caveats.slice(0, 4) as caveat}
										<li class="flex items-start gap-2">
											<span class="mt-0.5 text-[var(--paid-fg)]" aria-hidden="true">!</span>
											<span class="text-[var(--fg-muted)]">
												{caveat.reason}
												{#if caveat.source_url}
													<a
														href={caveat.source_url}
														target="_blank"
														rel="noopener noreferrer"
														class="ml-1 text-xs underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--fg)]"
													>
														source
													</a>
												{/if}
											</span>
										</li>
									{/each}
									{#each item.warningTrustNotes as note}
										<li class="flex items-start gap-2 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2.5 py-1.5 text-xs text-[var(--warn-fg)]">
											<span aria-hidden="true">⚠</span>
											<span>
												{note.summary}
												<a
													href={note.source_url}
													target="_blank"
													rel="noopener noreferrer"
													class="ml-1 underline"
												>
													evidence
												</a>
											</span>
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					</div>

					<!-- Action Bar -->
					<div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
						<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
							<input
								type="checkbox"
								checked={inCompare}
								disabled={!inCompare && compareStore.isFull}
								onchange={() => compareStore.toggle(tool.slug)}
							/>
							<span>
								{inCompare
									? 'In Compare Tray'
									: compareStore.isFull
										? `Compare tray full (${MAX_COMPARE_TOOLS})`
										: 'Add to Compare'}
							</span>
						</label>

						<div class="flex items-center gap-3 text-xs font-medium">
							<a
								href={`/tools/${tool.slug}`}
								class="rounded-md border border-[var(--border)] px-3 py-1.5 hover:bg-[var(--bg-subtle)]"
							>
								Full Profile →
							</a>
							<a
								href={tool.website_url}
								target="_blank"
								rel="noopener noreferrer"
								class="text-[var(--fg-muted)] hover:text-[var(--fg)] hover:underline"
							>
								Website ↗
							</a>
						</div>
					</div>
				</li>
			{/each}
		</ol>
	{/if}
</div>
