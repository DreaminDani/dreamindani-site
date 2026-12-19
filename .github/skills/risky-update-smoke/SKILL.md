---
name: risky-update-smoke
description: Validate risky dependency or platform updates on dreamindani-site, from local production tests through a Netlify deploy-preview smoke check. Use for dependency updates, framework upgrades, deployment changes, and similar risky PRs.
---

# Risky update smoke check

1. Inspect the worktree and PR before making changes. Identify the dependency or platform changes, the PR's base and head, and any existing failing checks. Preserve unrelated work.
2. Use the repository's configured Node and pnpm versions. Run `pnpm install --frozen-lockfile` when dependencies need installing, then `pnpm test`. Investigate failures rather than accepting a green build alone. Do not expose `.env` values or other credentials.
3. Check `gh pr checks <number>` for CI and the Netlify deploy-preview status. If the preview is not ready, report that rather than claiming deployed validation. Use the preview URL for the **current PR commit**; do not assume an old preview is current.
4. Run the deployed smoke checker from the PR's checkout:

   ```sh
   node .github/skills/risky-update-smoke/scripts/check-preview.mjs https://deploy-preview-123--dreamindani-site.netlify.app
   ```

   It checks the main and unlinked pages, `/api/posts`, every published post, archived HTML, redirects, and missing routes. It uses live feeds on `/iam` instead of local test fixtures. It allows known Netlify preview injection and archive-link rewriting. Review any feed fallback or failures; do not silently mark new failures as known issues.

5. Report local tests, CI/deployment status, deployed results, and any limitations separately. `/talks/uxpa2023` is currently a known 404 and has a TODO in the local suite; report if its status changes. These HTTP checks do not exercise browser interactions, client-side navigation, or external embeds.

Do not merge, close, rebase, or push PRs unless requested or already authorized for the current task. If a preview is unavailable or access is denied, stop that part and report what could not be verified.
