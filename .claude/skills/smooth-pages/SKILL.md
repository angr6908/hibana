---
name: smooth-pages
description: How hibana pages should load and appear (nothing flickers, jumps or flips), and how to prove it in a real browser. Use when changing loading states, previews, the navbar or breadcrumb, folder listings, fonts, or the caching of API responses, or when asked whether something is fast, optimized or flicker-free.
---

# Smooth pages

Everything appears once, in its final place and size, and then nothing on the page moves or changes. "Optimized" means measured, not assumed.

## Done means

Check each of these in a production build, in every situation below that the change touches:

- **First frame is final.** The first painted frame shows the final labels and states. Nothing flips after it, such as "Ctrl" to "⌘", "List" to "Grid", or a placeholder to content of a different size.
- **Only new content moves things.** There are no layout shifts, except content arriving below what is already shown.
- **Short waits are invisible.** No loading card or spinner shows for a wait under 300ms.
- **Every speed or smoothness claim has numbers.** Measure before and after, in the same situation, from the frame log, not from reading the code.
- **Every setting earns its place.** A change that measures no difference is reverted.
- **The rest of the routine is clean.** Types and lint pass, and the screenshots at each width look right.

## Situations to test

Each of this site's flickers showed up in only one of these situations:

- **Entry points:**
  - direct visit by address, with a cold cache and with a warm one;
  - in-app navigation by link, and hover then click;
  - back and forward;
  - closing the tab and opening the page again (`--reopen`).
- **Widths:** 360, 390, 640, 768, 1024 and 1440px.
- **Slow device:** `--cpu=4 --latency=100`.
- **Data:**
  - both layouts (List and Grid);
  - empty, short and long folders, a folder with a README, and long names;
  - each preview type touched (picture, video, text);
  - protected paths.

## Method

1. **Reproduce and measure** before changing anything, in the situation the user describes.
2. **Find the cause** in the frame log and screenshots, such as a request that starts late, a value the server can't know, or a decode that lands after the paint.
3. **Fix it at its source.** Load earlier, know it before the first paint, or cache it. Don't hide the symptom with a fade or a delay that makes the page slower.
4. **Measure again** in the same situations, then in the others the change touches.
5. **Look at the screenshots**, not only the numbers.
6. **Clean the diff:** remove dead code and settings that made no difference, and update comments to match.

## Rules that hold here

- **Short waits show nothing.** Loading states use `show-after-wait` (`LoadingContainer`, `Loading delayed`). A loading state and what replaces it share the same card and line (`StatusMessage`), so one turns into the other in place.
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
- **Known gaps:**
  - On a reopen, grid thumbnails come in one frame after their tiles.
  - The footer is pushed down when a README arrives.

## Tools

- **Production build only.** The dev server hides the page until its CSS loads, which hides the very frames that flicker. Build a copy so the dev server's `.next` is untouched:
  ```sh
  S=<scratchpad>
  cp -cR . $S/prod && rm -rf $S/prod/.next
  (cd $S/prod && bun run build && bunx next start -p 3001)
  ```
- **Record frames** with `frames.mjs` (next to this file). The project doesn't include `playwright-core`, so copy the script into a scratch folder and run `bun add playwright-core` there; it drives the installed Chrome.
  - **What it logs:** frame by frame, what the page shows (navbar text, loading status, item and picture counts, main height, footer position), plus layout shifts and paints, on the page's clock. It also saves screenshots named by page time.
  - **Options:** `--reopen` opens the URL, closes the tab, and opens it again with the same cache and storage. `--before='<js>'` sets a preference first.
  - **Repeat it:** run 5–10 times. The frame painted before hydration only shows up in some runs.
  - **Trust frames over paint timing:** Chrome's paint timing can miss a frame that the screenshots show.
- **Test data:** the app has no Dropbox write scope, so create files through the sync folder `~/Library/CloudStorage/Dropbox/murakumo-test`. A path that doesn't exist is fine for testing the navbar alone.

## Working with the user

- **Before acting:** when asked whether something is optimized, measure first. Then say what's left, with numbers, and propose specific fixes. Act once the user agrees.
- **Reporting:** report results from the frame log and screenshots, not from reading the code.
- **Committing:** commit or push only when asked.
- **Commit messages:** a plain-language title, then a short body on what users saw and what changed.
- **Code comments:** plain sentences that say why.
- **Corrections:** when the user corrects how something looks or behaves, add the lesson to this skill.
