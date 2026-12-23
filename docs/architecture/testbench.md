# Testbench

## Purpose

The owner's page for finding out how Onshape behaves before building on it:
which webhook events fire, whether the custom toolbar can be changed through
its internal endpoints, what rate limits Onshape reports for the calls the
app makes most, and how a tab copies into another document. It is at `/testbench`, beside `/dashboard` outside the panel's
shell, opened from **Admin settings → Testbench**. It's a tool, not a feature
anyone uses, so it records no analytics.

Everything it learns goes in [ONSHAPE.md](../ONSHAPE.md); the testbench itself
keeps no findings past a day.

## Invariants

- Every testbench route but the delivery route is the owner's alone; the
  delivery route takes only a probe's own token.
- A call goes to `cad.onshape.com` under `/api/`, with the owner's token, and
  nowhere else.
- The Worker makes one Onshape call per request, so no request runs long or
  fans out.
- Nothing the testbench does is retried: each retry would be another call
  against the account's allocation.

## Decisions

- **Limits are read from headers, not found by exhausting them.** One call
  per endpoint shows what Onshape reports of its limit, at the cost of a call;
  burning a limit down to time its reset costs hundreds and slows the owner's
  own Onshape use while it lasts.
- **A raw call answers 200 whatever Onshape said.** The point is to see
  Onshape's statuses and headers, which the app's own client turns into
  errors.
- **Calls are made with the owner's OAuth token.** That is what the app's
  features use, so the limits reported are the ones they meet, counted per
  user.
