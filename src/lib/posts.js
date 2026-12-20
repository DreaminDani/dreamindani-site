/**
 * @typedef {{ title: string, description: string, slug: string, date: string, keywords?: string[], featured?: boolean }} Post
 */

/**
 * @template {Post} T
 * @param {T[]} posts
 * @returns {T[]}
 */
export function selectFeaturedPosts(posts) {
	const byDate = [...posts].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
	const latestNewsletter = byDate.find((post) => post.keywords?.includes('Newsletter'));
	return byDate.filter((post) => post.featured === true || post === latestNewsletter);
}

/**
 * @param {Post[]} posts
 * @returns {string[]}
 */
export function getPostKeywords(posts) {
	const keywords = posts.flatMap((post) => post.keywords?.map((keyword) => keyword.trim()) ?? []);
	return [...new Set(keywords.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en'));
}

const synonyms = [
	['Accessibility', 'A11y', 'accessible', 'disability', 'disabilities', 'inclusive design'],
	['Blindness', 'Vision Loss', 'blind', 'low vision', 'sight'],
	['AI', 'artificial intelligence', 'machine learning', 'generative ai', 'llm'],
	['Video Games', 'gaming', 'games'],
	['Games Critique', 'Game Review', 'game reviews', 'game criticism'],
	['Events/Conferences', 'conference', 'events', 'talks', 'workshops'],
	['Opinions', 'opinion', 'perspective', 'thoughts', 'commentary'],
	['Design', 'UX/UI', 'user experience', 'user interface'],
	['UX Research', 'user research', 'usability testing', 'user interviews'],
	['Design Careers', 'Career Growth', 'Career', 'jobs', 'professional development'],
	['Interview', 'interviews', 'hiring', 'recruiting'],
	['Portfolios', 'portfolio', 'case studies'],
	['Software Development', 'programming', 'coding', 'web development'],
	['Design Systems', 'Design System', 'component library', 'style guide'],
	['Tools', 'Design Tools', 'apps', 'software'],
	['Team Culture', 'Balanced Team', 'collaboration', 'teamwork'],
	['Information Architecture', 'taxonomy', 'organization'],
	['Books', 'reading', 'literature'],
	['Music', 'songs', 'audio'],
	['Photography', 'photos', 'film photography'],
	['Reviews', 'review', 'critique'],
	['Newsletter', 'Bookmark Beat', 'digest'],
	['JWST', 'james webb', 'telescope', 'space']
];

/** @param {string} value */
function normalizeKeyword(value) {
	return value
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();
}

/**
 * @param {string[]} keywords
 * @param {string} query
 * @returns {string[]}
 */
export function matchPostKeywords(keywords, query) {
	const search = normalizeKeyword(query);
	if (!search) return keywords;

	return keywords.filter((keyword) => {
		const normalized = normalizeKeyword(keyword);
		if (normalized.includes(search)) return true;
		return synonyms.some(
			(group) =>
				group.some((term) => normalizeKeyword(term) === normalized) &&
				group.some((term) => normalizeKeyword(term).includes(search))
		);
	});
}

/**
 * @template {Post} T
 * @param {T[]} posts
 * @param {string} query
 * @param {string} [selectedKeyword]
 * @returns {T[]}
 */
export function filterPosts(posts, query, selectedKeyword = '') {
	if (!normalizeKeyword(query)) return posts;
	const matches = new Set(
		selectedKeyword ? [selectedKeyword] : matchPostKeywords(getPostKeywords(posts), query)
	);
	return posts.filter((post) => post.keywords?.some((item) => matches.has(item.trim())));
}
