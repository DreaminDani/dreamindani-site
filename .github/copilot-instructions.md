# Repository guidance

## Stack and commands

- This is a SvelteKit 2 / Svelte 5 personal site and blog, using Vite, mdsvex, Tailwind CSS, and the SvelteKit auto adapter. It is deployed on Netlify without Netlify-specific APIs.
- Use pnpm for repository commands. Dependencies are recorded in `pnpm-lock.yaml`.

```bash
pnpm install
pnpm run dev                 # Development server
pnpm run dev -- --open       # Development server and open a browser
pnpm run build               # Production build
pnpm run preview             # Preview the production build
pnpm run check               # Svelte sync and svelte-check
pnpm run check:watch         # svelte-check in watch mode
pnpm run lint                # ESLint, then Prettier check
pnpm run format              # Format the repository with Prettier
```

For a one-file lint or formatting check:

```bash
pnpm exec eslint path/to/file
pnpm exec prettier --check path/to/file
```

The I am page loader has Node.js built-in tests; run them with `node --test tests/iam.test.mjs`. There is no test script in `package.json`.

## Architecture

- `src/routes/` is the SvelteKit route tree. `+page.js` and `+page.server.js` export route loaders, `+server.js` exports HTTP handlers, and `+page.svelte` renders route data.
- `src/content/` contains mdsvex Markdown/Svelte content. `src/content/posts/*.md` is discovered dynamically by `/src/routes/api/posts/+server.js`; portfolio and general pages import Markdown components directly.
- mdsvex is configured to preprocess both `.md` and `.svx` files. Markdown frontmatter is exposed as the `metadata` export of a content module.
- Blog routes use two stages:
  - `GET /api/posts` glob-imports `src/content/posts/*.md`, filters posts with `published: true`, applies optional `slug` metadata, and sorts by date descending.
  - `/posts/[postid]` fetches that listing, matches the slug, and dynamically imports the corresponding Markdown module for `content` and `meta`.
- The portfolio page combines `src/content/portfolio/_index.md` with the company/image data in `src/lib/components/layout/portfolio/portfolio.json`.
- Shared layout and presentation components live under `src/lib/components/layout/`; reusable UI primitives live under `src/lib/components/ui/`. `src/lib/utils.js` contains shared helpers such as `cn` and `formatDate`.
- `src/app.css` defines theme CSS variables and Tailwind base styles. `tailwind.config.js` maps those variables to semantic color names and includes the typography plugin.
- `vite.config.js` enables SvelteKit and `@sveltejs/enhanced-img`.

## Content and route conventions

- Add blog posts directly under `src/content/posts/` as Markdown files. Include frontmatter used by the post listing/detail pages:

  ```yaml
  ---
  title: 'Post title'
  description: 'Post summary'
  date: YYYY-MM-DD
  slug: /optional-custom-slug
  categories:
    - Category
  published: true
  ---
  ```

  `slug` is optional. If absent, the API derives `/posts/<filename>`; if present, the posts page currently links with `/posts/{post.slug}`. Keep custom slugs in the leading-slash form shown in existing posts and expect the API to normalize either form.

- A post is omitted when `published` is not truthy. Keep dates parseable and sort chronologically with ISO dates.
- Update `src/lib/components/layout/portfolio/portfolio.json` when changing the portfolio card list; the Markdown index at `src/content/portfolio/_index.md` is separate narrative content.
- The route in `src/routes/posts/[postid]/+page.js` derives the filename from the discovered post path, so a post slug change must update frontmatter or discovery behavior consistently rather than relying only on route edits.

## Code conventions

- Import repository modules through the `$lib` alias, as used throughout `src/routes` and `src/lib`.
- Prettier is configured for tabs, single quotes, no trailing commas, and a 100-character print width. Format Svelte and Markdown-oriented changes with `pnpm run format`.
- The codebase mixes Svelte 5 runes (`$props`, `{@render ...}`) with legacy Svelte component syntax (`export let data`). Match the surrounding file's style; do not mix patterns unnecessarily within one component.
- Use semantic Tailwind theme classes such as `bg-background`, `text-foreground`, `text-muted-foreground`, and `text-link` instead of hard-coded theme colors when extending existing UI.
- For Tailwind class merging, use `cn` from `$lib/utils.js`; `cn` combines `clsx` and `tailwind-merge`.
- UI primitives in `src/lib/components/ui/` are local component-module implementations. Add or modify their exports through each component directory's `index.js`, as the existing `Card`, `Button`, and carousel patterns do.
- Preserve accessible link behavior for external links (`target="_blank"` with `rel="noopener noreferrer"`), and use the existing `Prose` layout for Markdown-rendered content.
