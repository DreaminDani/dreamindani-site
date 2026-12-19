import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { test } from 'node:test';

const argument = process.argv[2];
if (!argument) throw new Error('Usage: node check-preview.mjs <deploy-preview-origin>');
const origin = new URL(argument);
if (
	!['http:', 'https:'].includes(origin.protocol) ||
	origin.username ||
	origin.password ||
	origin.pathname !== '/' ||
	origin.search ||
	origin.hash
) {
	throw new Error('Provide an HTTP(S) origin without a path, query, or fragment');
}

async function request(path, options = {}) {
	const response = await fetch(new URL(path, origin), {
		signal: AbortSignal.timeout(30000),
		...options
	});
	return {
		status: response.status,
		type: response.headers.get('content-type') || '',
		location: response.headers.get('location'),
		body: await response.text()
	};
}

async function htmlPage(path, text) {
	const response = await request(path);
	assert.equal(response.status, 200, path);
	assert.match(response.type, /text\/html/);
	assert.ok(response.body.includes(text), `${path}: missing ${text}`);
	return response.body;
}

async function filesUnder(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	return (
		await Promise.all(
			entries.map((entry) => {
				const path = join(directory, entry.name);
				return entry.isDirectory() ? filesUnder(path) : [path];
			})
		)
	).flat();
}

test('main and unlinked pages render', async (t) => {
	await htmlPage('/', 'People use digital tools every day');
	await htmlPage('/book', 'Schedule a meeting');
	await htmlPage('/portfolio', 'Work and Contributions');
	const iam = await htmlPage('/iam', 'Listening to...');
	assert.ok(iam.includes('Currently reading...'));
	if (/Can(?:&#\d+;|&#x[\da-f]+;|'|’)?t get recent listens|No recent tracks found\./i.test(iam)) {
		t.diagnostic('The deployed listening feed is displaying a fallback.');
	}
});

test('all published posts are listed and render', async (t) => {
	const api = await request('/api/posts');
	assert.equal(api.status, 200);
	assert.match(api.type, /application\/json/);
	const posts = JSON.parse(api.body);
	assert.ok(Array.isArray(posts) && posts.length > 0, 'expected published posts');
	const listing = await htmlPage('/posts', 'Posts | Dani Sandoval');
	const slugs = new Set();
	for (const post of posts) {
		await t.test(post.slug, async () => {
			assert.ok(post.published && post.slug && post.title);
			assert.ok(!slugs.has(post.slug), `duplicate slug: ${post.slug}`);
			slugs.add(post.slug);
			assert.ok(listing.includes(`href="/posts/${post.slug}"`));
			const html = await htmlPage(`/posts/${post.slug}`, '<article');
			assert.ok(html.includes(post.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')));
			assert.ok(html.includes('Published on '));
			assert.ok(html.includes('property="og:title"'));
		});
	}
});

test('archived HTML is served with only known Netlify transformations', async (t) => {
	const files = (await filesUnder('static/archive')).filter((file) => file.endsWith('.html'));
	assert.ok(files.length > 0, 'expected archived HTML files');
	for (const file of files) {
		const path = `/${relative('static', file).split(sep).join('/')}`;
		await t.test(path, async () => {
			const response = await request(path);
			assert.equal(response.status, 200);
			assert.match(response.type, /text\/html/);
			const actual = response.body.replace(
				/<div data-netlify-deploy-id="[^"]+" data-netlify-site-id="[^"]+" data-vcs="github" style="position:fixed">\s*<!-- This div is automatically inserted by Netlify for all Deploy Preview URLs\. -->\s*<script async src="\/\.netlify\/scripts\/cdp"><\/script>\s*<\/div>\n?$/,
				''
			);
			const expected = (await readFile(file, 'utf8')).replace(
				/<a\s+href="(\/archive\/(?:more-than-a-makeover-a-behind-the-scenes-look-at-stemmas-redesign|diving-into-the-details-a-deeper-look-at-stemmas-redesign))\.html"/g,
				"<a href='$1'"
			);
			assert.ok(actual === expected, `${path}: deployed content differs from source`);
		});
	}
});

test('legacy redirects reach their destinations', async (t) => {
	for (const [path, destination] of [
		['/calendar', '/book'],
		['/i-am', '/iam'],
		['/design-web', '/portfolio'],
		['/art-music', '/portfolio']
	]) {
		await t.test(path, async () => {
			const response = await request(path, { redirect: 'manual' });
			assert.equal(response.status, 301);
			assert.equal(response.location, destination);
		});
	}
	for (const path of [
		'/archive/more-than-a-makeover-a-behind-the-scenes-look-at-stemmas-redesign',
		'/archive/diving-into-the-details-a-deeper-look-at-stemmas-redesign'
	]) {
		await htmlPage(path, '<html');
	}
});

test('missing routes return 404', async () => {
	for (const path of ['/this-page-does-not-exist', '/posts/this-post-does-not-exist']) {
		assert.equal((await request(path)).status, 404, path);
	}
});

test('known presentation-page TODO', async (t) => {
	const response = await request('/talks/uxpa2023');
	t.diagnostic(`/talks/uxpa2023 returned HTTP ${response.status}; local suite has a TODO.`);
});
