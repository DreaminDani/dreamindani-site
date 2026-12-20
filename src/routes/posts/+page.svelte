<script>
	import { tick } from 'svelte';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import { formatDate } from '$lib/utils';
	import {
		filterPosts,
		getPostKeywords,
		matchPostKeywords,
		selectFeaturedPosts
	} from '$lib/posts.js';

	/** @type {{ posts: import('$lib/posts.js').Post[] }} */
	export let data;

	let query = '';
	let selectedFilter = '';
	let open = false;
	let activeIndex = -1;
	/** @type {HTMLInputElement} */
	let filterInput;

	$: featuredPosts = selectFeaturedPosts(data.posts);
	$: filters = getPostKeywords(data.posts);
	$: suggestions = matchPostKeywords(filters, selectedFilter ? '' : query);
	$: filteredPosts = filterPosts(data.posts, query, selectedFilter);

	/** @param {string} keyword */
	function selectFilter(keyword) {
		query = keyword;
		selectedFilter = keyword;
		open = false;
		activeIndex = -1;
		filterInput.focus();
		open = false;
	}

	function clearFilter() {
		query = '';
		selectedFilter = '';
		activeIndex = -1;
		filterInput.focus();
		open = false;
	}

	/** @param {KeyboardEvent} event */
	async function handleFilterKeydown(event) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			open = true;
			if (!suggestions.length) return;
			activeIndex =
				event.key === 'ArrowDown'
					? (activeIndex + 1) % suggestions.length
					: activeIndex <= 0
						? suggestions.length - 1
						: activeIndex - 1;
			await tick();
			document
				.getElementById(`keyword-option-${activeIndex}`)
				?.scrollIntoView({ block: 'nearest' });
		} else if (event.key === 'Enter' && open && activeIndex >= 0) {
			event.preventDefault();
			selectFilter(suggestions[activeIndex]);
		} else if (event.key === 'Escape' && open) {
			event.preventDefault();
			open = false;
			activeIndex = -1;
		}
	}
</script>

<svelte:head>
	<title>Posts | Dani Sandoval</title>
</svelte:head>

<div class="posts">
	<header class="posts-intro">
		<h1>Blog</h1>
	</header>
	<section class="featured" aria-labelledby="featured-heading">
		<h2 id="featured-heading" class="sr-only">Featured posts and latest newsletter</h2>
		<div class="card-grid">
			{#each featuredPosts as post}
				<a class="post-card" href="/posts/{post.slug}">
					<div class="card-meta">
						{#if post.keywords?.[0]}
							<span class="card-tag">{post.keywords[0]}</span>
						{/if}
						<time datetime={post.date}>{formatDate(post.date)}</time>
					</div>
					<div class="card-body">
						<h3>{post.title}</h3>
						<p class="card-description">{post.description}</p>
						<span class="card-action">Read the post <span aria-hidden="true">↗</span></span>
					</div>
				</a>
			{/each}
		</div>
	</section>

	<section class="archive" id="archive" aria-labelledby="archive-heading">
		<div class="archive-heading">
			<h2 id="archive-heading">All posts</h2>
			<div class="filter">
				<div class="filter-chip">
					<label class="sr-only" for="post-filter">Filter posts by topic</label>
					<input
						id="post-filter"
						bind:this={filterInput}
						bind:value={query}
						role="combobox"
						aria-autocomplete="list"
						aria-expanded={open}
						aria-controls={open ? 'keyword-options' : undefined}
						aria-activedescendant={open && activeIndex >= 0
							? `keyword-option-${activeIndex}`
							: undefined}
						autocomplete="off"
						placeholder="Filter topics"
						on:focus={() => (open = true)}
						on:click={() => (open = true)}
						on:blur={() => (open = false)}
						on:input={() => {
							selectedFilter = '';
							activeIndex = -1;
							open = true;
						}}
						on:keydown={handleFilterKeydown}
					/>
					{#if query}
						<button
							class="clear-filter"
							type="button"
							aria-label="Clear topic filter"
							on:click={clearFilter}>×</button
						>
					{:else}
						<span class="filter-chevron" class:open aria-hidden="true"
							><ChevronDown size={16} /></span
						>
					{/if}
				</div>
				{#if open}
					<div class="suggestions">
						<ul id="keyword-options" role="listbox" aria-label="Topics">
							{#each suggestions as suggestion, index}
								<li role="presentation">
									<button
										id="keyword-option-{index}"
										type="button"
										role="option"
										tabindex="-1"
										aria-selected={suggestion === selectedFilter}
										class:active={index === activeIndex}
										on:pointerdown|preventDefault
										on:click={() => selectFilter(suggestion)}>{suggestion}</button
									>
								</li>
							{/each}
						</ul>
						{#if suggestions.length === 0}
							<p class="no-suggestions">No matching topics.</p>
						{/if}
					</div>
				{/if}
			</div>
		</div>
		<p class="archive-intro">
			Looking for something specific? Use the filter on the right to find it.
		</p>
		<p class="sr-only" aria-live="polite">
			{filteredPosts.length}
			{filteredPosts.length === 1 ? 'post' : 'posts'} found.
		</p>
		<div class="archive-list">
			{#each filteredPosts as post}
				<a href="/posts/{post.slug}">
					<span>
						<strong>{post.title}</strong>
						<span class="archive-description">{post.description}</span>
					</span>
					<span class="archive-date"
						><time datetime={post.date}>{formatDate(post.date)}</time>
						<span aria-hidden="true">↗</span></span
					>
				</a>
			{:else}
				<p class="empty-state">No posts found for this filter.</p>
			{/each}
		</div>
	</section>
</div>

<style>
	.posts {
		max-width: 76rem;
		margin: 0 auto;
		padding: 0 0.75rem 6rem;
	}

	.posts-intro {
		padding: 0 0 2rem;
	}

	.posts-intro h1 {
		font-size: 2.25rem;
		font-weight: 800;
		line-height: 2.5rem;
	}

	.featured {
		padding-bottom: 4rem;
	}

	.card-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1rem;
	}

	.post-card {
		display: flex;
		min-width: 0;
		min-height: 16rem;
		flex-direction: column;
		border: 1px solid hsl(var(--primary) / 0.3);
		border-radius: 1.5rem;
		background: hsl(var(--primary) / 0.12);
		padding: 1.5rem;
		color: hsl(var(--foreground));
		text-decoration: none;
		transition: background-color 180ms ease;
	}

	.post-card:hover {
		background: hsl(var(--primary) / 0.2);
	}

	.post-card:focus-visible,
	.archive-list a:focus-visible,
	.filter-chip:focus-within {
		outline: 3px solid hsl(var(--link));
		outline-offset: 4px;
	}

	.card-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		color: hsl(var(--muted-foreground));
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	.card-tag {
		border-radius: 999px;
		background: hsl(var(--primary) / 0.2);
		padding: 0.25rem 0.65rem;
		color: hsl(var(--foreground));
	}

	.card-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: flex-start;
	}

	.post-card h3 {
		margin: 2rem 0 0.65rem;
		font-size: 1.3rem;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.2;
	}

	.card-description {
		color: hsl(var(--muted-foreground));
		font-size: 0.95rem;
		line-height: 1.6;
	}

	.card-action {
		margin-top: auto;
		padding-top: 1.5rem;
		color: hsl(var(--link));
		font-size: 0.8rem;
		font-weight: 700;
	}

	.card-action span,
	.archive-date span {
		display: inline-block;
		transition: transform 180ms ease;
	}

	.card-action span {
		margin-left: 0.3rem;
	}

	.post-card:hover .card-action span,
	.archive-list a:hover .archive-date span {
		transform: translate(3px, -3px);
	}

	.archive {
		padding-top: 2rem;
		scroll-margin-top: 5rem;
	}

	.archive-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 0.35rem;
	}

	.archive h2 {
		font-size: 1.65rem;
		font-weight: 700;
		letter-spacing: -0.035em;
	}

	.filter {
		position: relative;
		width: min(17rem, 55%);
	}

	.filter-chip {
		display: inline-flex;
		align-items: center;
		width: 100%;
		border: 1px solid hsl(var(--foreground) / 0.25);
		border-radius: 999px;
		background: hsl(var(--foreground) / 0.04);
		color: hsl(var(--foreground));
	}

	.filter-chip input {
		min-width: 0;
		width: 100%;
		border: 0;
		border-radius: inherit;
		background: transparent;
		padding: 0.5rem 0 0.5rem 1rem;
		color: inherit;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.filter-chip input:focus {
		outline: none;
	}

	.filter-chip input::placeholder {
		color: hsl(var(--muted-foreground));
	}

	.filter-chevron,
	.clear-filter {
		padding: 0 0.8rem 0 0.5rem;
	}

	.filter-chevron {
		pointer-events: none;
	}

	.filter-chevron :global(svg) {
		transition: transform 100ms ease;
	}

	.filter-chevron.open :global(svg) {
		transform: rotate(-180deg);
	}

	.clear-filter {
		font-size: 1.2rem;
		line-height: 1;
	}

	.clear-filter:focus-visible {
		outline: 2px solid hsl(var(--link));
		outline-offset: 2px;
	}

	.suggestions {
		position: absolute;
		z-index: 20;
		top: calc(100% + 0.5rem);
		right: 0;
		width: 100%;
		max-height: 16rem;
		overflow-y: auto;
		border: 1px solid hsl(var(--foreground) / 0.2);
		border-radius: 0.75rem;
		background: hsl(var(--background));
		box-shadow: 0 8px 24px hsl(var(--foreground) / 0.12);
	}

	.suggestions button {
		width: 100%;
		padding: 0.6rem 1rem;
		text-align: left;
		font-size: 0.85rem;
	}

	.suggestions button:hover,
	.suggestions button.active,
	.suggestions button[aria-selected='true'] {
		background: hsl(var(--primary) / 0.2);
	}

	.no-suggestions {
		padding: 0.75rem 1rem;
		color: hsl(var(--muted-foreground));
		font-size: 0.85rem;
	}

	.archive-intro {
		margin: 0.5rem 0 1.5rem;
		color: hsl(var(--muted-foreground));
		font-size: 1.05rem;
		line-height: 1.7;
	}

	.archive-list {
		border-top: 1px solid hsl(var(--foreground) / 0.15);
	}

	.archive-list a {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		border-bottom: 1px solid hsl(var(--foreground) / 0.15);
		padding: 1.25rem 0.5rem;
		text-decoration: none;
	}

	.archive-list a:hover strong {
		color: hsl(var(--link));
	}

	.archive-description {
		display: block;
		margin-top: 0.3rem;
		color: hsl(var(--muted-foreground));
		font-size: 0.9rem;
	}

	.archive-date {
		flex-shrink: 0;
		color: hsl(var(--muted-foreground));
		font-size: 0.8rem;
	}

	.empty-state {
		padding: 1.25rem 0.5rem;
		color: hsl(var(--muted-foreground));
	}

	@media (max-width: 800px) {
		.card-grid {
			grid-template-columns: 1fr;
		}

		.post-card {
			min-height: 14rem;
		}
	}

	@media (max-width: 480px) {
		.archive-list a {
			flex-direction: column;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.post-card,
		.card-action span,
		.archive-date span,
		.filter-chevron :global(svg) {
			transition: none;
		}
	}
</style>
