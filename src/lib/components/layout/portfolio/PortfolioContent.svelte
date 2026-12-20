<script>
	import AspectRatio from '$lib/components/ui/aspect-ratio/aspect-ratio.svelte';
	import Prose from '$lib/components/layout/Prose.svelte';
	import portfolio from './portfolio.json';

	const reversedList = portfolio.slice().reverse();
</script>

<div class="flex flex-col gap-4 basis-2/5 md:mt-6">
	{#each reversedList as company}
		<a
			href={company.url}
			target="_blank"
			rel="noopener noreferrer"
			class="hover:opacity-80 transition-opacity"
			><Prose class="flex flex-col prose-h2:mt-4">
				<div class="portfolio-image bg-muted" style:background={company.imageBackground}>
					<AspectRatio ratio={21 / 8}>
						<img
							class="m-0 h-full w-full object-center"
							style:object-fit={company.imageFit ?? 'cover'}
							style:transform={`translateX(${company.imageOffsetX ?? '0%'}) scale(${company.imageScale ?? 1})`}
							src={company.image}
							alt=""
						/>
					</AspectRatio>
				</div>
				<h2 class="mb-2">{company.title}</h2>
				<p class="mb-0">{company.description}</p>
			</Prose>
		</a>
	{/each}
</div>

<style>
	.portfolio-image {
		position: relative;
		overflow: hidden;
		border-radius: 1.5rem;
	}

	.portfolio-image::after {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			to bottom,
			hsl(var(--background) / 0.9),
			transparent 40%,
			transparent 60%,
			hsl(var(--background) / 0.95)
		);
		content: '';
		pointer-events: none;
	}
</style>
