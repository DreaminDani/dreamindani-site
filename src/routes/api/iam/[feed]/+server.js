import { getReadingList, getRecentListens } from '$lib/server/iam.js';
import { error, json } from '@sveltejs/kit';

export async function GET({ params, fetch }) {
	let result;
	if (params.feed === 'reading') result = await getReadingList(fetch);
	else if (params.feed === 'listening') result = await getRecentListens(fetch);
	else error(404, 'Unknown feed');
	return json(result, { status: result.error ? 502 : 200 });
}
