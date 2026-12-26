<script lang="ts">
	import { ALL_UPDATES } from '$lib/data/updates';
</script>

<svelte:head>
	<title>About pkms.fyi</title>
</svelte:head>

<article class="mx-auto max-w-2xl">
	<header class="space-y-2 border-b border-[var(--border)] pb-6">
		<h1 class="text-3xl font-semibold tracking-tight">About pkms.fyi</h1>
		<p class="text-base leading-relaxed text-[var(--fg-muted)]">
			As long as I was doing a big comparison of all the options, I figured I might as well share my
			work.
		</p>
	</header>

	<section aria-label="Updates" class="space-y-4">
		{#if ALL_UPDATES.length === 0}
			<p class="py-5 text-sm text-[var(--fg-muted)]">No updates yet.</p>
		{:else}
			<ol class="divide-y divide-[var(--border)] border-b border-[var(--border)]">
				{#each ALL_UPDATES as entry (entry.id)}
					<li id={entry.id} class="scroll-mt-20 space-y-1.5 py-5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<div class="flex items-center gap-2">
								{#if entry.title}
									<h2 class="font-semibold">{entry.title}</h2>
								{/if}
								{#if entry.source === 'telemetry'}
									<span
										class="border border-[var(--border)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]"
									>
										auto
									</span>
								{/if}
							</div>
							<a
								href={`#${entry.id}`}
								class="shrink-0 text-[var(--fg-subtle)] underline-offset-2 hover:text-[var(--fg)] hover:underline"
							>
								<time datetime={entry.date}>{entry.date.slice(0, 10)}</time>
							</a>
						</div>
						<p class="whitespace-pre-line text-sm leading-relaxed text-[var(--fg-muted)]">{entry.body}</p>
					</li>
				{/each}
			</ol>
		{/if}
		<div class="flex justify-end">
			<a
				href="/rss.xml"
				class="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--fg-muted)] underline-offset-4 hover:text-[var(--fg)] hover:underline"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 16 16"
					fill="currentColor"
					class="h-3.5 w-3.5"
				>
					<circle cx="3" cy="13" r="1.75" />
					<path
						d="M1.5 7.5a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9v2Zm0-4a11 11 0 0 1 11 11h2a13 13 0 0 0-13-13v2Z"
					/>
				</svg>
				RSS
			</a>
		</div>
	</section>
</article>
