# Get FRCShaper

## Purpose

Points people at FRCShaper, the Onshape extension, from a tab of its own. The
page is FRCShaper's homepage hero: its name, one sentence, the **Add to
Chrome** button with its browser menu, and the FRC parts you can throw,
mate and assemble behind them. **Learn More** opens frcshaper.org.

It is a link out, not a tool. It acts on nothing in Onshape, works standalone
and signed out, and stores nothing but its click event.

## Code map

`src/frontend/routes/app/frcshaper.tsx`

```ts
// The site's page in an iframe, in the app's theme; records its store clicks.
function FrcShaperPage(): ReactNode;
```

`src/frontend/features/frcshaper/queries.ts`

```ts
/** What the FRCShaper page posts to the app when a store button is clicked. */
const FRCSHAPER_CLICK_MESSAGE = "frcshaper-store-click";

/** Tracking only, so a failure is dropped: the store opened either way. */
function recordFrcShaperClick(): void;
```

`src/frontend/lib/app-tab.ts`

```ts
// Files Get FRCShaper under Extensions in the page picker.
function isExtensionTab(tab: UtilityTab): boolean;
```

`src/frontend/features/frcshaper/navigation.ts`

```ts
function useIsFrcShaper(): boolean;
// Until somebody first opens it, standalone too, since it works there.
function useIsFrcShaperNew(): boolean;
```

`src/frontend/features/frcshaper/components/frcshaper-logo.tsx`

```ts
// FRCShaper's logo as a Phosphor `Icon`, in its own colors.
const FrcShaperLogo: Icon;
```

`src/backend/features/frcshaper/routes.ts`

```text
POST /api/frcshaper/click    204, signed in only
```

`public/frcshaper/` holds the page itself: `index.html`, written for the app,
and the site's own built `bg-parts.js` (the parts), `theme.js`, `nav.js` (the
store button's menu), `site.css` and fonts, copied from
`FRCShaper-site/site/dist`.

## Storage

- `localStorage` `frcshaper-site-theme`: the page's theme, set from the app's
  on every load.
- `localStorage` `frcshaper-site-store`: the browser last picked from the store
  button's menu, as the site keeps it.
- The `FRCSHAPER_CLICK` event and its `daily_feature_users` row; see
  [analytics.md](./analytics.md).
- KV `seen-hints:` — `Hint.OPENED_FRCSHAPER`, once the user has opened the
  page; see [auth.md](./auth.md).

## Flows

### Finding the page

1. The page picker lists **Get FRCShaper** under Extensions, after the
   libraries and before Utilities, with FRCShaper's logo, everywhere
   (`isExtensionTab`).
2. It has a dot and a **New** badge until somebody signed in first opens it
   (`useIsFrcShaperNew`), standalone too, since the page works there. Opening
   it records `Hint.OPENED_FRCSHAPER` (`useMarkHintSeen`, see
   [auth.md](./auth.md)).
3. The splash screen offers it right after ConfigLib, ahead of the utilities.
4. `/` resumes into it like any page (`canResume`), since it needs nothing.

### The page

1. `FrcShaperPage` fills the panel with an iframe of
   `/frcshaper/index.html?theme=`, the app's theme. Changing the app's theme
   loads it again.
2. The page writes the theme where the site's `theme.js` reads it, so it draws
   in FRCShaper Dark or Light to match.
3. `bg-parts.js` runs the parts on a canvas behind the hero. The pill at its
   foot (Assemble, Add part, Gravity) sends it the site's `frcshaper-parts`
   window event, as the site does.
4. The app themes itself in `AppColor.FRCSHAPER`, the `extension` virtual
   color: white in dark mode, near-black in light. It hides the library
   search (`AppNavbar`'s `isLibrary`).

### Recording a click

1. Clicking **Add to Chrome** (or **Add to Firefox**, once picked) opens the
   store in a new tab, and posts `FRCSHAPER_CLICK_MESSAGE` to the app.
2. `FrcShaperPage` takes it only from its own iframe, and only signed in, and
   calls `POST /api/frcshaper/click`.
3. The route records `FRCSHAPER_CLICK` in the background
   (`trackFrcShaperClick`), which counts toward `AppFeature.FRCSHAPER` on the
   dashboard's feature usage.

## User-facing strings

[docs/strings/frcshaper.md](../strings/frcshaper.md).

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
- **Signed-in clicks only.** A signed-out user counts nowhere on the
  dashboard, and an open route would let anyone write rows.
- **A dot and a splash screen card, but no feedback topic.** It is an ad for
  another tool: both point people at it, but nobody reports on it here.

_Last reviewed: 2026-12-06_
