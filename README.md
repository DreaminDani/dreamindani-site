# dreamindani-site

Personal site and blog for Dani Sandoval (dreamindani.com)

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```bash
pnpm run dev

# or start the server and open the app in a new browser tab
pnpm run dev -- --open
```

## Building

To create a production version of your app:

```bash
pnpm run build
```

You can preview the production build with `pnpm run preview`.

> This app is deployed with netlify but uses `adapater-auto` and avoids any netlify-specific functionality

## Testing

Use Node 22 (see `.nvmrc`), then run `pnpm test` for the production build, page smoke tests, and loader tests. Run `pnpm run test:smoke` for just the production build and smoke tests. The smoke tests use a local preview server and mock the external reading and music feeds; they do not test browser interactions or Netlify redirects.

Set `RAINDROP_TEST_TOKEN` in the deployment environment to enable the reading list on the I Am page.
The test suite also runs on pull requests and pushes to `main`.
