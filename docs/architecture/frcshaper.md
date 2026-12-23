# FRCShaper

## Purpose

Points people at FRCShaper, the Onshape extension, from a tab of its own. The
page is FRCShaper's homepage hero: its name, one sentence, the **Add to
Chrome** button with its browser menu, and the FRC parts you can throw,
mate and assemble behind them. **Learn More** opens frcshaper.org.

It is a link out, not a tool. It acts on nothing in Onshape, works standalone
and signed out, and stores nothing but its click event.

## Invariants

- The page's words and behavior are the site's. Its files under
  `public/frcshaper/` other than `index.html` are copies of the site's build,
  never edited here.
- Only a click on the store button is recorded, and only a signed-in one.
- A click records at most one event, and a failure to record is dropped.
- The tab has no feedback topic: reports from it go to the app's.

## Failure and recovery

- **The site's code changes**: the copies here go stale. Copy
  `js/bg-parts.js`, `js/theme.js`, `js/nav.js`, `site.css` (its `/fonts/` urls
  rewritten to `/frcshaper/fonts/`) and `fonts/` from a fresh
  `FRCShaper-site/site/dist`.
- **Recording fails**: nothing shows; the store opened anyway.

## Decisions

- **An iframe of the site's own build, not a port.** The parts read the whole
  window: its size, pointer, keys, scroll and `document.body`. In an iframe
  they run unchanged, and the page matches the site.
- **Files of the app's own origin, not frcshaper.org framed.** The site has no
  page of the hero alone, and its own page would carry the rest of the
  homepage.
- **The app records the click, not the page.** The page posts a message and
  the app calls its API through `api-client.ts`, as every other call does.
