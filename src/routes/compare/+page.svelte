<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import CriterionIcon from '$lib/components/CriterionIcon.svelte';
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import SupportBadge from '$lib/components/SupportBadge.svelte';
	import ToolIcon from '$lib/components/ToolIcon.svelte';
	import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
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
		type PKMTool
	} from '$lib/schema/tool';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	let selectedSlugs = $state<string[]>([]);
	let differencesOnly = $state(false);
	let addSlug = $state('');

	onMount(() => {
		const raw = page.url.searchParams.get('tools');
		if (raw) {
			const valid = raw
				.split(',')
				.map((s) => s.trim())
				.filter((s) => Boolean(getToolBySlug(s)))
				.slice(0, MAX_COMPARE_TOOLS);
			selectedSlugs = [...new Set(valid)];
			compareStore.set(selectedSlugs);
		} else if (compareStore.slugs.length > 0) {
			selectedSlugs = [...compareStore.slugs];
			syncUrl(selectedSlugs);
		}
	});

	function syncUrl(slugs: string[]) {
		if (!browser) return;
		const qs = slugs.length > 0 ? `?tools=${slugs.join(',')}` : '';
		goto(`/compare${qs}`, { replaceState: true, keepFocus: true, noScroll: true });
	}

	function setSelection(slugs: string[]) {
		const clean = [...new Set(slugs)].slice(0, MAX_COMPARE_TOOLS);
		selectedSlugs = clean;
		compareStore.set(clean);
		syncUrl(clean);
	}

	function addTool() {
		if (!addSlug || selectedSlugs.includes(addSlug) || selectedSlugs.length >= MAX_COMPARE_TOOLS) {
			return;
		}
		setSelection([...selectedSlugs, addSlug]);
		addSlug = '';
	}

	function removeTool(slug: string) {
		setSelection(selectedSlugs.filter((s) => s !== slug));
	}

	const tools = $derived(
		selectedSlugs.map((s) => getToolBySlug(s)).filter((t): t is PKMTool => Boolean(t))
	);

	const availableToAdd = $derived(ALL_TOOLS.filter((t) => !selectedSlugs.includes(t.slug)));

	function allSame(values: string[]): boolean {
		if (values.length <= 1) return false;
		return values.every((v) => v === values[0]);
	}

	const overviewRows = $derived.by(() => {
		const rows = [
			{
				label: 'Category',
				values: tools.map((t) => CATEGORY_LABELS[t.primary_category])
			},
			{
				label: 'Mental Models',
				values: tools.map((t) => t.mental_models.map((m) => MENTAL_MODEL_LABELS[m]).join(', '))
			},
			{
				label: 'Pricing Model',
				values: tools.map((t) => PRICING_LABELS[t.pricing_model])
			},
			{
				label: 'License',
				values: tools.map((t) => LICENSE_LABELS[t.license_type])
			},
			{
				label: 'Platforms',
				values: tools.map((t) => t.platforms.map((p) => PLATFORM_LABELS[p]).join(', '))
			},
			{
				label: 'Works Offline',
				values: tools.map((t) => (t.offline_first ? 'Yes' : 'No'))
			},
			{
				label: 'Can Be Self-Hosted',
				values: tools.map((t) => (isSelfHostable(t) ? 'Yes' : 'No'))
			},
			{
				label: 'Encryption',
				values: tools.map((t) => ENCRYPTION_LABELS[t.encryption])
			},
			{
				label: 'Last Release',
				values: tools.map((t) => t.health.last_release_date ?? 'N/A')
			},
			{
				label: 'Lock-in Risk',
				values: tools.map((t) => t.migration.lock_in_risk)
			}
		];

		return differencesOnly ? rows.filter((r) => !allSame(r.values)) : rows;
	});

	const visibleFeatureKeys = $derived.by(() => {
		if (!differencesOnly || tools.length < 2) return FEATURE_KEYS;
		return FEATURE_KEYS.filter((key) => {
			const statuses = tools.map((t) => t.features[key].status);
			return !allSame(statuses);
		});
	});

	const presets = [
		{ label: 'Obsidian vs Logseq vs Anytype', slugs: ['obsidian', 'logseq', 'anytype'] },
		{ label: 'Notion vs AFFiNE vs AppFlowy', slugs: ['notion', 'affine', 'appflowy'] },
		{ label: 'Bear 2 vs Craft vs Typora', slugs: ['bear', 'craft', 'typora'] },
		{ label: 'Joplin vs TriliumNext vs Obsidian', slugs: ['joplin', 'trilium', 'obsidian'] }
	];
</script>

<svelte:head>
	<title>Compare PKM Tools — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Side-by-Side Comparison</h1>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Compare 2–{MAX_COMPARE_TOOLS} tools across privacy, pricing, health, and granular feature nuance.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			{#if tools.length >= 2}
				<label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium">
					<input type="checkbox" bind:checked={differencesOnly} />
					Show differences only
				</label>
			{/if}

			{#if selectedSlugs.length < MAX_COMPARE_TOOLS}
				<div class="flex items-center gap-1.5">
					<select
						bind:value={addSlug}
						aria-label="Add a tool to compare"
						class="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
					>
						<option value="">+ Add tool…</option>
						{#each availableToAdd as t}
							<option value={t.slug}>{t.name}</option>
						{/each}
					</select>
					<button
						type="button"
						onclick={addTool}
						disabled={!addSlug}
						class="rounded-lg bg-[var(--fg)] px-3 py-2 text-xs font-medium text-[var(--bg)] disabled:opacity-40"
					>
						Add
					</button>
				</div>
			{/if}
		</div>
	</div>

	{#if tools.length === 0}
		<section class="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
			<h2 class="text-base font-semibold">Pick 2–4 tools to compare</h2>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Choose tools from the dropdown above, from the <a href="/tools" class="text-[var(--accent)] hover:underline">Directory</a>,
				or start with a popular comparison:
			</p>
			<div class="mt-5 flex flex-wrap justify-center gap-2.5">
				{#each presets as preset}
					<button
						type="button"
						onclick={() => setSelection(preset.slugs)}
						class="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-hover)]"
					>
						{preset.label}
					</button>
				{/each}
			</div>
		</section>
	{:else}
		<div class="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
			<table class="w-full min-w-[640px] border-collapse text-left text-xs">
				<thead class="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
					<tr>
						<th class="w-48 px-4 py-4 font-semibold text-[var(--fg-muted)]">Attribute</th>
						{#each tools as tool}
							<th class="px-4 py-4 align-top">
								<div class="flex items-start justify-between gap-2">
									<div class="flex items-start gap-2.5">
										<div class="mt-0.5">
											<ToolIcon slug={tool.slug} name={tool.name} size="md" />
										</div>
										<div>
											<a
												href={`/tools/${tool.slug}`}
												class="text-base font-semibold text-[var(--fg)] hover:text-[var(--accent)] hover:underline"
											>
												{tool.name}
											</a>
											<div class="mt-1">
												<HealthBadge status={tool.health.maintenance_status} />
											</div>
										</div>
									</div>
									<button
										type="button"
										onclick={() => removeTool(tool.slug)}
										aria-label={`Remove ${tool.name}`}
										class="rounded px-1.5 py-0.5 text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
									>
										×
									</button>
								</div>
							</th>
						{/each}
					</tr>
				</thead>

				<tbody class="divide-y divide-[var(--border)]">
					{#if overviewRows.length > 0}
						<tr class="bg-[var(--bg-subtle)]/50">
							<td colspan={tools.length + 1} class="px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
								Overview & Constraints
							</td>
						</tr>
						{#each overviewRows as row}
							<tr class="hover:bg-[var(--surface-hover)]/60">
								<th scope="row" class="px-4 py-3 font-medium text-[var(--fg-muted)]">{row.label}</th>
								{#each row.values as val}
									<td class="px-4 py-3 capitalize">{val}</td>
								{/each}
							</tr>
						{/each}
					{/if}

					<tr class="bg-[var(--bg-subtle)]/50">
						<td colspan={tools.length + 1} class="px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
							Granular Features
							{#if differencesOnly}
								<span class="ml-1 font-normal normal-case">
									({visibleFeatureKeys.length} of {FEATURE_KEYS.length} differ)
								</span>
							{/if}
						</td>
					</tr>

					{#each visibleFeatureKeys as key}
						<tr class="hover:bg-[var(--surface-hover)]/60">
							<th scope="row" class="px-4 py-3 align-top font-medium text-[var(--fg-muted)]">
								<span class="inline-flex items-center gap-2">
									<CriterionIcon name={key} class="h-3.5 w-3.5 shrink-0 text-[var(--fg-subtle)]" />
									{FEATURE_LABELS[key].label}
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
				</tbody>
			</table>
		</div>
	{/if}
</div>
