<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';

	onMount(() => {
		goto(`/tools${page.url.search}`, { replaceState: true });
	});
</script>

<svelte:head>
	<title>Results — pkms.fyi</title>
</svelte:head>
