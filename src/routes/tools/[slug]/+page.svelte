<script lang="ts">
	import { isReviewOlderThanMonths } from '$lib/automation/reviews';
	import RepoIcon from '$lib/components/RepoIcon.svelte';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import ToolSpecMatrix from '$lib/components/ToolSpecMatrix.svelte';
	import { buildFlagIssueUrl, buildSubmitReviewUrl } from '$lib/data/tools';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const tool = $derived(data.tool);
</script>

<svelte:head>
	<title>{tool.name} — pkms.fyi</title>
	<meta name="description" content={tool.tagline} />
</svelte:head>

<div class="mx-auto max-w-4xl space-y-6">
	<!-- Header -->
	<header class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
		<div class="max-w-2xl space-y-2">
			<div class="flex flex-wrap items-center gap-3">
				<ToolIcon slug={tool.slug} name={tool.name} size="lg" />
				<h1 class="text-3xl font-semibold tracking-tight">{tool.name}</h1>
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

		<div class="flex flex-wrap items-center gap-4 pt-1 text-sm font-medium">
			<a
				href={tool.website_url}
				target="_blank"
				rel="noopener noreferrer"
				class="underline-offset-2 hover:underline"
			>
				Website ↗
			</a>

			{#if tool.repo_url}
				<a
					href={tool.repo_url}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-1.5 underline-offset-2 hover:underline"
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
					class="underline-offset-2 hover:underline"
				>
					Pricing ↗
				</a>
			{/if}
		</div>
	</header>

	<!-- Audited Trust Notes -->
	{#if tool.health.trust_notes.length > 0}
		<section class="space-y-2">
			{#each tool.health.trust_notes as note}
				<div
					class={`flex flex-wrap items-start justify-between gap-2 border-l-2 py-2 pl-4 text-sm ${
						note.severity === 'warning'
							? 'border-[var(--warn-fg)] text-[var(--warn-fg)]'
							: 'border-[var(--border-strong)] text-[var(--fg-muted)]'
					}`}
				>
					<div class="space-y-0.5">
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

	<!-- Specification Matrix -->
	<section class="space-y-2">
		<div class="flex items-center justify-end">
			<a
				href={buildFlagIssueUrl({ slug: tool.slug, toolName: tool.name })}
				target="_blank"
				rel="noopener noreferrer"
				class="text-xs font-medium text-[var(--fg-muted)] underline-offset-2 hover:underline"
			>
				Flag outdated info ↗
			</a>
		</div>
		<ToolSpecMatrix tools={[tool]} showToolHeaders={false} showFlagLinks={true} />
	</section>

	<!-- Recent Reviews -->
	<section class="space-y-3 pt-2">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-base font-semibold">Recent Reviews</h2>
			<a
				href={buildSubmitReviewUrl(tool.slug, tool.name)}
				target="_blank"
				rel="noopener noreferrer"
				class="text-xs font-medium text-[var(--fg-muted)] underline-offset-2 hover:underline"
			>
				+ Submit a review ↗
			</a>
		</div>

		{#if tool.reviews && tool.reviews.length > 0}
			{@const sortedReviews = [...tool.reviews].sort((a, b) => b.date.localeCompare(a.date))}
			<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
				{#each sortedReviews as review}
					{@const older = isReviewOlderThanMonths(review.date, 18)}
					<li class="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm">
						<div>
							<a
								href={review.url}
								target="_blank"
								rel="noopener noreferrer"
								class="font-medium underline-offset-2 hover:underline"
							>
								{review.title} ↗
							</a>
							<span class="ml-2 text-xs text-[var(--fg-muted)]">{review.source}</span>
							{#if older}
								<span class="ml-2 text-xs text-[var(--fg-subtle)]">(older review)</span>
							{/if}
						</div>
						<time datetime={review.date} class="font-mono text-xs text-[var(--fg-subtle)]">
							{review.date}
						</time>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="text-sm text-[var(--fg-muted)]">
				No curated reviews linked yet. Know a recent, independent write-up or video review for {tool.name}?
				Submit the link and publication date above.
			</p>
		{/if}
	</section>
</div>
