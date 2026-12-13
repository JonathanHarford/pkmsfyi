<script lang="ts">
	interface Props {
		repoUrl: string;
		class?: string;
	}

	let { repoUrl, class: className = 'h-3.5 w-3.5 shrink-0' }: Props = $props();

	type ForgeKind = 'github' | 'gitlab' | 'forgejo' | 'gitea' | 'git';

	const forge = $derived.by<ForgeKind>(() => {
		try {
			const host = new URL(repoUrl).hostname.toLowerCase();
			if (host === 'github.com' || host.endsWith('.github.com')) return 'github';
			if (host.includes('gitlab') || host === 'invent.kde.org') return 'gitlab';
			if (host.includes('codeberg') || host.includes('forgejo')) return 'forgejo';
			if (host.includes('gitea')) return 'gitea';
		} catch {}
		return 'git';
	});
</script>

{#if forge === 'github'}
	<svg class={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
		<path
			d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
		/>
	</svg>
{:else if forge === 'gitlab'}
	<svg class={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
		<path
			d="M22.65 14.39 12 22.13 1.35 14.39a.84.84 0 0 1-.3-.94l1.22-3.78 2.44-7.51A.42.42 0 0 1 4.82 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.49h8.1l2.44-7.51A.42.42 0 0 1 18.6 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.51L23 13.45a.84.84 0 0 1-.35.94Z"
		/>
	</svg>
{:else if forge === 'forgejo' || forge === 'gitea'}
	<svg
		class={className}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<circle cx="17" cy="6" r="2.5" />
		<circle cx="7" cy="18" r="2.5" />
		<circle cx="7" cy="6" r="2.5" />
		<path d="M7 8.5v7M17 8.5c0 4.5-10 2.5-10 7" />
	</svg>
{:else}
	<svg
		class={className}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<circle cx="18" cy="18" r="3" />
		<circle cx="6" cy="6" r="3" />
		<path d="M6 21V9a9 9 0 0 0 9 9" />
	</svg>
{/if}
