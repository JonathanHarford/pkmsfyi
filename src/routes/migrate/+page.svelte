<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import SupportBadge from '$lib/components/SupportBadge.svelte';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
	import {
		computeMigrationPaths,
		formatDisplayName,
		QUALITY_META,
		type MigrationQuality
	} from '$lib/engine/migration';
	import { getActivityRank } from '$lib/engine/scoring';
	import { MAINTENANCE_LABELS, type MaintenanceStatus } from '$lib/schema/tool';

	let sourceSlug = $state<string>('notion');
	let search = $state('');
	let filterQuality = $state<MigrationQuality | 'all'>('all');
	let filterActivity = $state<MaintenanceStatus | 'all'>('all');
	let sortCol = $state<'quality' | 'name' | 'activity' | 'lock_in'>('quality');
	let sortDir = $state<'asc' | 'desc'>('desc');

	onMount(() => {
		const from = page.url.searchParams.get('from');
		if (from && getToolBySlug(from)) {
			sourceSlug = from;
		}
	});

	function selectSource(slug: string) {
		sourceSlug = slug;
		if (browser) {
			goto(`/migrate?from=${encodeURIComponent(slug)}`, {
				replaceState: true,
				keepFocus: true,
				noScroll: true
			});
		}
	}

	const sourceTool = $derived(getToolBySlug(sourceSlug) ?? ALL_TOOLS[0]);
	const allPaths = $derived(computeMigrationPaths(sourceTool, ALL_TOOLS));

	const qualityCounts = $derived.by(() => {
		const counts = { direct: 0, clean: 0, partial: 0, manual_only: 0 };
		for (const p of allPaths) counts[p.quality]++;
		return counts;
	});

	const lockInRank = { low: 1, medium: 2, high: 3 } as const;

	const filteredSorted = $derived.by(() => {
		const q = search.trim().toLowerCase();
		const list = allPaths.filter((p) => {
			if (q && !`${p.target.name} ${p.summary} ${p.allMatchedFormats.join(' ')}`.toLowerCase().includes(q)) {
				return false;
			}
			if (filterQuality !== 'all' && p.quality !== filterQuality) return false;
			if (filterActivity !== 'all' && p.target.health.maintenance_status !== filterActivity) {
				return false;
			}
			return true;
		});

		const mult = sortDir === 'asc' ? 1 : -1;
		return [...list].sort((a, b) => {
			let cmp = 0;
			if (sortCol === 'quality') {
				cmp = QUALITY_META[a.quality].rank - QUALITY_META[b.quality].rank;
			} else if (sortCol === 'name') {
				cmp = a.target.name.localeCompare(b.target.name);
			} else if (sortCol === 'activity') {
				cmp =
					getActivityRank(a.target.health.maintenance_status) -
					getActivityRank(b.target.health.maintenance_status);
			} else if (sortCol === 'lock_in') {
				cmp =
					lockInRank[a.target.migration.lock_in_risk] -
					lockInRank[b.target.migration.lock_in_risk];
			}
			if (cmp !== 0) return cmp * mult;
			return a.target.name.localeCompare(b.target.name);
		});
	});

	function toggleSort(col: typeof sortCol) {
		if (sortCol === col) {
			sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		} else {
			sortCol = col;
			sortDir = col === 'name' || col === 'lock_in' ? 'asc' : 'desc';
		}
	}

	function sortIndicator(col: typeof sortCol): string {
		if (sortCol !== col) return '↕';
		return sortDir === 'asc' ? '↑' : '↓';
	}

	const qualityBadgeClasses: Record<MigrationQuality, string> = {
		direct: 'border-[var(--pos-border)] bg-[var(--pos-bg)] text-[var(--pos-fg)]',
		clean: 'border-[var(--selfhost-border)] bg-[var(--selfhost-bg)] text-[var(--selfhost-fg)]',
		partial: 'border-[var(--paid-border)] bg-[var(--paid-bg)] text-[var(--paid-fg)]',
		manual_only: 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-subtle)]'
	};

	const quickSources = ['notion', 'obsidian', 'roam-research', 'bear', 'trello', 'asana', 'coda'];
</script>

<svelte:head>
	<title>Migration Matrix — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Migration Matrix</h1>
		<p class="mt-1 text-sm text-[var(--fg-muted)]">
			Leaving your current PKM? Pick what you use today to see which tools offer direct importers,
			clean plain-text transfers, or only lossy/manual exports.
		</p>
	</div>

	<!-- Source Tool Picker -->
	<section class="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
		<div class="flex flex-wrap items-center gap-3">
			<label for="source-tool-select" class="text-sm font-semibold">
				I am currently using:
			</label>
			<select
				id="source-tool-select"
				value={sourceTool.slug}
				onchange={(e) => selectSource((e.currentTarget as HTMLSelectElement).value)}
				class="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm font-medium"
			>
				{#each ALL_TOOLS as t}
					<option value={t.slug}>{t.name}</option>
				{/each}
			</select>

			<div class="flex flex-wrap items-center gap-1.5 text-xs">
				<span class="text-[var(--fg-subtle)]">Popular:</span>
				{#each quickSources as slug}
					{@const t = getToolBySlug(slug)}
					{#if t}
						<button
							type="button"
							onclick={() => selectSource(t.slug)}
							class={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium transition ${
								sourceTool.slug === t.slug
									? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
									: 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
							}`}
						>
							<ToolIcon slug={t.slug} name={t.name} size="sm" />
							{t.name}
						</button>
					{/if}
				{/each}
			</div>
		</div>

		<!-- Source Export Capabilities Summary -->
		<div class="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-4 text-xs">
			<div class="flex flex-wrap items-center gap-3">
				<ToolIcon slug={sourceTool.slug} name={sourceTool.name} size="lg" />
				<div>
					<div class="flex items-center gap-2">
						<a href={`/tools/${sourceTool.slug}`} class="text-sm font-semibold hover:text-[var(--accent)] hover:underline">
							{sourceTool.name}
						</a>
						<span class="rounded bg-[var(--bg-subtle)] px-2 py-0.5 capitalize text-[var(--fg-muted)]">
							{sourceTool.migration.lock_in_risk} lock-in risk
						</span>
						<SupportBadge status={sourceTool.plain_text_export} compact />
						<span class="text-[var(--fg-subtle)]">plain-text export</span>
					</div>
					<div class="mt-1 flex flex-wrap items-center gap-1.5">
						<span class="text-[var(--fg-subtle)]">Exports:</span>
						{#each sourceTool.migration.export_formats as fmt}
							<span class="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px]">
								{formatDisplayName(fmt)}
							</span>
						{/each}
					</div>
				</div>
			</div>

			<div class="flex flex-wrap gap-2 font-mono text-[11px]">
				<span class="rounded-md border border-[var(--pos-border)] bg-[var(--pos-bg)] px-2 py-1 text-[var(--pos-fg)]">
					{qualityCounts.direct} direct
				</span>
				<span class="rounded-md border border-[var(--selfhost-border)] bg-[var(--selfhost-bg)] px-2 py-1 text-[var(--selfhost-fg)]">
					{qualityCounts.clean} clean plain-text
				</span>
				<span class="rounded-md border border-[var(--paid-border)] bg-[var(--paid-bg)] px-2 py-1 text-[var(--paid-fg)]">
					{qualityCounts.partial} partial
				</span>
				<span class="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-1 text-[var(--fg-subtle)]">
					{qualityCounts.manual_only} manual
				</span>
			</div>
		</div>
	</section>

	<!-- Filter Toolbar -->
	<div class="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
		<input
			type="search"
			bind:value={search}
			placeholder="Filter destination tools or formats…"
			aria-label="Filter destination tools"
			class="min-w-[200px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none"
		/>

		<select
			bind:value={filterQuality}
			aria-label="Filter by migration quality"
			class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium"
		>
			<option value="all">Migration Path: All</option>
			<option value="direct">Direct Importer</option>
			<option value="clean">Clean Plain-Text</option>
			<option value="partial">Partial / Structured</option>
			<option value="manual_only">Manual / Lossy</option>
		</select>

		<select
			bind:value={filterActivity}
			aria-label="Filter by activity"
			class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium"
		>
			<option value="all">Activity: All</option>
			{#each Object.entries(MAINTENANCE_LABELS) as [k, label]}
				<option value={k}>{label}</option>
			{/each}
		</select>

		<span class="ml-auto font-mono text-xs text-[var(--fg-muted)]">
			{filteredSorted.length}/{allPaths.length} destinations
		</span>
	</div>

	<!-- Migration Datatable -->
	<div class="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
		<table class="w-full min-w-[820px] border-collapse text-left text-xs">
			<thead class="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
				<tr>
					<th class="px-4 py-3 font-semibold">
						<button type="button" onclick={() => toggleSort('name')} class="inline-flex items-center gap-1 hover:text-[var(--fg)]">
							Destination Tool <span class="font-mono text-[10px]">{sortIndicator('name')}</span>
						</button>
					</th>
					<th class="px-4 py-3 font-semibold">
						<button type="button" onclick={() => toggleSort('quality')} class="inline-flex items-center gap-1 hover:text-[var(--fg)]">
							Migration Path <span class="font-mono text-[10px]">{sortIndicator('quality')}</span>
						</button>
					</th>
					<th class="px-4 py-3 font-semibold">Overlapping Formats & Notes</th>
					<th class="px-4 py-3 font-semibold">
						<button type="button" onclick={() => toggleSort('activity')} class="inline-flex items-center gap-1 hover:text-[var(--fg)]">
							Activity <span class="font-mono text-[10px]">{sortIndicator('activity')}</span>
						</button>
					</th>
					<th class="px-4 py-3 font-semibold">
						<button type="button" onclick={() => toggleSort('lock_in')} class="inline-flex items-center gap-1 hover:text-[var(--fg)]">
							Target Lock-in <span class="font-mono text-[10px]">{sortIndicator('lock_in')}</span>
						</button>
					</th>
					<th class="px-4 py-3 text-right font-semibold">Actions</th>
				</tr>
			</thead>

			<tbody class="divide-y divide-[var(--border)]">
				{#each filteredSorted as path}
					<tr class="hover:bg-[var(--surface-hover)]">
						<td class="px-4 py-3">
							<div class="flex items-center gap-2.5">
								<ToolIcon slug={path.target.slug} name={path.target.name} size="md" />
								<div>
									<a
										href={`/tools/${path.target.slug}`}
										class="text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)] hover:underline"
									>
										{path.target.name}
									</a>
									<p class="line-clamp-1 max-w-xs text-[11px] text-[var(--fg-muted)]">
										{path.target.tagline}
									</p>
								</div>
							</div>
						</td>

						<td class="px-4 py-3">
							<span class={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${qualityBadgeClasses[path.quality]}`}>
								{QUALITY_META[path.quality].label}
							</span>
						</td>

						<td class="px-4 py-3">
							<p class="text-[var(--fg)]">{path.summary}</p>
							{#if path.allMatchedFormats.length > 0}
								<div class="mt-1 flex flex-wrap gap-1">
									{#each path.allMatchedFormats as fmt}
										<span class="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
											{formatDisplayName(fmt)}
										</span>
									{/each}
								</div>
							{/if}
						</td>

						<td class="px-4 py-3">
							<HealthBadge status={path.target.health.maintenance_status} />
						</td>

						<td class="px-4 py-3 capitalize">
							<span
								class={path.target.migration.lock_in_risk === 'low'
									? 'font-medium text-[var(--pos-fg)]'
									: path.target.migration.lock_in_risk === 'high'
										? 'font-medium text-[var(--warn-fg)]'
										: 'text-[var(--fg-muted)]'}
							>
								{path.target.migration.lock_in_risk}
							</span>
						</td>

						<td class="px-4 py-3 text-right">
							<a
								href={`/compare?tools=${sourceTool.slug},${path.target.slug}`}
								class="inline-flex rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
							>
								Compare →
							</a>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
