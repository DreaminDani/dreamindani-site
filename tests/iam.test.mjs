import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { render } from 'svelte/server';
import { createServer } from 'vite';

process.env.RAINDROP_TEST_TOKEN = 'test-token';

const server = await createServer({
	server: { middlewareMode: true },
	appType: 'custom',
	logLevel: 'silent'
});
const { GET } = await server.ssrLoadModule('/src/routes/api/iam/[feed]/+server.js');
const { default: Page } = await server.ssrLoadModule('/src/routes/iam/+page.svelte');
const { default: ListeningList } = await server.ssrLoadModule(
	'/src/routes/iam/ListeningList.svelte'
);
const { default: ReadingList } = await server.ssrLoadModule('/src/routes/iam/ReadingList.svelte');
after(() => server.close());

const readingList = [{ title: 'Reading', link: 'https://example.com' }];

function mockFetch(feedResponse, raindropResponse = () => Response.json({ items: readingList })) {
	return async (url, options) => {
		const parsed = new URL(url);
		if (parsed.hostname === 'api.raindrop.io') {
			assert.equal(options.headers.Authorization, 'Bearer test-token');
			return raindropResponse();
		}
		assert.equal(parsed.protocol, 'https:');
		assert.equal(parsed.href, 'https://lfm.xiffy.nl/d3sandoval');
		return feedResponse();
	};
}

async function resolvedLoad(fetch) {
	const [readingResponse, listeningResponse] = await Promise.all([
		GET({ params: { feed: 'reading' }, fetch }),
		GET({ params: { feed: 'listening' }, fetch })
	]);
	const [readingList, nowPlaying] = await Promise.all([
		readingResponse.json(),
		listeningResponse.json()
	]);
	return {
		readingList,
		nowPlaying,
		readingStatus: readingResponse.status,
		listeningStatus: listeningResponse.status
	};
}

test('renders skeletons for all reading and listening slots', () => {
	const { body } = render(Page);
	assert.match(body, /Loading recent listens/);
	assert.match(body, /Loading recent reads/);
	assert.equal((body.match(/h-24 w-24 shrink-0/g) || []).length, 12);
	assert.equal((body.match(/rounded-3xl border/g) || []).length, 10);
});

test('rejects unknown IAM feeds', async () => {
	await assert.rejects(GET({ params: { feed: 'constructor' }, fetch }), { status: 404 });
});

test('parses recent tracks and artwork from RSS, limiting the list to twelve', async () => {
	const item = `<item>
		<link>https://www.last.fm/music/Artist/_/Track</link>
		<pubDate>Sat, 19 Dec 2026 03:01:00 -0000</pubDate>
		<enclosure url="https://example.com/art.jpg" type="image/jpeg"/>
		<lfm:track>Track &amp; More</lfm:track>
		<lfm:artist>Artist</lfm:artist>
		<lfm:album>Album</lfm:album>
		<lfm:mbid>track-id</lfm:mbid>
	</item>`;
	const xml = `<?xml version="1.0"?><rss version="2.0" xmlns:lfm="https://www.last.fm/api"><channel>${item.repeat(13)}</channel></rss>`;
	const result = await resolvedLoad(mockFetch(() => new Response(xml)));

	assert.equal(result.nowPlaying.items.length, 12);
	assert.deepEqual(result.nowPlaying.items[0], {
		name: 'Track & More',
		artist: 'Artist',
		album: 'Album',
		image: 'https://example.com/art.jpg',
		url: 'https://www.last.fm/music/Artist/_/Track',
		date: 'Sat, 19 Dec 2026 03:01:00 -0000',
		isoDate: '2026-12-19T03:01:00.000Z',
		mbid: 'track-id'
	});
	assert.deepEqual(result.readingList.items, readingList);
	assert.equal(result.readingList.error, null);
	assert.equal(result.nowPlaying.error, null);
});

test('renders album art and falls back when artwork is missing', () => {
	const tracks = [
		{
			name: 'Track',
			artist: 'Artist',
			album: 'Album',
			url: 'https://example.com/track',
			image: 'https://example.com/art'
		},
		{
			name: 'Track without artwork',
			artist: 'Artist',
			album: 'Album',
			url: 'https://example.com/track2'
		}
	];
	const { body } = render(ListeningList, { props: { items: tracks } });

	assert.match(body, /src="https:\/\/example\.com\/art"/);
	assert.match(body, /src="\/placeholder\.png"/);
});

test('renders reading items as external cards, including items without excerpts', () => {
	const { body } = render(ReadingList, {
		props: {
			items: [
				{ title: 'First read', link: 'https://example.com/first', excerpt: 'A short summary.' },
				{ title: 'Second read', link: 'https://example.com/second' }
			]
		}
	});

	assert.match(body, /class="reading-card[^"]*"[^>]*href="https:\/\/example\.com\/first"/);
	assert.match(body, /rel="noopener noreferrer nofollow"/);
	assert.match(body, /<h2[^>]*>First read<\/h2>/);
	assert.match(body, /<p[^>]*>A short summary\.<\/p>/);
	assert.match(body, /<h2[^>]*>Second read<\/h2>/);
	assert.doesNotMatch(body, /Read more/);
});

test('renders listening timestamps in Denver time, including daylight saving transitions', () => {
	const tracks = [
		{ date: 'Sat, 19 Dec 2026 03:01:00 -0000', isoDate: '2026-12-19T03:01:00.000Z' },
		{ date: 'Wed, 01 Jul 2026 04:30:45 +0000', isoDate: '2026-07-01T04:30:45.000Z' },
		{ date: 'Sun, 08 Mar 2026 08:59:00 +0000', isoDate: '2026-03-08T08:59:00.000Z' },
		{ date: 'Sun, 08 Mar 2026 09:00:00 +0000', isoDate: '2026-03-08T09:00:00.000Z' },
		{ date: 'Sat, 19 Dec 2026 03:01:00 -0000' },
		{ date: 'Unknown date' }
	].map((track) => ({ name: 'Track', artist: 'Artist', album: 'Album', ...track }));
	const { body } = render(ListeningList, { props: { items: tracks } });

	assert.match(body, /datetime="2026-12-19T03:01:00\.000Z">Fri, 18 Dec 2026 20:01 MST<\/time>/);
	assert.match(body, /datetime="2026-07-01T04:30:45\.000Z">Tue, 30 Jun 2026 22:30 MDT<\/time>/);
	assert.match(body, /datetime="2026-03-08T08:59:00\.000Z">Sun, 8 Mar 2026 01:59 MST<\/time>/);
	assert.match(body, /datetime="2026-03-08T09:00:00\.000Z">Sun, 8 Mar 2026 03:00 MDT<\/time>/);
	assert.match(body, />Fri, 18 Dec 2026 20:01 MST<\/time>/);
	assert.match(body, />Unknown date<\/time>/);
});

test('reports Raindrop failures while preserving recent listens', async (t) => {
	t.mock.method(console, 'error', () => {});
	const feed = () =>
		new Response(
			'<rss version="2.0" xmlns:lfm="https://www.last.fm/api"><channel><item><lfm:track>Track</lfm:track><lfm:artist>Artist</lfm:artist><lfm:album>Album</lfm:album></item></channel></rss>'
		);
	for (const response of [
		() => new Response('unavailable', { status: 503 }),
		() => new Response('invalid json'),
		() => Response.json({}),
		() => Response.json({ items: 'invalid' }),
		() => {
			throw new Error('network unavailable');
		}
	]) {
		const result = await resolvedLoad(mockFetch(feed, response));
		assert.deepEqual(result.readingList.items, []);
		assert.equal(result.readingList.error, "Can't get recent reads");
		assert.equal(result.readingStatus, 502);
		assert.equal(result.nowPlaying.items[0].name, 'Track');
		assert.equal(result.nowPlaying.error, null);
		assert.equal(result.listeningStatus, 200);
	}
});

test('renders an empty reading list without treating it as a feed error', async () => {
	const result = await resolvedLoad(
		mockFetch(
			() => new Response('<rss version="2.0"><channel></channel></rss>'),
			() => Response.json({ items: [] })
		)
	);
	assert.deepEqual(result.readingList.items, []);
	assert.equal(result.readingList.error, null);
	assert.equal(result.readingStatus, 200);
});

test('reports feed errors without losing reading items', async (t) => {
	t.mock.method(console, 'error', () => {});
	for (const response of [
		() => new Response('unavailable', { status: 503 }),
		() => new Response('<rss><broken>'),
		() => new Response('not an RSS feed')
	]) {
		const result = await resolvedLoad(mockFetch(response));
		assert.deepEqual(result.nowPlaying.items, []);
		assert.deepEqual(result.readingList.items, readingList);
		assert.equal(result.nowPlaying.error, "Can't get recent listens");
		assert.equal(result.listeningStatus, 502);
	}
});

test('reports other Last.fm failures without losing reading items', async (t) => {
	t.mock.method(console, 'error', () => {});
	const result = await resolvedLoad(
		mockFetch(() => {
			throw new Error('network unavailable');
		})
	);

	assert.deepEqual(result.nowPlaying.items, []);
	assert.deepEqual(result.readingList.items, readingList);
	assert.equal(result.nowPlaying.error, "Can't get recent listens");
});
