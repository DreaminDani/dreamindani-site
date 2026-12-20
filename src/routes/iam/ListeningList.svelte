<script>
	export let items;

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

	/** @param {string} date @param {string | undefined} isoDate */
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

{#each items as { artist, album, image, date, isoDate, url, name, mbid }}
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

<style>
	.listening-track h1,
	.listening-track h2 {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		width: 100%;
		overflow-wrap: anywhere;
	}
</style>
