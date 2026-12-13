<script lang="ts">
	interface Props {
		slug: string;
		name: string;
		size?: 'sm' | 'md' | 'lg';
	}

	let { slug, name, size = 'md' }: Props = $props();

	const MISSING_ICON_SLUGS = new Set(['focalboard', 'trilium']);

	let imgFailed = $state(false);

	$effect(() => {
		slug;
		imgFailed = false;
	});

	const showImage = $derived(!MISSING_ICON_SLUGS.has(slug) && !imgFailed);

	const sizeClasses = {
		sm: 'h-4 w-4 rounded text-[9px]',
		md: 'h-6 w-6 rounded-md text-[11px]',
		lg: 'h-10 w-10 rounded-lg text-base'
	} as const;

	const fallbackPalette = [
		'bg-blue-100 text-blue-800 border-blue-200',
		'bg-emerald-100 text-emerald-800 border-emerald-200',
		'bg-violet-100 text-violet-800 border-violet-200',
		'bg-amber-100 text-amber-800 border-amber-200',
		'bg-rose-100 text-rose-800 border-rose-200',
		'bg-cyan-100 text-cyan-800 border-cyan-200'
	];

	function hashSlug(s: string): number {
		let h = 0;
		for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
		return Math.abs(h);
	}

	const monogram = $derived(
		name
			.split(/\s+/)
			.map((w) => w[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);

	const fallbackClass = $derived(fallbackPalette[hashSlug(slug) % fallbackPalette.length]);
</script>

{#if showImage}
	<img
		src={`/icons/tools/${slug}.png`}
		alt=""
		aria-hidden="true"
		loading="lazy"
		decoding="async"
		onerror={() => (imgFailed = true)}
		class={`${sizeClasses[size]} shrink-0 border border-[var(--border)] bg-white object-contain p-0.5`}
	/>
{:else}
	<span
		aria-hidden="true"
		class={`${sizeClasses[size]} ${fallbackClass} inline-flex shrink-0 items-center justify-center border font-mono font-bold`}
	>
		{monogram}
	</span>
{/if}
