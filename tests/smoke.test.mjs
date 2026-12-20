import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { preview } from 'vite';

const realFetch = globalThis.fetch;
let server;
let origin;
let readingGate;
let listeningGate;

before(async () => {
	globalThis.fetch = (input, init) => {
		const url = new URL(input instanceof Request ? input.url : input);
		if (url.hostname === 'api.raindrop.io') {
			return Promise.resolve(readingGate).then(() =>
				Response.json({ items: [{ title: 'Smoke test bookmark', link: 'https://example.com' }] })
			);
		}
		if (url.href === 'https://lfm.xiffy.nl/d3sandoval') {
			return Promise.resolve(listeningGate).then(
				() =>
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
	assert.deepEqual(routes, [
		'/',
		'/book',
		'/iam',
		'/portfolio',
		'/posts',
		'/posts/[postid]',
		'/talks/uxpa2023'
	]);
});

test('main and unlinked pages render their expected content', async () => {
	await page('/', 'People use digital tools every day');
	await page('/book', 'Schedule a meeting');
	await page('/portfolio', 'Work and Contributions');
	await page('/iam', 'Loading recent listens');
});

test('IAM renders immediately and its feeds resolve independently', async () => {
	let releaseReading;
	let releaseListening;
	readingGate = new Promise((resolve) => (releaseReading = resolve));
	listeningGate = new Promise((resolve) => (releaseListening = resolve));

	try {
		const response = await realFetch(`${origin}/iam`, { signal: AbortSignal.timeout(5000) });
		assert.equal(response.status, 200);
		const html = await response.text();
		assert.ok(html.includes('Loading recent reads'));
		assert.ok(html.includes('Loading recent listens'));
		assert.ok(!html.includes('Smoke test bookmark'));
		assert.ok(!html.includes('Smoke test track'));

		const reading = realFetch(`${origin}/api/iam/reading`, { signal: AbortSignal.timeout(5000) });
		const listening = realFetch(`${origin}/api/iam/listening`, {
			signal: AbortSignal.timeout(5000)
		});
		releaseReading();
		assert.equal((await (await reading).json()).items[0].title, 'Smoke test bookmark');

		releaseListening();
		assert.equal((await (await listening).json()).items[0].name, 'Smoke test track');
	} finally {
		releaseReading();
		releaseListening();
		readingGate = undefined;
		listeningGate = undefined;
	}
});

test('portfolio shows ClickHouse above Equall with the updated experience descriptions', async () => {
	const html = await page('/portfolio', 'ClickHouse');
	const clickhouse = html.indexOf('>ClickHouse</h2>');
	const equall = html.indexOf('>Equall</h2>');
	assert.ok(clickhouse >= 0 && equall > clickhouse);
	assert.ok(
		html.includes('Delivering AI-enabled user experiences using the world’s fastest OLAP database.')
	);
	assert.ok(html.includes('Led design for a novel user-centered AI application for corporate law'));
	assert.ok(html.includes('through to acquisition by Teradata.'));
	assert.ok(
		html.includes(
			'First full-time designer at a rapidly-scaling global FinTech. Built a multi-cultural and inclusive team to tackle challenging design problems across Africa and around the world.'
		)
	);
	assert.ok(html.includes('src="/img/portfolio/clickhouse.png"'));
	const images = html.match(/<img\b[^>]*>/g) ?? [];
	const clickhouseImage = images.find((image) => image.includes('/img/portfolio/clickhouse.png'));
	const equallImage = images.find((image) => image.includes('/img/portfolio/equall-dashboard.png'));
	const stemmaImage = images.find((image) => image.includes('/img/portfolio/stemma.png'));
	assert.match(clickhouseImage, /object-fit:\s*contain/);
	assert.match(equallImage, /object-fit:\s*contain/);
	assert.match(equallImage, /scale\(1\)/);
	assert.match(stemmaImage, /translateX\(4%\)/);
	assert.match(html, /background:\s*linear-gradient\(135deg, #3f0a27/);
	assert.match(html, /background:\s*radial-gradient\(ellipse at top left/);
	for (const imagePath of [
		'/img/portfolio/clickhouse.png',
		'/img/portfolio/equall-dashboard.png'
	]) {
		const image = await realFetch(`${origin}${imagePath}`);
		assert.equal(image.status, 200);
		assert.match(image.headers.get('content-type'), /image\/png/);
	}
});

test('the UXPA talk renders its transcript and available presentation images', async () => {
	const html = await page('/talks/uxpa2023', 'Redesigning the design interview');
	assert.match(html, /<h1 class="sr-only">Redesigning the Design Interview<\/h1>/);
	assert.match(html, /<h2[^>]*>Redesigning the design interview<\/h2>/);
	assert.match(html, /<p>This is what a standard interview loop looks like\./);
	assert.ok(html.includes('Full transcript and slides can be found at:'));
	assert.ok(html.includes('View the presentation recording'));
	const iframe = html.match(/<iframe\b[^>]*>/)?.[0];
	assert.ok(iframe, 'the presentation should be embedded');
	assert.ok(
		iframe.includes(
			'dreamindani-my.sharepoint.com/personal/me_dreamindani_com/_layouts/15/embed.aspx'
		)
	);
	assert.ok(iframe.includes('UniqueId=53efa0f1-51ca-4a98-98ce-65888cc19ea0'));
	assert.match(iframe, /title="Redesigning the Design Interview presentation recording"/);
	assert.ok(!html.includes('presentation.htm'));
	const paths = [
		'/img/redesigning-the-design-interview/InterviewLoop.png',
		'/img/redesigning-the-design-interview/InterviewLoop-New.png',
		...[
			'Screening%20Loop.png',
			'Portfolio%20Review.png',
			'Crit%20Loop.png',
			'Traditional%20Loop.png',
			'Offer.png',
			'Interview-visual.png',
			'Interview-together.png',
			'interview-senior.png',
			'mediocrity1.png',
			'mediocrity2.png',
			'mediocrity3.png',
			'mediocrity4.png',
			'mediocrity5.png',
			'mediocrity6.png'
		].map((image) => `/talks/uxpa2023/presentation/images/${image}`)
	];
	const transparentImages = new Set(
		[
			'Screening%20Loop.png',
			'Portfolio%20Review.png',
			'Crit%20Loop.png',
			'Traditional%20Loop.png',
			'Offer.png'
		].map((image) => `/talks/uxpa2023/presentation/images/${image}`)
	);
	for (const path of paths) {
		const imageTag = html.match(/<img\b[^>]*>/g)?.find((tag) => tag.includes(`src="${path}"`));
		assert.ok(imageTag, `${path} should be embedded`);
		assert.match(imageTag, /alt="[^"]+"/);
		assert.equal(imageTag.includes('uxpa-transparent-diagram'), transparentImages.has(path), path);
		const response = await realFetch(`${origin}${path}`);
		assert.equal(response.status, 200);
		assert.match(response.headers.get('content-type'), /image\/png/);
	}
	const video = '/talks/uxpa2023/presentation/images/83mmxZhVpHFIRJKb.mp4';
	const videoTag = html.match(/<video\b[^>]*>[\s\S]*?<\/video>/)?.[0];
	assert.ok(videoTag?.includes('controls'));
	assert.ok(videoTag.includes(`src="${video}"`));
	assert.ok(html.includes(`href="${video}"`));
	const response = await realFetch(`${origin}${video}`, { method: 'HEAD' });
	assert.equal(response.status, 200);
	assert.match(response.headers.get('content-type'), /video\/mp4/);
});

test('published posts appear in the listing and render individually', async (t) => {
	const response = await realFetch(`${origin}/api/posts`);
	assert.equal(response.status, 200);
	assert.match(response.headers.get('content-type'), /application\/json/);
	const posts = await response.json();
	assert.ok(posts.length > 0, 'expected published posts');
	const visionLossPost = posts.find((post) => post.slug === 'bookmark-beat-ep16');
	assert.ok(visionLossPost?.keywords.includes('Vision Loss'));
	assert.ok(posts.every((post) => !post.keywords?.includes('Blindness')));
	const listing = await page('/posts', 'Posts | Dani Sandoval');
	assert.match(listing, /<h1[^>]*>Blog<\/h1>/);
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
