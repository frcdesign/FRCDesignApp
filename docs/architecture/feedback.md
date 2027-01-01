# Feedback and reports

## Purpose

Lets anyone using the app send a report to the FRCDesign Discord without
leaving Onshape: general feedback about the app, a library or the
FeatureScripts, an issue with one part or one FeatureScript, or an error the
app hit. `/feedback` holds the same form as a page of its own, for someone
outside Onshape. Each report is posted to the topic's Discord
channel with enough about the page and the launch to act on it, and counted for
the dashboard.

Admins read reports back on the dashboard, beside the Worker's own warnings and
errors (`features/server-logs/`), and so do their AI agents.

It is not a support desk: replies happen only in the report's
Discord thread, which the app points the reporter to once it is sent. So it asks no questions it can't answer: there
is no "question" type. It says whether the reporter was signed in, but never
who they are beyond what they typed, nor anything about their own documents.

## Invariants

- An untyped error report is posted at most once a day per signature, short of
  KV's lag; a report someone wrote in is always posted.
- A report reaches Discord, or matches one posted, before it is recorded; a failed post records
  nothing, and a failed record never fails the report.
- Text a reporter typed can never mention anyone (`allowed_mentions` is empty).
- A report names a part in the topic's own library, or any library for an
  error report under the app's topics, looked up on the server; its
  configuration is sent as a selection, never as a key. Only part and error
  reports name one.
- A report names a FeatureScript only under the FeatureScripts topic, and only
  one that is loaded, looked up on the server.
- An error report is never under the FeatureScripts topic.
- A post never gathers the reporter's own documents: no document, workspace,
  element, company or company domain from the launch. An error's detail is
  sent as it came, since what Onshape said is what the team needs, ids and
  all. The part a part report names is the library's, not theirs.
- A post names the reporter only by what they typed. Their Onshape user id
  goes to the rate limit, the record and the log, never to Discord.
- A kept report never holds the reporter's user id either. Keeping it never fails
  the report.
- A library's reports are read by its own admins alone, and the app's topics'
  by the main library's. The log is for the main library's admins.
- A report is deleted after a year and a log line after 30 days, by the nightly
  cron. Neither is copied to a Preview.
- A kept log line never holds a failed query's values, which Drizzle quotes in
  its error.
- Keeping a log line never logs through the console it wraps, or D1 being down
  would log that without end.
- The route works signed out, since signing in is one of the things that breaks.
- Every message stays within Discord's limits (`buildReportMessage` trims what
  the reporter typed to fit).

## Decisions

- **Discord webhooks, not a bot.** The team already works in
  the FRCDesign Discord; a webhook needs no bot process.
- **Kept in D1 as well as Discord.** Discord can't be searched by an error's id,
  nor read by an agent. A repeat of a posted error counts on the first one's row,
  as it has no thread of its own.
- **Every utility tab is a topic.** Each is its own area of the form, so a
  report says which tab it is about. The Version Manager's and Auto
  Assembly's run errors report under their topic.
- **On Aster's pages, always about Aster.** The form there doesn't ask, and says
  that a comment on a robot goes elsewhere, since people mix the two up. Errors
  there report under Aster too.
- **`/feedback` in the app, behind a redirect.** feedback.frcdesign.org is a
  Cloudflare redirect rule to app.frcdesign.org/feedback, so the page is the
  same form and Worker as the panel's, with nothing to deploy apart.
  setup.frcdesign.org redirects to `/setup` the same way.
- **Untyped error reports are deduplicated, typed ones never.** One click sends
  a crash, so every tab that hits it sends the same post. A report someone
  wrote in says something the first didn't. The build is in the signature, so
  a crash that survives a fix gets a thread of its own. KV's lag lets reports
  in the same minute from different places each post, which bounds a flood
  without a Durable Object. A duplicate is still recorded, so the dashboard
  counts how many hit it.
- **Signed out may report, rate-limited by address.** A sign-in that fails is
  exactly when a report is wanted; the limit bounds what an open endpoint can
  post. KV's lag lets two reports at the same moment both pass, which is fine
  for a limit this loose.
- **Forum channels only.** Each report gets its own thread to be discussed in,
  so every post names one. A webhook on a plain text channel is not supported:
  Discord documents `thread_name` only for forum and media channels.
- **Discord's ids in code.** A webhook can't read its forum's tags or make an
  invite; only a bot can. Channels, invites and tag ids change only when the
  server does, and aren't secret (an id is useless without the webhook), so they
  live in one file beside the code that uses them. A wrong tag id costs the
  tags rather than the report. Every environment shares them: a test webhook in
  a test forum gets its reports untagged.
- **An invite per forum, not a link to the thread.** A thread's link opens
  only for somebody already in the server. An invite made by hand from the
  forum works for both, so the app names the channel and offers that one
  button.
- **What they typed, not who they are.** The forum is read by more than the
  team, and a user id in it says nothing a reader can act on. Whether the
  reporter was signed in is what matters for a sign-in problem; a reporter who
  wants an answer gives a Discord username. The dashboard still counts by user
  id, in its own tables. Somebody's own documents are theirs, and the team
  needs the problem, not the files it happened in.
- **Warnings and errors in D1, the rest in Workers Logs.** Reading Cloudflare's
  logs takes an account there or a token that reads every Worker's. `keepLogs`
  wraps the console, so each place that logs is kept without asking for it. The
  rest, each request and report included, is in Workers Logs for 7 days.
- **No endpoint that runs SQL.** D1 holds email addresses, invite links and
  webhooks' tokens, which no admin page shows.
- **A report quotes the failed
  request's Ray ID** rather than carrying the server's stack: the stack stays
  out of the user's browser, and the logs have it under that id.
- **An agent's tools for these are listed for admins alone.** Everybody else's
  agent would spend tokens on tools that refuse it.
