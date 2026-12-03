# hibana

A Dropbox file index deployed on Vercel. It started from onedrive-vercel-index.

## Stack and commands

- **Stack:** Next.js 16 (pages router, Turbopack), React 19, Bun, Tailwind v4 (with `tailwind.config.ts`), SWR.
- **Commands:**
  - `bun run dev` serves on port 3000.
  - `bun run build`, then `bun run start`.
  - `bun run typecheck` and `bun run lint` (oxlint) must pass before a commit.
- **No test suite and no formatter.** Verify in a real browser. Wrap code at about 120 columns, as the code does.
- **Deployment.** The site runs on Vercel under Bun (`vercel.json`), so a clean `bun run build` is the check that it will deploy. The dev server alone doesn't prove it.

## How it fits together

- **One page.** Every address is served by `src/pages/l10n/[lang]/[[...path]].tsx`. `next.config.ts` rewrites each path to a language: the `lang` cookie first, then Accept-Language, then English. Page props depend only on the language, so links inside the drive navigate with `shallow` and load their data in the browser.
- **Data.** All data comes from the API routes in `src/pages/api`:
  - `/api/?path=` returns a folder's listing, or a file's details with a download link.
  - `raw` returns file content, or redirects to it.
  - `thumbnail`, `tracks`, `search` and `item` cover the rest.
- **Dropbox calls.** Every call goes through `src/utils/dropboxApi.ts`, which caches temporary links and metadata. API usage is a cost: reuse what is known, and answer a guaranteed failure (like a thumbnail for an audio file) without calling Dropbox.
- **Freshness.**
  - An edited file must show within a minute, so responses use the short `CACHE_CONTROL_HEADER` default.
  - Anything cached longer must sit at an address carrying the file's version (`&v=` content hash), and is cached only when the content matches it.
  - Protected responses are never cached publicly.
- **Protected folders.** A folder holding a `.password` file needs that password. The browser keeps its hash in localStorage and sends it as the `hibana-token` header. `.password` files are never listed, searched or served, and a protected folder's listings and files are never stored on disk or cached publicly.
- **Settings.** They are environment variables, read through `src/utils/env.ts` in `siteConfig.ts` (the site), `apiConfig.ts` (caching) and `dropboxApi.ts` (credentials). They are read once when the server starts, so restart the dev server after editing `.env.local`; its "Reload env" message isn't enough. Document every new one in README.md.

## Rules for every change

- **Translate every new string.** Every user-facing string goes through `t()` from `src/i18n`, and the English text is the key. Add a translation to each of the nine other files in `src/i18n/messages/`. `en.json` holds only plural forms.
- **Match the design.** New UI reuses the component classes in `src/styles/globals.css` (`btn`, `surface`, `kbd`, `menu-*`, …) and matches its neighbours' size, shape and text size. Add no one-off styles.
- **Keep it smooth.** How pages load, appear and move follows the `smooth-pages` skill (`.claude/skills/smooth-pages/`): nothing flickers, jumps or flips, and it is proven in a production build.
- **Comments say why,** in plain sentences.

## Verifying

- **Test Dropbox.** The app can't write to Dropbox. Make test files in `~/Library/CloudStorage/Dropbox/hibana-test`, which syncs. Its README.md says what each folder covers.
- **Real cases.** Create real test data instead of arguing about hypotheticals.
- **Production copy.** To test a production build, build a copy with `cp -cR` (an APFS clone). A symlinked `node_modules` breaks the Turbopack build.

## Working together

- **Branches and commits:**
  - Work on `main`, with no feature branches.
  - Commit or push only when asked.
- **Commit messages:** a plain-language title on what users get, a short body on what they saw and what changed, then the Co-Authored-By line.
- **Answers:** when asked whether something is the best it can be, measure, then answer with numbers and specific fixes to approve. Report what was verified, not what the code suggests.
- **Corrections:** when the user corrects how something looks or behaves, record the lesson here or in the relevant skill.
