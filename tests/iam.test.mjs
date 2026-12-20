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
const { load } = await server.ssrLoadModule('/src/routes/iam/+page.server.js');
const { default: Page } = await server.ssrLoadModule('/src/routes/iam/+page.svelte');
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
	const result = await load({
		fetch: mockFetch(() => new Response(xml))
	});

	assert.equal(result.nowPlaying.length, 12);
	assert.deepEqual(result.nowPlaying[0], {
		name: 'Track & More',
		artist: 'Artist',
		album: 'Album',
		image: 'https://example.com/art.jpg',
		url: 'https://www.last.fm/music/Artist/_/Track',
		date: 'Sat, 19 Dec 2026 03:01:00 -0000',
		isoDate: '2026-12-19T03:01:00.000Z',
		mbid: 'track-id'
	});
	assert.deepEqual(result.readingList, readingList);
	assert.equal(result.readingListError, null);
	assert.equal(result.nowPlayingError, null);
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
	const { body } = render(Page, {
		props: {
			data: { readingList: [], readingListError: null, nowPlaying: tracks, nowPlayingError: null }
		}
	});

	assert.match(body, /src="https:\/\/example\.com\/art"/);
	assert.match(body, /src="\/placeholder\.png"/);
});

test('renders reading items as external cards, including items without excerpts', () => {
	const { body } = render(Page, {
		props: {
			data: {
				readingList: [
					{ title: 'First read', link: 'https://example.com/first', excerpt: 'A short summary.' },
					{ title: 'Second read', link: 'https://example.com/second' }
				],
				readingListError: null,
				nowPlaying: [],
				nowPlayingError: null
			}
		}
	});

	assert.match(body, /class="reading-card[^"]*"[^>]*href="https:\/\/example\.com\/first"/);
	assert.match(body, /rel="noopener noreferrer nofollow"/);
	assert.match(body, /<h2>First read<\/h2>/);
	assert.match(body, /<p>A short summary\.<\/p>/);
	assert.match(body, /<h2>Second read<\/h2>/);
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
	const { body } = render(Page, {
		props: {
			data: { readingList: [], readingListError: null, nowPlaying: tracks, nowPlayingError: null }
		}
	});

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
		const result = await load({ fetch: mockFetch(feed, response) });
		assert.deepEqual(result.readingList, []);
		assert.equal(result.readingListError, "Can't get recent reads");
		assert.equal(result.nowPlaying[0].name, 'Track');
		assert.equal(result.nowPlayingError, null);
		const { body } = render(Page, { props: { data: result } });
		assert.match(body, /role="status"[^>]*>Can(?:'|&#39;|&#x27;)t get recent reads/);
		assert.doesNotMatch(body, /No recent reads found/);
	}
});

test('renders an empty reading list without treating it as a feed error', async () => {
	const result = await load({
		fetch: mockFetch(
			() => new Response('<rss version="2.0"><channel></channel></rss>'),
			() => Response.json({ items: [] })
		)
	});
	assert.deepEqual(result.readingList, []);
	assert.equal(result.readingListError, null);
	const { body } = render(Page, { props: { data: result } });
	assert.match(body, /No recent reads found\./);
	assert.doesNotMatch(body, /get recent reads/);
});

test('reports feed errors without losing reading items', async (t) => {
	t.mock.method(console, 'error', () => {});
	for (const response of [
		() => new Response('unavailable', { status: 503 }),
		() => new Response('<rss><broken>'),
		() => new Response('not an RSS feed')
	]) {
		const result = await load({
			fetch: mockFetch(response)
		});
		assert.deepEqual(result.nowPlaying, []);
		assert.deepEqual(result.readingList, readingList);
		assert.equal(result.nowPlayingError, "Can't get recent listens");
	}
});

test('reports other Last.fm failures without losing reading items', async (t) => {
	t.mock.method(console, 'error', () => {});
	const result = await load({
		fetch: mockFetch(() => {
			throw new Error('network unavailable');
		})
	});

	assert.deepEqual(result.nowPlaying, []);
	assert.deepEqual(result.readingList, readingList);
	assert.equal(result.nowPlayingError, "Can't get recent listens");
});
