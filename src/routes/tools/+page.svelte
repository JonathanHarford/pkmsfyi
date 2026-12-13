<script lang="ts">
	import HealthBadge from '$lib/components/HealthBadge.svelte';
	import SupportBadge from '$lib/components/SupportBadge.svelte';
	import { ALL_TOOLS } from '$lib/data/tools';
	import {
		CATEGORY_LABELS,
		ENCRYPTION_LABELS,
		LICENSE_LABELS,
		MAINTENANCE_LABELS,
		MENTAL_MODEL_LABELS,
		PLATFORM_LABELS,
		PRICING_LABELS,
		type LicenseType,
		type MaintenanceStatus,
		type MentalModel,
		type Platform,
		type PricingModel,
		type PrimaryCategory
	} from '$lib/schema/tool';
	import { compareStore, MAX_COMPARE_TOOLS } from '$lib/stores/compare.svelte';

	type SortKey = 'name' | 'learning_curve' | 'last_release' | 'lock_in_risk';

	let search = $state('');
	let category = $state<PrimaryCategory | 'all'>('all');
	let mentalModel = $state<MentalModel | 'all'>('all');
	let pricing = $state<PricingModel | 'all'>('all');
	let license = $state<LicenseType | 'all'>('all');
	let platform = $state<Platform | 'all'>('all');
	let maintenance = $state<MaintenanceStatus | 'all'>('all');
	let offlineOnly = $state(false);
	let localOnly = $state(false);
	let e2eeOnly = $state(false);
	let sortBy = $state<SortKey>('name');
	let viewMode = $state<'grid' | 'table'>('grid');

	const lockInOrder = { low: 1, medium: 2, high: 3 } as const;

	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		const list = ALL_TOOLS.filter((t) => {
			if (q) {
				const haystack = `${t.name} ${t.tagline} ${t.slug} ${t.primary_category}`.toLowerCase();
				if (!haystack.includes(q)) return false;
			}
			if (category !== 'all' && t.primary_category !== category) return false;
			if (mentalModel !== 'all' && !t.mental_models.includes(mentalModel)) return false;
			if (pricing !== 'all' && t.pricing_model !== pricing) return false;
			if (license !== 'all' && t.license_type !== license) return false;
			if (platform !== 'all' && !t.platforms.includes(platform)) return false;
			if (maintenance !== 'all' && t.health.maintenance_status !== maintenance) return false;
			if (offlineOnly && !t.offline_first) return false;
			if (
				localOnly &&
				t.features.local_storage.status !== 'native_free' &&
				t.features.local_storage.status !== 'self_hosted_only'
			) {
				return false;
			}
			if (e2eeOnly && t.encryption !== 'e2ee_default' && t.encryption !== 'e2ee_optional') {
				return false;
			}
			return true;
		});

		return [...list].sort((a, b) => {
			switch (sortBy) {
				case 'name':
					return a.name.localeCompare(b.name);
				case 'learning_curve':
					return a.learning_curve - b.learning_curve || a.name.localeCompare(b.name);
				case 'last_release': {
					const da = a.health.last_release_date ?? '0000-00-00';
					const db = b.health.last_release_date ?? '0000-00-00';
					return db.localeCompare(da) || a.name.localeCompare(b.name);
				}
				case 'lock_in_risk':
					return (
						lockInOrder[a.migration.lock_in_risk] - lockInOrder[b.migration.lock_in_risk] ||
						a.name.localeCompare(b.name)
					);
			}
		});
	});

	const hasActiveFilters = $derived(
		search.trim() !== '' ||
			category !== 'all' ||
			mentalModel !== 'all' ||
			pricing !== 'all' ||
			license !== 'all' ||
			platform !== 'all' ||
			maintenance !== 'all' ||
			offlineOnly ||
			localOnly ||
			e2eeOnly
	);

	function resetFilters() {
		search = '';
		category = 'all';
		mentalModel = 'all';
		pricing = 'all';
		license = 'all';
		platform = 'all';
		maintenance = 'all';
		offlineOnly = false;
		localOnly = false;
		e2eeOnly = false;
	}
</script>

<svelte:head>
	<title>PKM Directory — pkms.fyi</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">PKM Tool Directory</h1>
			<p class="mt-1 text-sm text-[var(--fg-muted)]">
				Browse, filter, and compare all {ALL_TOOLS.length} evidence-backed tools. Select up to
				{MAX_COMPARE_TOOLS} tools to diff side-by-side.
			</p>
		</div>

		<div class="flex items-center gap-2">
			<div class="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
				<button
					type="button"
					onclick={() => (viewMode = 'grid')}
					class={`rounded-md px-3 py-1.5 font-medium ${
						viewMode === 'grid' ? 'bg-[var(--fg)] text-[var(--bg)]' : 'text-[var(--fg-muted)]'
					}`}
				>
					Cards
				</button>
				<button
					type="button"
					onclick={() => (viewMode = 'table')}
					class={`rounded-md px-3 py-1.5 font-medium ${
						viewMode === 'table' ? 'bg-[var(--fg)] text-[var(--bg)]' : 'text-[var(--fg-muted)]'
					}`}
				>
					Table
				</button>
			</div>
		</div>
	</div>

	<!-- Faceted Filter Bar -->
	<section class="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
		<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<input
				type="search"
				bind:value={search}
				placeholder="Search tools or descriptions…"
				aria-label="Search tools"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none"
			/>

			<select
				bind:value={category}
				aria-label="Filter by category"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="all">All Categories</option>
				{#each Object.entries(CATEGORY_LABELS) as [k, label]}
					<option value={k}>{label}</option>
				{/each}
			</select>

			<select
				bind:value={platform}
				aria-label="Filter by platform"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="all">All Platforms</option>
				{#each Object.entries(PLATFORM_LABELS) as [k, label]}
					<option value={k}>{label}</option>
				{/each}
			</select>

			<select
				bind:value={sortBy}
				aria-label="Sort tools"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="name">Sort: Name (A–Z)</option>
				<option value="learning_curve">Sort: Learning Curve (Easiest)</option>
				<option value="last_release">Sort: Last Release (Newest)</option>
				<option value="lock_in_risk">Sort: Lock-in Risk (Lowest)</option>
			</select>
		</div>

		<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<select
				bind:value={mentalModel}
				aria-label="Filter by mental model"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="all">All Mental Models</option>
				{#each Object.entries(MENTAL_MODEL_LABELS) as [k, label]}
					<option value={k}>{label}</option>
				{/each}
			</select>

			<select
				bind:value={pricing}
				aria-label="Filter by pricing model"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="all">All Pricing Models</option>
				{#each Object.entries(PRICING_LABELS) as [k, label]}
					<option value={k}>{label}</option>
				{/each}
			</select>

			<select
				bind:value={license}
				aria-label="Filter by license"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="all">All Licenses</option>
				{#each Object.entries(LICENSE_LABELS) as [k, label]}
					<option value={k}>{label}</option>
				{/each}
			</select>

			<select
				bind:value={maintenance}
				aria-label="Filter by maintenance status"
				class="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
			>
				<option value="all">All Health Statuses</option>
				{#each Object.entries(MAINTENANCE_LABELS) as [k, label]}
					<option value={k}>{label}</option>
				{/each}
			</select>
		</div>

		<div class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
			<div class="flex flex-wrap items-center gap-4 text-xs font-medium">
				<label class="inline-flex cursor-pointer items-center gap-2">
					<input type="checkbox" bind:checked={offlineOnly} />
					Offline-first
				</label>
				<label class="inline-flex cursor-pointer items-center gap-2">
					<input type="checkbox" bind:checked={localOnly} />
					Local storage
				</label>
				<label class="inline-flex cursor-pointer items-center gap-2">
					<input type="checkbox" bind:checked={e2eeOnly} />
					E2EE supported
				</label>
			</div>

			<div class="flex items-center gap-3 text-xs">
				<span class="font-mono text-[var(--fg-muted)]">
					{filtered.length} of {ALL_TOOLS.length} shown
				</span>
				{#if hasActiveFilters}
					<button
						type="button"
						onclick={resetFilters}
						class="font-medium text-[var(--accent)] hover:underline"
					>
						Reset filters
					</button>
				{/if}
			</div>
		</div>
	</section>

	{#if filtered.length === 0}
		<div class="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
			<p class="text-sm font-medium">No tools match the active filters.</p>
			<button
				type="button"
				onclick={resetFilters}
				class="mt-3 rounded-lg border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
			>
				Clear all filters
			</button>
		</div>
	{:else if viewMode === 'grid'}
		<!-- Card Grid -->
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each filtered as tool}
				{@const inCompare = compareStore.has(tool.slug)}
				<article class="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--border-strong)]">
					<div class="space-y-3">
						<div class="flex items-start justify-between gap-2">
							<div>
								<a
									href={`/tools/${tool.slug}`}
									class="text-base font-semibold tracking-tight hover:text-[var(--accent)] hover:underline"
								>
									{tool.name}
								</a>
								<div class="mt-0.5 text-xs text-[var(--fg-subtle)]">
									{CATEGORY_LABELS[tool.primary_category]} · {LICENSE_LABELS[tool.license_type]}
								</div>
							</div>
							<HealthBadge status={tool.health.maintenance_status} />
						</div>

						<p class="text-sm leading-relaxed text-[var(--fg-muted)]">{tool.tagline}</p>

						<dl class="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[var(--border)] pt-3 text-xs">
							<div>
								<dt class="text-[var(--fg-subtle)]">Pricing</dt>
								<dd class="font-medium">{PRICING_LABELS[tool.pricing_model]}</dd>
							</div>
							<div>
								<dt class="text-[var(--fg-subtle)]">Lock-in Risk</dt>
								<dd class="font-medium capitalize">{tool.migration.lock_in_risk}</dd>
							</div>
							<div>
								<dt class="text-[var(--fg-subtle)]">Learning Curve</dt>
								<dd class="font-mono">{tool.learning_curve}/5</dd>
							</div>
							<div>
								<dt class="text-[var(--fg-subtle)]">Encryption</dt>
								<dd class="truncate">{ENCRYPTION_LABELS[tool.encryption]}</dd>
							</div>
						</dl>
					</div>

					<div class="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
						<label class="inline-flex cursor-pointer items-center gap-1.5 font-medium">
							<input
								type="checkbox"
								checked={inCompare}
								disabled={!inCompare && compareStore.isFull}
								onchange={() => compareStore.toggle(tool.slug)}
							/>
							<span>{inCompare ? 'Selected' : 'Compare'}</span>
						</label>

						<a
							href={`/tools/${tool.slug}`}
							class="font-medium text-[var(--accent)] hover:underline"
						>
							Profile →
						</a>
					</div>
				</article>
			{/each}
		</div>
	{:else}
		<!-- Responsive Data Table -->
		<div class="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
			<table class="w-full border-collapse text-left text-xs">
				<thead class="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
					<tr>
						<th class="px-3 py-3 font-semibold">Compare</th>
						<th class="px-3 py-3 font-semibold">Tool</th>
						<th class="px-3 py-3 font-semibold">Health</th>
						<th class="px-3 py-3 font-semibold">Pricing</th>
						<th class="px-3 py-3 font-semibold">Local</th>
						<th class="px-3 py-3 font-semibold">Sync</th>
						<th class="px-3 py-3 font-semibold">Markdown</th>
						<th class="px-3 py-3 font-semibold">Curve</th>
						<th class="px-3 py-3 font-semibold">Lock-in</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[var(--border)]">
					{#each filtered as tool}
						{@const inCompare = compareStore.has(tool.slug)}
						<tr class="hover:bg-[var(--surface-hover)]">
							<td class="px-3 py-2.5">
								<input
									type="checkbox"
									aria-label={`Compare ${tool.name}`}
									checked={inCompare}
									disabled={!inCompare && compareStore.isFull}
									onchange={() => compareStore.toggle(tool.slug)}
								/>
							</td>
							<td class="px-3 py-2.5">
								<a href={`/tools/${tool.slug}`} class="font-semibold text-[var(--fg)] hover:text-[var(--accent)] hover:underline">
									{tool.name}
								</a>
								<div class="text-[11px] text-[var(--fg-subtle)]">
									{CATEGORY_LABELS[tool.primary_category]}
								</div>
							</td>
							<td class="px-3 py-2.5">
								<HealthBadge status={tool.health.maintenance_status} />
							</td>
							<td class="px-3 py-2.5 text-[var(--fg-muted)]">{PRICING_LABELS[tool.pricing_model]}</td>
							<td class="px-3 py-2.5">
								<SupportBadge status={tool.features.local_storage.status} compact />
							</td>
							<td class="px-3 py-2.5">
								<SupportBadge status={tool.features.cross_device_sync.status} compact />
							</td>
							<td class="px-3 py-2.5">
								<SupportBadge status={tool.features.plain_text_syntax.status} compact />
							</td>
							<td class="px-3 py-2.5 font-mono">{tool.learning_curve}/5</td>
							<td class="px-3 py-2.5 capitalize">{tool.migration.lock_in_risk}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
