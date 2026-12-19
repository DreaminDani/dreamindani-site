import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { preview } from 'vite';

const realFetch = globalThis.fetch;
let server;
let origin;

before(async () => {
	globalThis.fetch = (input, init) => {
		const url = new URL(input instanceof Request ? input.url : input);
		if (url.hostname === 'api.raindrop.io') {
			return Promise.resolve(
				Response.json({ items: [{ title: 'Smoke test bookmark', link: 'https://example.com' }] })
			);
		}
		if (url.href === 'https://lfm.xiffy.nl/d3sandoval') {
			return Promise.resolve(
				new Response(
					'<rss version="2.0" xmlns:lfm="https://www.last.fm/api"><channel><item><lfm:track>Smoke test track</lfm:track><lfm:artist>Smoke test artist</lfm:artist><lfm:album>Smoke test album</lfm:album></item></channel></rss>'
				)
			);
		}
		return realFetch(input, init);
	};
	server = await preview({
		logLevel: 'silent',
		preview: { host: '127.0.0.1', port: 0, strictPort: true }
	});
	origin = `http://127.0.0.1:${server.httpServer.address().port}`;
});

after(async () => {
	globalThis.fetch = realFetch;
	if (server)
		await new Promise((resolve, reject) =>
			server.httpServer.close((err) => (err ? reject(err) : resolve()))
		);
});

async function filesUnder(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const files = await Promise.all(
		entries.map((entry) => {
			const path = join(directory, entry.name);
			return entry.isDirectory() ? filesUnder(path) : [path];
		})
	);
	return files.flat();
}

async function page(path, text) {
	const response = await realFetch(`${origin}${path}`);
	assert.equal(response.status, 200, path);
	assert.match(response.headers.get('content-type'), /text\/html/);
	const html = await response.text();
	assert.ok(html.includes(text), `${path} should contain ${text}`);
	return html;
}

test('all Svelte page routes are represented in the smoke suite', async () => {
	const files = await filesUnder('src/routes');
	const routes = files
		.filter((file) => file.endsWith(`${sep}+page.svelte`))
		.map((file) => `/${relative('src/routes', file).split(sep).slice(0, -1).join('/')}`)
		.sort();
	assert.deepEqual(routes, ['/', '/book', '/iam', '/portfolio', '/posts', '/posts/[postid]']);
});

test('main and unlinked pages render their expected content', async () => {
	await page('/', 'People use digital tools every day');
	await page('/book', 'Schedule a meeting');
	await page('/portfolio', 'Work and Contributions');
	await page('/iam', 'Smoke test track');
	await page('/iam', 'Smoke test bookmark');
});

test('published posts appear in the listing and render individually', async (t) => {
	const response = await realFetch(`${origin}/api/posts`);
	assert.equal(response.status, 200);
	assert.match(response.headers.get('content-type'), /application\/json/);
	const posts = await response.json();
	assert.ok(posts.length > 0, 'expected published posts');
	const listing = await page('/posts', 'Posts | Dani Sandoval');
	const slugs = new Set();
	for (const post of posts) {
		assert.ok(post.published);
		assert.ok(post.slug && post.title);
		assert.ok(!slugs.has(post.slug), `duplicate post slug: ${post.slug}`);
		slugs.add(post.slug);
		await t.test(post.slug, async () => {
			assert.ok(listing.includes(`href="/posts/${post.slug}"`));
			const html = await page(`/posts/${post.slug}`, '<article');
			assert.ok(html.includes(post.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')));
			assert.ok(html.includes('Published on '));
			assert.ok(html.includes('property="og:title"'));
		});
	}
});

test('unknown paths return 404', async () => {
	for (const path of ['/this-page-does-not-exist', '/posts/this-post-does-not-exist']) {
		const response = await realFetch(`${origin}${path}`);
		assert.equal(response.status, 404, path);
	}
});

test('archived HTML files are served unchanged', async (t) => {
	const files = (await filesUnder('static/archive')).filter((file) => file.endsWith('.html'));
	assert.ok(files.length > 0, 'expected archived HTML files');
	for (const file of files) {
		const path = `/${relative('static', file).split(sep).join('/')}`;
		await t.test(path, async () => {
			const response = await realFetch(`${origin}${path}`);
			assert.equal(response.status, 200);
			assert.match(response.headers.get('content-type'), /text\/html/);
			assert.equal(await response.text(), await readFile(file, 'utf8'));
		});
	}
});

test.todo('/talks/uxpa2023 is linked from the portfolio and a post but currently has no page');
