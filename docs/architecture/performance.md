# Performance and costs

## Purpose

How fast the app is, how much it's used, what Cloudflare charges for it, and an
alert when any of those runs away. Timings are written by `lib/telemetry.ts`;
`features/performance/` reads them back, shows them to the app's admins at
`/dashboard/performance`, and checks them every hour. What people do in the app
is [analytics.md](./analytics.md)'s.

## Invariants

- A check that couldn't read what it needs neither starts nor ends an alert.
- An alert is posted once, then again only when it has doubled. One that ends and
  starts again within a day is the same alert. One Discord didn't take is posted
  at the next check.
- Each environment watches itself. The bill is the whole account's, so
  `CLOUDFLARE_BILLING_TOKEN` is set on one environment alone, or each would post
  the same cost.
- The release workflow's Onshape calls are written on staging, whichever app it
  releases to, and every environment's page shows them.
- Timings, alerts and costs hold no user or document ids.

## Decisions

- **Limits in code, not Cloudflare's own monitors.** They're reviewed with the
  rest (`alert-rules.ts`), and they know what Cloudflare can't: the Onshape calls
  of a workflow that runs on GitHub.
- **Compared with the two weeks before, above a floor.** Use swings with the
  season, so a fixed limit would be wrong for most of the year. The floor is
  there since three times a quiet day costs nothing. Money, the workflow's calls
  and the database's size have fixed limits, as they're bad whatever is usual.
- **Alerts don't stop anything.** Cloudflare's spending limits turn off every
  Worker on the account once passed, which is worse than the bill they'd save.
- **The bill is a day behind.** Cloudflare has nothing newer, so requests and
  Onshape calls, read up to the hour, are what catch a runaway the same day.
