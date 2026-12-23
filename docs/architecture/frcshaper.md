# FRCShaper

## Purpose

Points people at FRCShaper, the Onshape extension, from a tab of its own. The
page is FRCShaper's homepage, framed from `www.frcshaper.org/frcdesign`.

It is a link out, not a tool. It acts on nothing in Onshape, works standalone
and signed out, and stores nothing but its click event.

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
