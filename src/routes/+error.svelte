<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} — pkms.fyi</title>
</svelte:head>

<div class="mx-auto max-w-xl space-y-4 py-12">
	<p class="font-mono text-sm text-[var(--fg-subtle)]">{page.status}</p>
	<h1 class="text-2xl font-semibold tracking-tight">
		{page.status === 404 ? 'Page not found' : 'Something went wrong'}
	</h1>
	<p class="text-sm text-[var(--fg-muted)]">
		{page.error?.message ?? 'The page you requested could not be found.'}
	</p>
	<div class="flex items-center gap-4 pt-2 text-sm font-medium">
		<a href="/" class="underline underline-offset-4">Go to Wizard</a>
		<a href="/tools" class="underline underline-offset-4">Browse All Tools</a>
	</div>
</div>
