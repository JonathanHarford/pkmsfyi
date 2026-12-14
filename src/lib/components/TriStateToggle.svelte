<script lang="ts">
	import type { PreferenceLevel } from '$lib/engine/scoring';

	interface Props {
		value: PreferenceLevel;
		onchange: (next: PreferenceLevel) => void;
		label: string;
		compact?: boolean;
	}

	let { value, onchange, label, compact = false }: Props = $props();

	const options: Array<{ id: PreferenceLevel; text: string; short: string }> = [
		{ id: 'dc', text: "Don't Care", short: 'DC' },
		{ id: 'nth', text: 'Nice to Have', short: 'Nice' },
		{ id: 'mh', text: 'Must Have', short: 'Must' }
	];

	function activeClasses(id: PreferenceLevel): string {
		if (value !== id) return 'bg-[var(--bg)] text-[var(--fg-muted)]';
		if (id === 'mh') return 'bg-[var(--accent)] text-[var(--accent-fg)]';
		if (id === 'nth') return 'bg-[var(--fg)] text-[var(--bg)]';
		return 'bg-[var(--bg-subtle)] text-[var(--fg)]';
	}
</script>

<div
	role="group"
	aria-label={label}
	class="inline-flex shrink-0 divide-x divide-[var(--border)] border border-[var(--border)] text-xs"
>
	{#each options as opt}
		<button
			type="button"
			aria-pressed={value === opt.id}
			onclick={() => onchange(opt.id)}
			class={`cursor-pointer font-medium ${compact ? 'px-2 py-1' : 'px-2.5 py-1'} ${activeClasses(opt.id)}`}
		>
			{compact ? opt.short : opt.text}
		</button>
	{/each}
</div>
