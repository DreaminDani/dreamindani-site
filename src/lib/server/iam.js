import { env } from '$env/dynamic/private';
import Parser from 'rss-parser';

const collectionId = 0;
const raindropParams = new URLSearchParams({ perpage: '10' });

const feedParser = new Parser({
	customFields: {
		item: [
			['lfm:track', 'track'],
			['lfm:artist', 'artist'],
			['lfm:album', 'album'],
			['lfm:mbid', 'mbid']
		]
	}
});

/** @param {typeof fetch} fetch */
export async function getReadingList(fetch) {
	try {
		const response = await fetch(
			`https://api.raindrop.io/rest/v1/raindrops/${collectionId}?${raindropParams}`,
			{
				headers: {
					Accept: 'application/json',
					Authorization: `Bearer ${env.RAINDROP_TEST_TOKEN}`
				}
			}
		);
		if (!response.ok) {
			throw new Error(`Raindrops cannot be retrieved (HTTP ${response.status}).`);
		}
		const data = await response.json();
		if (!Array.isArray(data?.items)) {
			throw new Error('Raindrops response does not contain an items array.');
		}
		return { items: data.items, error: null };
	} catch (err) {
		console.error(err); // output to netlify function log
		return { items: [], error: "Can't get recent reads" };
	}
}

/** @param {typeof fetch} fetch */
export async function getRecentListens(fetch) {
	try {
		const response = await fetch('https://lfm.xiffy.nl/d3sandoval');
		if (!response.ok) {
			throw new Error(`Recent listens feed cannot be retrieved (HTTP ${response.status}).`);
		}
		const feed = await feedParser.parseString(await response.text());
		const items = feed.items.slice(0, 12).map((item) => ({
			name: item.track,
			artist: item.artist,
			album: item.album,
			image: item.enclosure?.url,
			url: item.link,
			date: item.pubDate,
			isoDate: item.isoDate,
			mbid: item.mbid
		}));
		return { items, error: null };
	} catch (err) {
		console.error(err); // output to netlify function log
		return { items: [], error: "Can't get recent listens" };
	}
}
