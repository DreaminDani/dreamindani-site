import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	filterPosts,
	getPostKeywords,
	matchPostKeywords,
	selectFeaturedPosts
} from '../src/lib/posts.js';

test('selects the latest newsletter and featured posts once, newest first', () => {
	const posts = [
		{ date: '2021-01-01', keywords: ['Tools'], featured: true },
		{ date: '2024-01-01', keywords: ['Newsletter'], featured: true },
		{ date: '2023-01-01', keywords: ['Newsletter'] },
		{ date: '2022-01-01', keywords: ['Reviews'], featured: true },
		{ date: '2025-01-01', keywords: ['Tools'] }
	];
	assert.deepEqual(selectFeaturedPosts(posts), [posts[1], posts[3], posts[0]]);
	assert.equal(posts[0].date, '2021-01-01');
});

test('filters by any matching keyword and can reset to all posts', () => {
	const posts = [
		{ date: '2024-01-01', keywords: ['Newsletter', ' Tools '] },
		{ date: '2023-01-01', keywords: ['Reviews'] },
		{ date: '2022-01-01' }
	];
	assert.deepEqual(filterPosts(posts, 'Tools'), [posts[0]]);
	assert.deepEqual(filterPosts(posts, 'Events/Conferences'), []);
	assert.deepEqual(filterPosts(posts, ''), posts);
});

test('collects unique, nonempty keywords in alphabetical order', () => {
	const posts = [
		{ keywords: ['Tools', ' Newsletter ', '', 'Opinions'] },
		{ keywords: ['Newsletter', 'Events/Conferences', '  ', 'Tools'] },
		{}
	];
	assert.deepEqual(getPostKeywords(posts), [
		'Events/Conferences',
		'Newsletter',
		'Opinions',
		'Tools'
	]);
});

test('suggests topics for partial text and synonyms without inventing keywords', () => {
	const keywords = [
		'Accessibility',
		'Design',
		'Design Careers',
		'Design Systems',
		'Games Critique',
		'UX Research',
		'Video Games'
	];
	assert.deepEqual(matchPostKeywords(keywords, 'disab'), ['Accessibility']);
	assert.deepEqual(matchPostKeywords(keywords, 'a11y'), ['Accessibility']);
	assert.deepEqual(matchPostKeywords(keywords, 'design system'), ['Design Systems']);
	assert.deepEqual(matchPostKeywords(keywords, 'game review'), ['Games Critique']);
	assert.deepEqual(matchPostKeywords(keywords, 'gaming'), ['Video Games']);
	assert.deepEqual(matchPostKeywords(keywords, 'user research'), ['UX Research']);
	assert.deepEqual(matchPostKeywords(keywords, 'career growth'), ['Design Careers']);
	assert.deepEqual(matchPostKeywords(keywords, 'unrelated'), []);
	assert.deepEqual(matchPostKeywords(keywords, ''), keywords);
});

test('filters live by related topics and narrows to a selected suggestion', () => {
	const posts = [
		{ keywords: ['Video Games'] },
		{ keywords: ['Games Critique'] },
		{ keywords: ['Accessibility'] },
		{}
	];
	assert.deepEqual(filterPosts(posts, 'games'), [posts[0], posts[1]]);
	assert.deepEqual(filterPosts(posts, 'DISABILITY'), [posts[2]]);
	assert.deepEqual(filterPosts(posts, 'Video Games', 'Video Games'), [posts[0]]);
	assert.deepEqual(filterPosts(posts, 'unrelated'), []);
	assert.deepEqual(filterPosts(posts, ''), posts);
});

test('finds vision loss posts through blindness searches and selects the canonical keyword', () => {
	const posts = [{ keywords: ['Vision Loss'] }, { keywords: ['Accessibility'] }];
	const keywords = getPostKeywords(posts);
	assert.deepEqual(matchPostKeywords(keywords, 'BLIND'), ['Vision Loss']);
	assert.deepEqual(matchPostKeywords(keywords, 'blindness'), ['Vision Loss']);
	assert.deepEqual(filterPosts(posts, 'blindness'), [posts[0]]);
	assert.deepEqual(filterPosts(posts, 'Vision Loss', 'Vision Loss'), [posts[0]]);
});
