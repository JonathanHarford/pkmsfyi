<script lang="ts">
	import CriterionIcon from '$lib/components/CriterionIcon.svelte';
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import RepoIcon from '$lib/components/RepoIcon.svelte';
	import SupportBadge from '$lib/components/SupportBadge.svelte';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import { isReviewOlderThanMonths } from '$lib/automation/reviews';
	import { buildFlagIssueUrl, buildSubmitReviewUrl } from '$lib/data/tools';
	import { isSelfHostable } from '$lib/engine/scoring';
	import {
		CATEGORY_LABELS,
		ENCRYPTION_LABELS,
		FEATURE_KEYS,
		FEATURE_LABELS,
		LICENSE_LABELS,
		MENTAL_MODEL_LABELS,
		PLATFORM_LABELS,
		PRICING_LABELS,
		SUPPORT_LEVEL_META,
		type FeatureKey
	} from '$lib/schema/tool';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const tool = $derived(data.tool);
	const inCompare = $derived(compareStore.has(tool.slug));

	const groups: Array<'Authoring' | 'Views' | 'Storage & Sync' | 'Collaboration & AI'> = [
		'Authoring',
		'Views',
		'Storage & Sync',
		'Collaboration & AI'
	];

	function featuresInGroup(group: (typeof groups)[number]): FeatureKey[] {
		return FEATURE_KEYS.filter((k) => FEATURE_LABELS[k].group === group);
	}
</script>

<svelte:head>
	<title>{tool.name} — pkms.fyi</title>
	<meta name="description" content={tool.tagline} />
</svelte:head>

<div class="space-y-8">
	<nav aria-label="Breadcrumb" class="text-xs text-[var(--fg-muted)]">
		<a href="/tools" class="hover:text-[var(--fg)] hover:underline">Directory</a>
		<span class="mx-1.5">/</span>
		<span class="text-[var(--fg)]">{tool.name}</span>
	</nav>

	<!-- Header -->
	<header class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
		<div class="max-w-2xl space-y-2">
			<div class="flex flex-wrap items-center gap-3">
				<ToolIcon slug={tool.slug} name={tool.name} size="lg" />
				<h1 class="text-3xl font-semibold tracking-tight">{tool.name}</h1>
				<HealthBadge status={tool.health.maintenance_status} />
			</div>
			<p class="text-base text-[var(--fg-muted)]">{tool.tagline}</p>
			<div class="flex flex-wrap items-center gap-3 pt-1 text-xs text-[var(--fg-subtle)]">
				<span>Verified {tool.health.last_verified_date}</span>
				{#if tool.health.last_release_date}
					<span>·</span>
					<span>Last release {tool.health.last_release_date}</span>
				{/if}
				{#if tool.health.maintenance_status === 'active' && (tool.health.commits_6m !== undefined || tool.health.releases_6m !== undefined)}
					<span>·</span>
					<span class="font-mono">
						{#if tool.health.commits_6m !== undefined}{tool.health.commits_6m} commits{/if}{#if tool.health.commits_6m !== undefined && tool.health.releases_6m !== undefined}, {/if}{#if tool.health.releases_6m !== undefined}{tool.health.releases_6m} {tool.health.releases_6m === 1 ? 'release' : 'releases'}{/if} in last 6m
					</span>
				{/if}
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				disabled={!inCompare && compareStore.isFull}
				onclick={() => compareStore.toggle(tool.slug)}
				class={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
					inCompare
						? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
						: 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] disabled:opacity-50'
				}`}
			>
				{inCompare
					? '✓ In Compare Tray'
					: compareStore.isFull
						? `Compare Full (${MAX_COMPARE_TOOLS})`
						: '+ Add to Compare'}
			</button>

			<a
				href={tool.website_url}
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-lg bg-[var(--fg)] px-4 py-2 text-sm font-medium text-[var(--bg)] hover:opacity-90"
			>
				Visit Website ↗
			</a>

			{#if tool.repo_url}
				<a
					href={tool.repo_url}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-hover)]"
				>
					<RepoIcon repoUrl={tool.repo_url} class="h-4 w-4 shrink-0" />
					Source Repo ↗
				</a>
			{/if}

			{#if tool.pricing_url}
				<a
					href={tool.pricing_url}
					target="_blank"
					rel="noopener noreferrer"
					class="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-hover)]"
				>
					Pricing ↗
				</a>
			{/if}
		</div>
	</header>

	<!-- Trust & Governance Notes -->
	{#if tool.health.trust_notes.length > 0}
		<section class="space-y-2.5">
			<h2 class="text-sm font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
				Audited Notes & Caveats
			</h2>
			{#each tool.health.trust_notes as note}
				<div
					class={`flex flex-wrap items-start justify-between gap-2 rounded-xl border p-4 text-sm ${
						note.severity === 'warning'
							? 'border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-fg)]'
							: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]'
					}`}
				>
					<div class="space-y-1">
						<p>{note.summary}</p>
						<p class="font-mono text-xs opacity-75">Logged {note.date}</p>
					</div>
					<a
						href={note.source_url}
						target="_blank"
						rel="noopener noreferrer"
						class="text-xs font-medium underline underline-offset-2"
					>
						Primary source ↗
					</a>
				</div>
			{/each}
		</section>
	{/if}

	<!-- Quick Facts -->
	<section class="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-2 lg:grid-cols-4">
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Category</div>
			<div class="mt-0.5 text-sm font-medium">{CATEGORY_LABELS[tool.primary_category]}</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Mental Models</div>
			<div class="mt-0.5 text-sm font-medium">
				{tool.mental_models.map((m) => MENTAL_MODEL_LABELS[m]).join(', ')}
			</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Pricing Model</div>
			<div class="mt-0.5 text-sm font-medium">{PRICING_LABELS[tool.pricing_model]}</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">License</div>
			<div class="mt-0.5 text-sm font-medium">{LICENSE_LABELS[tool.license_type]}</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Platforms</div>
			<div class="mt-0.5 text-sm font-medium">
				{tool.platforms.map((p) => PLATFORM_LABELS[p]).join(', ')}
			</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Works Offline</div>
			<div class="mt-0.5 text-sm font-medium">{tool.offline_first ? 'Yes' : 'No'}</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Can Be Self-Hosted</div>
			<div class="mt-0.5 text-sm font-medium">{isSelfHostable(tool) ? 'Yes' : 'No'}</div>
		</div>
		<div>
			<div class="text-xs text-[var(--fg-subtle)]">Encryption</div>
			<div class="mt-0.5 text-sm font-medium">{ENCRYPTION_LABELS[tool.encryption]}</div>
		</div>
	</section>

	<!-- Granular Features -->
	<section class="space-y-6">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-lg font-semibold">Granular Feature Matrix</h2>
			<a
				href={buildFlagIssueUrl({ slug: tool.slug, toolName: tool.name })}
				target="_blank"
				rel="noopener noreferrer"
				class="text-xs font-medium text-[var(--fg-muted)] underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--fg)]"
			>
				Flag outdated info on GitHub ↗
			</a>
		</div>

		<div class="grid gap-5 lg:grid-cols-2">
			{#each groups as group}
				<div class="rounded-xl border border-[var(--border)] bg-[var(--surface)]">
					<div class="border-b border-[var(--border)] bg-[var(--bg-subtle)]/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
						{group}
					</div>
					<dl class="divide-y divide-[var(--border)]">
						{#each featuresInGroup(group) as key}
							{@const entry = tool.features[key]}
							<div class="flex items-start justify-between gap-4 px-4 py-3">
								<dt class="flex items-start gap-2.5 text-sm font-medium">
									<CriterionIcon name={key} class="mt-0.5 h-5 w-5 shrink-0 text-[var(--fg-muted)]" />
									<span>
										{FEATURE_LABELS[key].label}
										<a
											href={buildFlagIssueUrl({
												slug: tool.slug,
												toolName: tool.name,
												field: `features.${key}`,
												currentValue: SUPPORT_LEVEL_META[entry.status].label
											})}
											target="_blank"
											rel="noopener noreferrer"
											class="ml-1.5 text-[11px] font-normal text-[var(--fg-subtle)] opacity-60 hover:opacity-100 hover:underline"
											title="Flag outdated info for this field"
										>
											flag
										</a>
									</span>
								</dt>
								<dd class="max-w-[55%] text-right">
									<SupportBadge status={entry.status} note={entry.note} sourceUrl={entry.source_url} />
								</dd>
							</div>
						{/each}
					</dl>
				</div>
			{/each}
		</div>
	</section>

	<!-- Migration & Lock-in -->
	<section class="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
		<h2 class="text-base font-semibold">Portability & Lock-in</h2>
		<div class="mt-4 grid gap-4 sm:grid-cols-3">
			<div>
				<div class="text-xs text-[var(--fg-subtle)]">Lock-in Assessment</div>
				<div class="mt-1 text-sm font-semibold capitalize">{tool.migration.lock_in_risk} risk</div>
				<div class="mt-1">
					<SupportBadge status={tool.plain_text_export} compact />
					<span class="ml-1 text-xs text-[var(--fg-muted)]">plain-text export</span>
				</div>
			</div>
			<div>
				<div class="text-xs text-[var(--fg-subtle)]">Import Formats</div>
				<div class="mt-1.5 flex flex-wrap gap-1.5">
					{#each tool.migration.import_formats as fmt}
						<span class="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs">{fmt}</span>
					{/each}
				</div>
			</div>
			<div>
				<div class="text-xs text-[var(--fg-subtle)]">Export Formats</div>
				<div class="mt-1.5 flex flex-wrap gap-1.5">
					{#each tool.migration.export_formats as fmt}
						<span class="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs">{fmt}</span>
					{/each}
				</div>
			</div>
		</div>
	</section>

	<!-- Recent Reviews -->
	<section class="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-base font-semibold">Recent Reviews</h2>
			<a
				href={buildSubmitReviewUrl(tool.slug, tool.name)}
				target="_blank"
				rel="noopener noreferrer"
				class="text-xs font-medium text-[var(--accent)] hover:underline"
			>
				+ Submit a review ↗
			</a>
		</div>

		{#if tool.reviews && tool.reviews.length > 0}
			{@const sortedReviews = [...tool.reviews].sort((a, b) => b.date.localeCompare(a.date))}
			<ul class="mt-3 divide-y divide-[var(--border)]">
				{#each sortedReviews as review}
					{@const older = isReviewOlderThanMonths(review.date, 18)}
					<li class="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm">
						<div>
							<a
								href={review.url}
								target="_blank"
								rel="noopener noreferrer"
								class="font-medium hover:text-[var(--accent)] hover:underline"
							>
								{review.title} ↗
							</a>
							<span class="ml-2 text-xs text-[var(--fg-muted)]">{review.source}</span>
							{#if older}
								<span class="ml-1.5 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--fg-subtle)]">
									Older review
								</span>
							{/if}
						</div>
						<time datetime={review.date} class="font-mono text-xs text-[var(--fg-subtle)]">
							{review.date}
						</time>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="mt-2 text-sm text-[var(--fg-muted)]">
				No curated reviews linked yet. Know a recent, independent write-up or video review for {tool.name}?
				Submit the link and publication date above.
			</p>
		{/if}
	</section>
</div>
