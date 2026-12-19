<script>
	import * as Card from '$lib/components/ui/card';

	export let data;
	let readingList, readingListError, nowPlaying, nowPlayingError;
	$: ({ readingList, readingListError, nowPlaying, nowPlayingError } = data);

	const listeningDateFormatter = new Intl.DateTimeFormat('en-US', {
		timeZone: 'America/Denver',
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
		timeZoneName: 'short'
	});

	function formatListeningDate(date, isoDate) {
		let timestamp = Date.parse(isoDate || date);
		if (Number.isNaN(timestamp) && isoDate) timestamp = Date.parse(date);
		if (Number.isNaN(timestamp)) return date;

		const parts = Object.fromEntries(
			listeningDateFormatter.formatToParts(timestamp).map(({ type, value }) => [type, value])
		);
		return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year} ${parts.hour}:${parts.minute} ${parts.timeZoneName}`;
	}
</script>

<div class="flex flex-col m-2 sm:m-4 md:m-0 md:flex-row gap-8">
	<div class="flex flex-col gap-4 md:basis-1/2">
		<h1 class="text-4xl font-extrabold mb-4">Listening to...</h1>
		{#if nowPlayingError}
			<p class="text-muted-foreground" role="status">{nowPlayingError}</p>
		{:else if nowPlaying.length === 0}
			<p class="text-muted-foreground">No recent tracks found.</p>
		{/if}
		{#each nowPlaying as { artist, album, image, date, isoDate, url, name, mbid }}
			<a
				target="_blank"
				rel="noreferrer nofollow"
				href={url}
				class="hover:cursor-pointer hover:opacity-80 transition-opacity"
			>
				<article class="flex gap-4" id={mbid}>
					<img
						src={image || '/placeholder.png'}
						alt={`Album cover for ${artist} - ${album}`}
						class="h-24 w-24"
					/>
					<div class="flex flex-col">
						<h1 class="font-semibold">{name}</h1>
						<h2>{artist} - {album}</h2>
						{#if date}
							<time class="text-muted-foreground" datetime={isoDate}
								>{formatListeningDate(date, isoDate)}</time
							>
						{/if}
					</div>
				</article>
			</a>
		{/each}
	</div>
	<div
		class="flex flex-col gap-2 md:basis-1/2 focus:shadow-md hover:shadow-md hover:cursor-pointer"
	>
		<h1 class="text-4xl font-extrabold mb-4">Currently reading...</h1>
		{#if readingListError}
			<p class="text-muted-foreground" role="status">{readingListError}</p>
		{:else if readingList.length === 0}
			<p class="text-muted-foreground">No recent reads found.</p>
		{/if}
		{#each readingList as { title, link, excerpt }}
			<a target="_blank" rel="noreferrer nofollow" href={link}>
				<Card.Root class="pb-4">
					<Card.Header>
						<Card.Title>
							{title}
						</Card.Title>
						<Card.Description>
							{excerpt}
						</Card.Description>
					</Card.Header>
				</Card.Root>
			</a>
		{/each}
	</div>
</div>
