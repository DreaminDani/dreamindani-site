<script>
	import Prose from '$lib/components/layout/Prose.svelte';
	import Talk, { metadata } from '../../../content/talks/uxpa2023/_index.md';
</script>

<svelte:head>
	<title>{metadata.title} | Dani Sandoval</title>
	<meta name="description" content={metadata.description} />
</svelte:head>

<h1 class="sr-only">Redesigning the Design Interview</h1>
<Prose class="uxpa-talk">
	<Talk />
</Prose>

<style>
	:global(.dark .uxpa-talk img.uxpa-transparent-diagram) {
		filter: invert(1);
	}
</style>
