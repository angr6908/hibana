---
name: smooth-pages
description: How hibana pages should load and appear (nothing flickers, jumps or flips), and how to prove it in a real browser. Use when changing loading states, previews, the navbar or breadcrumb, folder listings, fonts, or the caching of API responses, or when asked whether something is fast or flicker-free.
---

# Smooth pages

The bar: everything appears once, in its final place and size, and then nothing on the page moves or changes. "Optimized" means measured, not assumed.

## Rules

- **Short waits show nothing.** Loading cards and spinners use `show-after-wait` (hidden for 300ms): `LoadingContainer`, `Loading delayed`. A loading state and what replaces it share the same card and line (`StatusMessage`), so one turns into the other in place.
- **Never paint a server guess that then flips.** What only the browser knows (platform, chosen layout, saved data) is either:
  - set before the first paint by the inline script at the top of `_document`'s head, as a mark on `<html>` that CSS reads through a Tailwind `@custom-variant` (`mac:`, `grid-layout:`); or
  - read in `useLayoutEffect`, which runs after hydration but before the browser paints. Never use `useEffect` for this.

  Server HTML is painted before hydration on about 4 in 10 loads, even with cached JS.
- **Start work early.** The head script (placed above every stylesheet) starts the listing request, a video's poster, and the page marks. Breadcrumb placement runs as an inline script after `<Main />`. In-app links preload on hover or press (`preloadOnIntent`).
- **Remember what is safe to remember.** Folder listings go to localStorage (`rememberedFolders`), so a reopened folder shows at once, then becomes the fresh listing. Never remember file data (its download links expire) or protected folders.
- **Cache by version.** A URL carrying the content hash (`&v=`) is `immutable` for a year, but only when the bytes served match that hash. Never cache a redirect to a Dropbox temporary link. Unversioned responses keep the short default.
- **Pictures and media** appear at their final size from the start, using dimensions from Dropbox (`file.dimensions`) or the already-drawn thumbnail. Request a thumbnail only when `hasThumbnail(name)` says the file has one.
- **Fonts** come from `next/font` in `siteFonts.ts`, loaded in `_app`, so they are preloaded and ready at first paint.
- **Text** sizes match their surroundings (body and list text are 14px). Long names show in full; the path scrolls as one strip.

## Proving it

- **Production build only.** The dev server hides the page until its CSS loads, which hides the very frames that flicker. Build a copy so the dev server's `.next` is untouched:
  ```sh
  S=<scratchpad>
  cp -cR . $S/prod && rm -rf $S/prod/.next
  (cd $S/prod && bun run build && bunx next start -p 3001)
  ```
- **Record frames** with `frames.mjs` (next to this file). The project doesn't include `playwright-core`, so copy the script into a scratch folder and run `bun add playwright-core` there; it drives the installed Chrome. It logs, frame by frame:
  - what the page shows: navbar text, loading status, item and image counts, main height, footer position;
  - layout shifts and paints, on the page's clock;
  - screenshots named by page time.

  `--reopen` opens the URL, closes the tab, and opens it again with the same cache and storage. Run it several times: the frame painted before hydration only shows up in some runs.
- **Test data:** the app has no Dropbox write scope, so create files through the sync folder `~/Library/CloudStorage/Dropbox/murakumo-test`.

## Working with the user

- **Before acting:** reproduce the problem first, then show before and after numbers.
- **Committing:** commit or push only when asked.
- **Commit messages:** a plain-language title, then a short body on what users saw and what changed.
- **Code comments:** plain sentences that say why.
