# FRCShaper

## Purpose

Points people at FRCShaper, the Onshape extension, from a tab of its own. The
page is FRCShaper's homepage, framed from `www.frcshaper.org/frcdesign`.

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
/** FRCShaper's homepage made to be framed here, in the app's theme. */
function frcShaperPageUrl(theme: Theme): string;
/** What the FRCShaper page posts to the app when a store button is clicked. */
const FRCSHAPER_CLICK_MESSAGE = "frcshaper-store-click";

/** Tracking only, so a failure is dropped: the store opened either way. */
function recordFrcShaperClick(): void;
```

`src/frontend/lib/app-tab.ts`

```ts
// Files FRCShaper under Partners in the page picker.
function isPartnerTab(tab: UtilityTab): boolean;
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

The page itself is in FRCShaper's repository: `framedHome` in its
`site/build.mjs` makes it from the homepage.

## Storage

- The `FRCSHAPER_CLICK` event and its `daily_feature_users` row; see
  [analytics.md](./analytics.md).
- KV `seen-hints:` — `Hint.OPENED_FRCSHAPER`, once the user has opened the
  page; see [auth.md](./auth.md).

## Flows

### Finding the page

1. The page picker lists **FRCShaper** under Partners, last, after
   Utilities, with FRCShaper's logo, everywhere (`isPartnerTab`).
2. It has a dot and a **New** badge until somebody signed in first opens it
   (`useIsFrcShaperNew`), standalone too, since the page works there. Opening
   it records `Hint.OPENED_FRCSHAPER` (`useMarkHintSeen`, see
   [auth.md](./auth.md)).
3. The splash screen offers it last, after the utilities.
4. `/` resumes into it like any page (`canResume`), since it needs nothing.

### The page

1. `FrcShaperPage` fills the panel with an iframe of `frcShaperPageUrl`, with
   the app's theme as `?theme=`. Changing the app's theme loads it again.
2. The page draws in FRCShaper Dark or Light to match. Its links open in a new
   tab.
3. The app themes itself in `AppColor.FRCSHAPER`, FRCShaper's red. It
   hides the library search (`AppNavbar`'s `isLibrary`).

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

- The page's words and behavior are the site's. The app holds no copy of them.
- The site and the app agree on three things: the `/frcdesign` path, the
  `?theme=` parameter and `FRCSHAPER_CLICK_MESSAGE`.
- Only a click on the store button is recorded, and only a signed-in one.
- A click records at most one event, and a failure to record is dropped.
- The tab has no feedback topic: reports from it go to the app's.

## Failure and recovery

- **The site is down, or refuses the frame**: the panel shows the browser's own
  error. The site's `/frcdesign` policy (`frame-ancestors`) lists who may
  frame it: the app's hosts, its Previews, `localhost:3000` and Onshape. A new
  host for the app has to be added there.
- **Recording fails**: nothing shows; the store opened anyway.

## Decisions

- **The site's page framed, not a copy or a port.** It changes with the site,
  and its parts read the whole window, which an iframe gives them.
- **A page of its own, not the homepage.** The homepage has the site's header,
  and refuses to be framed.
- **The app records the click, not the page.** The page posts a message and
  the app calls its API through `api-client.ts`, as every other call does.
- **Signed-in clicks only.** A signed-out user counts nowhere on the
  dashboard, and an open route would let anyone write rows.
- **A dot and a splash screen card, but no feedback topic.** It is an ad for
  another tool: both point people at it, but nobody reports on it here.

_Last reviewed: 2026-12-15_
