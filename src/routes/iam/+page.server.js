import { env } from '$env/dynamic/private';
import { stringify } from 'querystring';
import Parser from 'rss-parser';

const collectionId = 0;
const RaindropParams = {
	perpage: 10
};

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

export async function load({ fetch }) {
	let readingList = [];
	let readingListError = null;
	try {
		const response = await fetch(
			`https://api.raindrop.io/rest/v1/raindrops/${collectionId}?${stringify(RaindropParams)}`,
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
		readingList = data.items;
	} catch (err) {
		readingListError = "Can't get recent reads";
		console.error(err); // output to netlify function log
	}

	/** @type {Array<{name: string, artist: string, album: string, image?: string, url?: string, date?: string, isoDate?: string, mbid?: string}>} */
	let nowPlaying = [];
	let nowPlayingError = null;
	try {
		const response = await fetch('https://lfm.xiffy.nl/d3sandoval');
		if (!response.ok) {
			throw new Error(`Recent listens feed cannot be retrieved (HTTP ${response.status}).`);
		}
		const feed = await feedParser.parseString(await response.text());
		nowPlaying = feed.items.slice(0, 12).map((item) => ({
			name: item.track,
			artist: item.artist,
			album: item.album,
			image: item.enclosure?.url,
			url: item.link,
			date: item.pubDate,
			isoDate: item.isoDate,
			mbid: item.mbid
		}));
	} catch (err) {
		nowPlayingError = "Can't get recent listens";
		console.error(err); // output to netlify function log
	}

	return {
		readingList,
		readingListError,
		nowPlaying,
		nowPlayingError
	};
}
