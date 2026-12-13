<script lang="ts">
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import RepoIcon from '$lib/components/RepoIcon.svelte';
	import SupportBadge from '$lib/components/SupportBadge.svelte';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import {
		getActivityRank,
		isSelfHostable,
		type ScoredTool
	} from '$lib/engine/scoring';
	import {
		FEATURE_LABELS,
		PLATFORM_LABELS,
		PRICING_LABELS,
		type FeatureKey,
		type LicenseType,
		type PKMTool,
		type SupportLevel
	} from '$lib/schema/tool';
	import { compareStore } from '$lib/stores/compare.svelte';

	export interface TableRow {
		tool: PKMTool;
		scored?: ScoredTool;
	}

	interface Props {
		rows: TableRow[];
		showMatch?: boolean;
		allowCompare?: boolean;
		highlightFeatures?: FeatureKey[];
	}

	let {
		rows,
		showMatch = false,
		allowCompare = true,
		highlightFeatures = []
	}: Props = $props();

	type SortColumn =
		| 'score'
		| 'name'
		| 'activity'
		| 'pricing'
		| 'offline'
		| 'self_host'
		| 'license'
		| `feature:${FeatureKey}`;

	let sortCol = $state<SortColumn>('name');
	let sortDir = $state<'asc' | 'desc'>('asc');

	$effect(() => {
		if (showMatch) {
			sortCol = 'score';
			sortDir = 'desc';
		}
	});

	const supportRank: Record<SupportLevel, number> = {
		native_free: 5,
		native_paid: 4,
		plugin: 3,
		self_hosted_only: 2,
		limited_buggy: 1,
		none: 0
	};
	const licenseRank: Record<LicenseType, number> = {
		open_source_osi: 3,
		source_available: 2,
		proprietary: 1
	};

	const visibleFeatureCols = $derived<FeatureKey[]>(
		highlightFeatures.length > 0
			? highlightFeatures.slice(0, 4)
			: ['plain_text_syntax', 'cross_device_sync']
	);

	function toggleSort(col: SortColumn) {
		if (sortCol === col) {
			sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		} else {
			sortCol = col;
			sortDir = col === 'name' ? 'asc' : 'desc';
		}
	}

	const sortedRows = $derived.by(() => {
		const mult = sortDir === 'asc' ? 1 : -1;

		return [...rows].sort((a, b) => {
			let cmp = 0;
			if (sortCol === 'score') {
				cmp = (a.scored?.score ?? 0) - (b.scored?.score ?? 0);
			} else if (sortCol === 'name') {
				cmp = a.tool.name.localeCompare(b.tool.name);
			} else if (sortCol === 'activity') {
				cmp =
					getActivityRank(a.tool.health.maintenance_status) -
					getActivityRank(b.tool.health.maintenance_status);
				if (cmp === 0) {
					const da = a.tool.health.last_release_date ?? '0000-00-00';
					const db = b.tool.health.last_release_date ?? '0000-00-00';
					cmp = da.localeCompare(db);
				}
			} else if (sortCol === 'pricing') {
				cmp = PRICING_LABELS[a.tool.pricing_model].localeCompare(
					PRICING_LABELS[b.tool.pricing_model]
				);
			} else if (sortCol === 'offline') {
				cmp = Number(a.tool.offline_first) - Number(b.tool.offline_first);
			} else if (sortCol === 'self_host') {
				cmp = Number(isSelfHostable(a.tool)) - Number(isSelfHostable(b.tool));
			} else if (sortCol === 'license') {
				cmp = licenseRank[a.tool.license_type] - licenseRank[b.tool.license_type];
			} else if (sortCol.startsWith('feature:')) {
				const fk = sortCol.slice('feature:'.length) as FeatureKey;
				cmp =
					supportRank[a.tool.features[fk].status] -
					supportRank[b.tool.features[fk].status];
			}

			if (cmp !== 0) return cmp * mult;
			return a.tool.name.localeCompare(b.tool.name);
		});
	});

	function sortIndicator(col: SortColumn): string {
		if (sortCol !== col) return '↕';
		return sortDir === 'asc' ? '↑' : '↓';
	}
</script>

<div class="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
	<table class="w-full min-w-[880px] border-collapse text-left text-xs">
		<thead class="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
			<tr>
				{#if allowCompare}
					<th class="w-9 px-3 py-3 text-center font-semibold" title="Select to compare">
						<span class="sr-only">Compare</span>
						Cmp
					</th>
				{/if}
				{#if showMatch}
					<th class="w-24 px-3 py-3 font-semibold">
						<button
							type="button"
							onclick={() => toggleSort('score')}
							class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
						>
							Match <span class="font-mono text-[10px]">{sortIndicator('score')}</span>
						</button>
					</th>
				{/if}
				<th class="min-w-[200px] px-3 py-3 font-semibold">
					<button
						type="button"
						onclick={() => toggleSort('name')}
						class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
					>
						Tool <span class="font-mono text-[10px]">{sortIndicator('name')}</span>
					</button>
				</th>
				<th class="px-3 py-3 font-semibold">
					<button
						type="button"
						onclick={() => toggleSort('activity')}
						class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
					>
						Activity <span class="font-mono text-[10px]">{sortIndicator('activity')}</span>
					</button>
				</th>
				<th class="px-3 py-3 font-semibold">
					<button
						type="button"
						onclick={() => toggleSort('pricing')}
						class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
					>
						Pricing <span class="font-mono text-[10px]">{sortIndicator('pricing')}</span>
					</button>
				</th>
				<th class="px-3 py-3 font-semibold">
					<button
						type="button"
						onclick={() => toggleSort('license')}
						class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
					>
						License <span class="font-mono text-[10px]">{sortIndicator('license')}</span>
					</button>
				</th>
				<th class="px-3 py-3 font-semibold">
					<button
						type="button"
						onclick={() => toggleSort('offline')}
						class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
					>
						Offline <span class="font-mono text-[10px]">{sortIndicator('offline')}</span>
					</button>
				</th>
				<th class="px-3 py-3 font-semibold">
					<button
						type="button"
						onclick={() => toggleSort('self_host')}
						class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
					>
						Self-Host <span class="font-mono text-[10px]">{sortIndicator('self_host')}</span>
					</button>
				</th>
				{#each visibleFeatureCols as fk}
					<th class="px-3 py-3 font-semibold">
						<button
							type="button"
							onclick={() => toggleSort(`feature:${fk}`)}
							class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
						>
							{FEATURE_LABELS[fk].label.split(' ')[0]}
							<span class="font-mono text-[10px]">{sortIndicator(`feature:${fk}`)}</span>
						</button>
					</th>
				{/each}
			</tr>
		</thead>

		<tbody class="divide-y divide-[var(--border)]">
			{#each sortedRows as { tool, scored }}
				{@const inCompare = compareStore.has(tool.slug)}
				{@const selfHost = isSelfHostable(tool)}
				{@const caveatCount = (scored?.caveats.length ?? 0) + (scored?.warningTrustNotes.length ?? 0)}

				<tr class="transition hover:bg-[var(--surface-hover)]">
					{#if allowCompare}
						<td class="px-3 py-3 text-center">
							<input
								type="checkbox"
								aria-label={`Compare ${tool.name}`}
								checked={inCompare}
								disabled={!inCompare && compareStore.isFull}
								onchange={() => compareStore.toggle(tool.slug)}
							/>
						</td>
					{/if}

					{#if showMatch && scored}
						<td class="px-3 py-3">
							<div class="flex flex-col items-start gap-0.5">
								<span
									class={`rounded border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
										scored.score >= 80
											? 'border-[var(--pos-border)] bg-[var(--pos-bg)] text-[var(--pos-fg)]'
											: scored.score >= 60
												? 'border-[var(--paid-border)] bg-[var(--paid-bg)] text-[var(--paid-fg)]'
												: 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]'
									}`}
								>
									{scored.score}%
								</span>
								{#if caveatCount > 0}
									<a
										href={`/tools/${tool.slug}`}
										class="text-[10px] font-medium text-[var(--paid-fg)] hover:underline"
									>
										{caveatCount} {caveatCount === 1 ? 'caveat' : 'caveats'}
									</a>
								{/if}
							</div>
						</td>
					{/if}

					<td class="px-3 py-3">
						<div class="flex items-start gap-2.5">
							<div class="mt-0.5">
								<ToolIcon slug={tool.slug} name={tool.name} size="md" />
							</div>
							<div class="flex flex-col gap-0.5">
								<div class="flex items-center gap-2">
									<a
										href={`/tools/${tool.slug}`}
										class="text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)] hover:underline"
									>
										{tool.name}
									</a>
									<a
										href={tool.website_url}
										target="_blank"
										rel="noopener noreferrer"
										class="text-[11px] text-[var(--fg-subtle)] hover:text-[var(--fg)]"
										title={`Visit ${tool.name} website`}
									>
										↗
									</a>
								</div>
								<p class="line-clamp-1 max-w-xs text-[11px] text-[var(--fg-muted)]">
									{tool.tagline}
								</p>
								<div class="text-[10px] text-[var(--fg-subtle)]">
									{tool.platforms.map((p) => PLATFORM_LABELS[p]).join(' · ')}
								</div>
							</div>
						</div>
					</td>

					<td class="px-3 py-3">
						<div class="flex flex-col items-start gap-1">
							<HealthBadge status={tool.health.maintenance_status} />
							{#if tool.health.maintenance_status === 'active' && (tool.health.commits_6m !== undefined || tool.health.releases_6m !== undefined)}
								<div class="text-[11px] leading-tight text-[var(--fg-muted)]">
									{#if tool.health.commits_6m !== undefined}
										<div><span class="font-mono font-medium text-[var(--fg)]">{tool.health.commits_6m}</span> commits</div>
									{/if}
									{#if tool.health.releases_6m !== undefined}
										<div><span class="font-mono font-medium text-[var(--fg)]">{tool.health.releases_6m}</span> {tool.health.releases_6m === 1 ? 'release' : 'releases'}</div>
									{/if}
									<div class="text-[10px] text-[var(--fg-subtle)]">in last 6m</div>
								</div>
							{:else}
								<span class="font-mono text-[10px] text-[var(--fg-subtle)]">
									{#if tool.health.last_release_date}
										Rel {tool.health.last_release_date.slice(0, 7)}
									{:else}
										Verified {tool.health.last_verified_date.slice(0, 7)}
									{/if}
								</span>
							{/if}
						</div>
					</td>

					<td class="px-3 py-3 text-[var(--fg-muted)]">
						{PRICING_LABELS[tool.pricing_model]}
					</td>

					<td class="px-3 py-3">
						{#if tool.repo_url}
							<a
								href={tool.repo_url}
								target="_blank"
								rel="noopener noreferrer"
								title={`Open ${tool.name} source repository`}
								class={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium transition hover:opacity-80 ${
									tool.license_type === 'open_source_osi'
										? 'border-[var(--pos-border)] bg-[var(--pos-bg)] text-[var(--pos-fg)]'
										: 'border-[var(--paid-border)] bg-[var(--paid-bg)] text-[var(--paid-fg)]'
								}`}
							>
								<RepoIcon repoUrl={tool.repo_url} class="h-3.5 w-3.5 shrink-0" />
								{tool.license_type === 'open_source_osi' ? 'OSS' : 'Source-Avail'}
							</a>
						{:else}
							<span class="inline-flex rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]">
								Proprietary
							</span>
						{/if}
					</td>

					<td class="px-3 py-3">
						<span class={tool.offline_first ? 'font-medium text-[var(--pos-fg)]' : 'text-[var(--fg-subtle)]'}>
							{tool.offline_first ? 'Yes' : 'No'}
						</span>
					</td>

					<td class="px-3 py-3">
						<span class={selfHost ? 'font-medium text-[var(--pos-fg)]' : 'text-[var(--fg-subtle)]'}>
							{selfHost ? 'Yes' : 'No'}
						</span>
					</td>

					{#each visibleFeatureCols as fk}
						<td class="px-3 py-3">
							<SupportBadge status={tool.features[fk].status} compact />
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
