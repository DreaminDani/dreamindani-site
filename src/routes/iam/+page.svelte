<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import * as Skeleton from '$lib/components/ui/skeleton';
	import ListeningList from './ListeningList.svelte';
	import ReadingList from './ReadingList.svelte';

	/** @type {{ items: Array<{ name: string, artist: string, album: string, image?: string, url?: string, date?: string, isoDate?: string, mbid?: string }>, error: string | null } | null} */
	let nowPlaying = null;
	/** @type {{ items: Array<{ title: string, link: string, excerpt?: string }>, error: string | null } | null} */
	let readingList = null;

	onMount(() => {
		const controller = new AbortController();

		/** @param {'reading' | 'listening'} feed @param {string} errorMessage */
		async function loadFeed(feed, errorMessage) {
			try {
				const response = await fetch(`${base}/api/iam/${feed}`, { signal: controller.signal });
				if (!response.ok) throw new Error(`${feed} feed request failed (HTTP ${response.status}).`);
				const result = await response.json();
				if (!Array.isArray(result?.items)) throw new Error(`${feed} feed has invalid items.`);
				return { items: result.items, error: null };
			} catch (error) {
				if (!controller.signal.aborted) console.error(error);
				return { items: [], error: errorMessage };
			}
		}

		loadFeed('listening', "Can't get recent listens").then((result) => {
			if (!controller.signal.aborted) nowPlaying = result;
		});
		loadFeed('reading', "Can't get recent reads").then((result) => {
			if (!controller.signal.aborted) readingList = result;
		});

		return () => controller.abort();
	});
</script>

<noscript>
	<p class="text-muted-foreground">Enable JavaScript to load recent listens and reads.</p>
</noscript>

<div class="flex flex-col mx-2 sm:mx-4 md:mx-0 md:flex-row gap-8">
	<div class="flex flex-col gap-4 md:basis-1/2">
		<h1 class="text-4xl font-extrabold mb-4">Listening to...</h1>
		{#if !nowPlaying}
			<div role="status" aria-busy="true">
				<span class="sr-only">Loading recent listens...</span>
				<div class="flex flex-col gap-4" aria-hidden="true">
					{#each [...Array(12).keys()] as index (index)}
						<div class="flex gap-4">
							<Skeleton.Root
								class="h-24 w-24 shrink-0 bg-foreground/10 motion-reduce:animate-none"
							/>
							<div class="flex flex-1 flex-col gap-3 pt-1">
								<Skeleton.Root class="h-4 w-3/4 bg-foreground/10 motion-reduce:animate-none" />
								<Skeleton.Root class="h-4 w-1/2 bg-foreground/10 motion-reduce:animate-none" />
								<Skeleton.Root class="h-4 w-2/3 bg-foreground/10 motion-reduce:animate-none" />
							</div>
						</div>
					{/each}
				</div>
			</div>
		{:else if nowPlaying.error}
			<p class="text-muted-foreground" role="status">{nowPlaying.error}</p>
		{:else if nowPlaying.items.length === 0}
			<p class="text-muted-foreground">No recent tracks found.</p>
		{:else}
			<ListeningList items={nowPlaying.items} />
		{/if}
	</div>
	<div class="flex flex-col gap-4 md:basis-1/2">
		<h1 class="text-4xl font-extrabold mb-4">Currently reading...</h1>
		{#if !readingList}
			<div role="status" aria-busy="true">
				<span class="sr-only">Loading recent reads...</span>
				<div class="flex flex-col gap-4" aria-hidden="true">
					{#each [...Array(10).keys()] as index (index)}
						<div
							class="flex flex-col gap-3 rounded-3xl border border-primary/30 bg-primary/[0.12] p-6"
						>
							<Skeleton.Root class="h-4 w-3/4 bg-foreground/10 motion-reduce:animate-none" />
							<Skeleton.Root class="h-4 w-full bg-foreground/10 motion-reduce:animate-none" />
							<Skeleton.Root class="h-4 w-2/3 bg-foreground/10 motion-reduce:animate-none" />
						</div>
					{/each}
				</div>
			</div>
		{:else if readingList.error}
			<p class="text-muted-foreground" role="status">{readingList.error}</p>
		{:else if readingList.items.length === 0}
			<p class="text-muted-foreground">No recent reads found.</p>
		{:else}
			<ReadingList items={readingList.items} />
		{/if}
	</div>
</div>
