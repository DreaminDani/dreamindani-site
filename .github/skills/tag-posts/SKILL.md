---
name: tag-posts
description: Review and tag new or changed blog posts and maintain related search synonyms. Use when adding or reviewing post keywords, auto-tagging posts, or updating the posts page's topic search.
---

# Tag blog posts

1. Identify the posts in scope from the request. If none are named, inspect the worktree for new or changed `src/content/posts/*.md` files; do not retag the whole archive unless asked. Preserve existing work and read each scoped post's frontmatter and full content before choosing tags.
2. Inspect existing `keywords` across the posts and the matching logic in `src/lib/posts.js`. Add a few useful, content-supported keywords, reusing existing spelling and capitalization wherever possible. Create a new tag only when existing tags do not express a significant subject. Avoid speculative or incidental topics and unnecessary near-duplicates.
   Use `Vision Loss` as the keyword for blindness and low vision; keep those terms as search synonyms rather than separate keywords.
3. Keep the existing first keyword, order, and other metadata intact: the first keyword is shown on featured cards. Do not remove a user's tags or change publication status. When a new post has no keywords, choose a suitable primary keyword first.
4. For new or relevant existing tags, update the synonym groups in `src/lib/posts.js` with common search terms, abbreviations, and genuine equivalents that help readers discover them. Reuse an existing group when appropriate; do not make unrelated concepts synonyms or create a tag solely to add a synonym. The options must remain real post keywords, and selecting a suggestion must still filter to that exact keyword.
5. Add focused cases to `tests/posts.test.mjs` for new synonym behavior, including partial or case-insensitive queries and exact selection as appropriate. Run `node --test tests/posts.test.mjs`, lint and format checks for any changed code, and `pnpm run test:smoke` after frontmatter changes. Report pre-existing failures separately. Do not commit unless asked.
