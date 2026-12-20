<script>
	export let items;
</script>

{#each items as { title, link, excerpt }}
	<a class="reading-card" target="_blank" rel="noopener noreferrer nofollow" href={link}>
		<h2>{title}</h2>
		{#if excerpt}
			<p>{excerpt}</p>
		{/if}
	</a>
{/each}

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
	.reading-card p {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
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
