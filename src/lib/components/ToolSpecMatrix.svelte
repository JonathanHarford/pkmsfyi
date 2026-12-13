<script lang="ts">
	import CriterionIcon from '$lib/components/CriterionIcon.svelte';
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import RepoIcon from '$lib/components/RepoIcon.svelte';
	import SupportBadge from '$lib/components/SupportBadge.svelte';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import { buildFlagIssueUrl } from '$lib/data/tools';
	import { isSelfHostable } from '$lib/engine/scoring';
	import {
		CATEGORY_LABELS,
		ENCRYPTION_LABELS,
		FEATURE_KEYS,
		FEATURE_LABELS,
		LICENSE_LABELS,
		PLATFORM_LABELS,
		PRICING_LABELS,
		SUPPORT_LEVEL_META,
		type FeatureKey,
		type PKMTool
	} from '$lib/schema/tool';

	interface Props {
		tools: PKMTool[];
		differencesOnly?: boolean;
		showToolHeaders?: boolean;
		showFlagLinks?: boolean;
		onRemove?: (slug: string) => void;
	}

	let {
		tools,
		differencesOnly = false,
		showToolHeaders = true,
		showFlagLinks = false,
		onRemove
	}: Props = $props();

	const isSingle = $derived(tools.length === 1);

	function allSame(values: string[]): boolean {
		if (values.length <= 1) return false;
		return values.every((v) => v === values[0]);
	}

	const overviewRows = $derived.by(() => {
		const rows: Array<{
			key: string;
			label: string;
			values: string[];
		}> = [
			{
				key: 'category',
				label: 'Category',
				values: tools.map((t) => CATEGORY_LABELS[t.primary_category])
			},
			{
				key: 'pricing',
				label: 'Pricing Model',
				values: tools.map((t) => PRICING_LABELS[t.pricing_model])
			},
			{
				key: 'license',
				label: 'License',
				values: tools.map((t) => LICENSE_LABELS[t.license_type])
			},
			{
				key: 'platforms',
				label: 'Platforms',
				values: tools.map((t) => t.platforms.map((p) => PLATFORM_LABELS[p]).join(', '))
			},
			{
				key: 'offline',
				label: 'Works Offline',
				values: tools.map((t) => (t.offline_first ? 'Yes' : 'No'))
			},
			{
				key: 'self_host',
				label: 'Can Be Self-Hosted',
				values: tools.map((t) => (isSelfHostable(t) ? 'Yes' : 'No'))
			},
			{
				key: 'encryption',
				label: 'Encryption',
				values: tools.map((t) => ENCRYPTION_LABELS[t.encryption])
			},
			{
				key: 'plain_text_export',
				label: 'Plain-Text Export',
				values: tools.map((t) => SUPPORT_LEVEL_META[t.plain_text_export].label)
			},
			{
				key: 'import_formats',
				label: 'Import Formats',
				values: tools.map((t) => t.migration.import_formats.join(', ') || 'None')
			},
			{
				key: 'export_formats',
				label: 'Export Formats',
				values: tools.map((t) => t.migration.export_formats.join(', ') || 'None')
			},
			{
				key: 'lock_in',
				label: 'Lock-in Assessment',
				values: tools.map((t) => `${t.migration.lock_in_risk} risk`)
			}
		];

		return differencesOnly && tools.length >= 2
			? rows.filter((r) => !allSame(r.values))
			: rows;
	});

	const featureGroups: Array<'Authoring' | 'Views' | 'Storage & Sync' | 'Collaboration & AI'> = [
		'Authoring',
		'Views',
		'Storage & Sync',
		'Collaboration & AI'
	];

	function visibleKeysForGroup(group: (typeof featureGroups)[number]): FeatureKey[] {
		const keys = FEATURE_KEYS.filter((k) => FEATURE_LABELS[k].group === group);
		if (!differencesOnly || tools.length < 2) return keys;
		return keys.filter((key) => !allSame(tools.map((t) => t.features[key].status)));
	}
</script>

<div class="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
	<table class={`w-full border-collapse text-left text-xs ${isSingle ? '' : 'min-w-[640px]'}`}>
		{#if showToolHeaders}
			<thead class="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
				<tr>
					<th class="w-56 px-4 py-4 font-semibold text-[var(--fg-muted)]">Attribute</th>
					{#each tools as tool}
						<th class="px-4 py-4 align-top">
							<div class="flex items-start justify-between gap-2">
								<div class="flex items-start gap-3">
									<ToolIcon slug={tool.slug} name={tool.name} size="md" />
									<div>
										<a
											href={`/tools/${tool.slug}`}
											class="text-base font-semibold text-[var(--fg)] hover:text-[var(--accent)] hover:underline"
										>
											{tool.name}
										</a>
										<div class="mt-1 flex flex-wrap items-center gap-2">
											<HealthBadge status={tool.health.maintenance_status} />
											{#if tool.health.maintenance_status === 'active' && (tool.health.commits_6m !== undefined || tool.health.releases_6m !== undefined)}
												<span class="font-mono text-[10px] font-normal text-[var(--fg-subtle)]">
													{#if tool.health.commits_6m !== undefined}{tool.health.commits_6m} commits{/if}{#if tool.health.commits_6m !== undefined && tool.health.releases_6m !== undefined}, {/if}{#if tool.health.releases_6m !== undefined}{tool.health.releases_6m} {tool.health.releases_6m === 1 ? 'release' : 'releases'}{/if} (6m)
												</span>
											{/if}
										</div>
									</div>
								</div>
								{#if onRemove}
									<button
										type="button"
										onclick={() => onRemove(tool.slug)}
										aria-label={`Remove ${tool.name}`}
										class="rounded px-1.5 py-0.5 text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
									>
										×
									</button>
								{/if}
							</div>
						</th>
					{/each}
				</tr>
			</thead>
		{/if}

		<tbody class="divide-y divide-[var(--border)]">
			{#if overviewRows.length > 0}
				<tr class="bg-[var(--bg-subtle)]/60">
					<td
						colspan={tools.length + 1}
						class="px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]"
					>
						Overview & Ownership
					</td>
				</tr>
				{#each overviewRows as row}
					<tr class="hover:bg-[var(--surface-hover)]/60">
						<th scope="row" class="w-56 px-4 py-3 font-medium text-[var(--fg-muted)]">
							{row.label}
						</th>
						{#each tools as tool, i}
							<td class="px-4 py-3">
								{#if row.key === 'license' && tool.repo_url}
									<a
										href={tool.repo_url}
										target="_blank"
										rel="noopener noreferrer"
										class={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium transition hover:opacity-80 ${
											tool.license_type === 'open_source_osi'
												? 'border-[var(--pos-border)] bg-[var(--pos-bg)] text-[var(--pos-fg)]'
												: 'border-[var(--paid-border)] bg-[var(--paid-bg)] text-[var(--paid-fg)]'
										}`}
									>
										<RepoIcon repoUrl={tool.repo_url} class="h-3.5 w-3.5 shrink-0" />
										{row.values[i]}
									</a>
								{:else if row.key === 'plain_text_export'}
									<SupportBadge status={tool.plain_text_export} compact />
								{:else if row.key === 'import_formats' || row.key === 'export_formats'}
									{@const fmts = row.key === 'import_formats' ? tool.migration.import_formats : tool.migration.export_formats}
									<div class="flex flex-wrap gap-1">
										{#each fmts as fmt}
											<span class="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px]">
												{fmt}
											</span>
										{/each}
									</div>
								{:else if row.key === 'lock_in'}
									<span class="capitalize">{row.values[i]}</span>
								{:else}
									{row.values[i]}
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			{/if}

			{#each featureGroups as group}
				{@const keys = visibleKeysForGroup(group)}
				{#if keys.length > 0}
					<tr class="bg-[var(--bg-subtle)]/60">
						<td
							colspan={tools.length + 1}
							class="px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]"
						>
							{group}
						</td>
					</tr>

					{#each keys as key}
						<tr class="hover:bg-[var(--surface-hover)]/60">
							<th scope="row" class="w-56 px-4 py-3 align-top font-medium text-[var(--fg-muted)]">
								<span class="inline-flex items-center gap-2.5">
									<CriterionIcon name={key} class="h-5 w-5 shrink-0 text-[var(--fg-subtle)]" />
									<span>
										{FEATURE_LABELS[key].label}
										{#if showFlagLinks && isSingle}
											{@const singleTool = tools[0]}
											<a
												href={buildFlagIssueUrl({
													slug: singleTool.slug,
													toolName: singleTool.name,
													field: `features.${key}`,
													currentValue: SUPPORT_LEVEL_META[singleTool.features[key].status].label
												})}
												target="_blank"
												rel="noopener noreferrer"
												class="ml-1.5 text-[11px] font-normal text-[var(--fg-subtle)] opacity-60 hover:opacity-100 hover:underline"
												title="Flag outdated info for this field"
											>
												flag
											</a>
										{/if}
									</span>
								</span>
							</th>
							{#each tools as tool}
								{@const entry = tool.features[key]}
								<td class="px-4 py-3 align-top">
									<SupportBadge status={entry.status} note={entry.note} sourceUrl={entry.source_url} />
								</td>
							{/each}
						</tr>
					{/each}
				{/if}
			{/each}
		</tbody>
	</table>
</div>
