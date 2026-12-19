import { RAINDROP_TEST_TOKEN } from '$env/static/private';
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
	try {
		const response = await fetch(
			`https://api.raindrop.io/rest/v1/raindrops/${collectionId}?${stringify(RaindropParams)}`,
			{
				headers: {
					Accept: 'application/json',
					Authorization: `Bearer ${RAINDROP_TEST_TOKEN}`
				}
			}
		);
		if (!response.ok) {
			// NOT res.status >= 200 && res.status < 300
			throw new Error(`raindrops cannot be retrieved. error: ${response.statusText}`);
		}
		const data = await response.json();
		// console.log(data);
		if (data.items) {
			readingList = data.items;
		} else {
			throw new Error(`raindrops cannot be retrieved from ${JSON.toString(data)}`);
		}
	} catch (err) {
		console.log(err); // output to netlify function log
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
		nowPlaying = feed.items.slice(0, 10).map((item) => ({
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
		nowPlaying,
		nowPlayingError
	};
}
