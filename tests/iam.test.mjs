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

function mockFetch(feedResponse) {
	return async (url, options) => {
		const parsed = new URL(url);
		if (parsed.hostname === 'api.raindrop.io') {
			assert.equal(options.headers.Authorization, 'Bearer test-token');
			return Response.json({ items: readingList });
		}
		assert.equal(parsed.protocol, 'https:');
		assert.equal(parsed.href, 'https://lfm.xiffy.nl/d3sandoval');
		return feedResponse();
	};
}

test('parses recent tracks and artwork from RSS, limiting the list to ten', async () => {
	const item = `<item>
		<link>https://www.last.fm/music/Artist/_/Track</link>
		<pubDate>Sat, 19 Dec 2026 03:01:00 -0000</pubDate>
		<enclosure url="https://example.com/art.jpg" type="image/jpeg"/>
		<lfm:track>Track &amp; More</lfm:track>
		<lfm:artist>Artist</lfm:artist>
		<lfm:album>Album</lfm:album>
		<lfm:mbid>track-id</lfm:mbid>
	</item>`;
	const xml = `<?xml version="1.0"?><rss version="2.0" xmlns:lfm="https://www.last.fm/api"><channel>${item.repeat(11)}</channel></rss>`;
	const result = await load({
		fetch: mockFetch(() => new Response(xml))
	});

	assert.equal(result.nowPlaying.length, 10);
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
		props: { data: { readingList: [], nowPlaying: tracks, nowPlayingError: null } }
	});

	assert.match(body, /src="https:\/\/example\.com\/art"/);
	assert.match(body, /src="\/placeholder\.png"/);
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
