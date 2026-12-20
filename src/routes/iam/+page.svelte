<script>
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
				<article class="listening-track flex gap-4" id={mbid}>
					<img
						src={image || '/placeholder.png'}
						alt={`Album cover for ${artist} - ${album}`}
						class="h-24 w-24 shrink-0"
					/>
					<div class="flex min-w-0 flex-col">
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
	<div class="flex flex-col gap-4 md:basis-1/2">
		<h1 class="text-4xl font-extrabold mb-4">Currently reading...</h1>
		{#if readingListError}
			<p class="text-muted-foreground" role="status">{readingListError}</p>
		{:else if readingList.length === 0}
			<p class="text-muted-foreground">No recent reads found.</p>
		{/if}
		{#each readingList as { title, link, excerpt }}
			<a class="reading-card" target="_blank" rel="noopener noreferrer nofollow" href={link}>
				<h2>{title}</h2>
				{#if excerpt}
					<p>{excerpt}</p>
				{/if}
			</a>
		{/each}
	</div>

	<style>
		.reading-card {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			border: 1px solid hsl(var(--primary) / 0.3);
			border-radius: 1.5rem;
			background: hsl(var(--primary) / 0.12);
			padding: 1.5rem;
			color: hsl(var(--foreground));
			text-decoration: none;
			transition: background-color 180ms ease;
		}

		.reading-card:hover {
			background: hsl(var(--primary) / 0.2);
		}

		.reading-card:focus-visible {
			outline: 3px solid hsl(var(--link));
			outline-offset: 4px;
		}

		.reading-card h2,
		.reading-card p,
		.listening-track h1,
		.listening-track h2 {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			overflow: hidden;
			width: 100%;
			overflow-wrap: anywhere;
		}

		.reading-card h2 {
			font-size: 1rem;
			font-weight: 600;
			line-height: 1.4;
		}

		.reading-card p {
			margin-top: 0.65rem;
			color: hsl(var(--muted-foreground));
			font-size: 0.95rem;
			line-height: 1.6;
		}

		@media (prefers-reduced-motion: reduce) {
			.reading-card {
				transition: none;
			}
		}
	</style>
</div>
