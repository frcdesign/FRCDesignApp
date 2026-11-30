# Staging runbook

The one-time setup only the owner can do, for staging, the pull request
environments and their backend workspaces. Work straight down it: each step
says where to click or what to run, and how to tell it worked.
[architecture/environments.md](./architecture/environments.md) explains what
each piece is for.

Commands run from the repo root, signed in to the FRCDesign.org Cloudflare
account (`npx wrangler login`). Nothing here is needed again, except where a
step says so.

## 1. Check whether a new grant signs you out elsewhere

Staging signs in through production's OAuth app, so this has to be known
before anyone relies on staging. Whether a new grant for the same user and
app revokes that user's other refresh tokens is unverified
([ONSHAPE.md](./ONSHAPE.md#oauth-apps)).

1. In one browser, open <https://app.frcdesign.org> outside Onshape and sign
   in as the owner. Note the time.
2. In a second browser (or a private window), do the same: a second grant for
   the same user and app.
3. Wait more than an hour, so the first browser's access token has expired
   and its next request must refresh.
4. In the first browser, reload and open **Admin settings**.

**It worked** if the first browser is still signed in. Record it in
`docs/ONSHAPE.md` as _observed_ with the date.

If the first browser is signed out, a grant revokes the others. Stop here:
the owner signing in on staging would sign them out of production, and
production's background loads would lose the owner's session. CI's token
would also fight the owner's own sign-ins. The design needs a separate
account for staging's sessions before going on.

## 2. Add staging's callback to production's OAuth app

1. Open the [developer portal](https://cad.onshape.com/appstore/dev-portal/oauthApps)
   and production's OAuth app.
2. Under **Redirect URLs**, add `https://staging.frcdesign.org/auth/callback`
   beside the existing one, and save. Change nothing else: changing a public
   App Store app's scopes may make every user grant it again.

**It worked** if both urls are listed after a reload of the page.

## 3. Create the staging Onshape app

A separate, private OAuth app, only for its extensions; sign-in still goes
through production's.

1. In the developer portal, **Create new OAuth application**:
    - Name: FRCDesignApp Staging
    - Primary format: `com.frc-design-app.staging`
    - Redirect URLs: `https://staging.frcdesign.org/auth/callback`
    - OAuth URL: `https://staging.frcdesign.org/auth/sign-in`
    - Permissions: read your profile information, read your documents
2. On its **Extensions** tab, add two, as the README's test app has, with
   `https://staging.frcdesign.org` in place of `https://dev.frcdesign.org`:
    - Location: Element right panel; Context: Inside assembly; Action URL:
      `https://staging.frcdesign.org/init?elementType=ASSEMBLY&documentId={$documentId}&instanceType={$workspaceOrVersion}&instanceId={$workspaceOrVersionId}&elementId={$elementId}&sessionCompanyId={$sessionCompanyId}`
    - Location: Element right panel; Context: Inside part studio; Action URL:
      the same with `elementType=PARTSTUDIO`
    - Icon: `public/frc-design-app-dev.svg`, or one that reads as staging.
3. In the [App Store](https://cad.onshape.com/appstore/myapps), **My apps**,
   subscribe to it (create a store entry first if it isn't listed).

**It worked** if a document's right panel shows the staging icon. It opens
an error page until step 9 deploys staging.

## 4. Check who sees the staging app's extensions

Who sees a private app's extensions, and how to share them with testers, is
unverified.

1. Signed in as a second Onshape account (a tester's), open any document and
   look for the staging icon in the right panel.
2. If it isn't there, try what the developer portal offers for the app (a
   store entry shared to that user, or the account added to the app's
   company), then look again.

Record what made it show in `docs/ONSHAPE.md`, under **OAuth apps**, as
_observed_, and tell testers to do the same.

## 5. Make a Cloudflare API token for the workflows

1. In the Cloudflare dashboard, **My Profile**, **API Tokens**, **Create
   Token**, **Create Custom Token**: "FRCDesignApp CI".
2. Permissions, for the FRCDesign.org account:
    - Account: Workers Scripts, Edit
    - Account: Workers KV Storage, Edit
    - Account: D1, Edit
    - Account: Workers R2 Storage, Edit
    - Account: Account Settings, Read
    - Zone `frcdesign.org`: Workers Routes, Edit
    - Zone `frcdesign.org`: DNS, Edit (for staging's custom domain)
3. Create it, and copy it for step 7.

**It worked** if `curl -sS -H "Authorization: Bearer <token>"
https://api.cloudflare.com/client/v4/user/tokens/verify` answers
`"status": "active"`.

If the existing `cert` environment's token already has these, reuse it.

## 6. Free `staging.frcdesign.org` for the custom domain

Staging's Worker claims `staging.frcdesign.org` as a custom domain when it
deploys (`routes` in `wrangler.jsonc`'s `staging`).

1. In the dashboard, `frcdesign.org`, **DNS**, **Records**: delete any record
   named `staging`.
2. Leave it empty: the deploy makes the record.

**It worked** after step 9: the record shows as a Worker, and
`curl -sI https://staging.frcdesign.org/init` answers a 302.

## 7. Set up the GitHub environments

In the repo's **Settings**, **Environments**:

1. **`staging`**: create it, with the `cert` environment's secrets
   (`CLOUDFLARE_API_TOKEN`, step 5's, and `CLOUDFLARE_ACCOUNT_ID`).
   Deployment branches: `staging` alone.
2. **`pr`**: create it. Deployment branches: no restriction, since a pull
   request's run is on its merge ref; fork pull requests get no secrets, and
   the workflows check the head repository too. Secrets:
    - `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`;
    - `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`: production's OAuth app's;
    - `CI_SECRET`: a new random value, `openssl rand -hex 32`. Keep it for
      steps 8 and 12.
3. **`onshape`**: add the same `CI_SECRET`, and change its deployment branches
   from `cert` to `staging` (keep `main`).

**It worked** if the three environments list those secrets by name.

## 8. Set staging's Worker secrets

Staging's Worker is new (`frc-design-app-staging`), so it has none of cert's.
It signs in through production's OAuth app.

```bash
npx wrangler secret put OAUTH_CLIENT_ID --env staging
```

```bash
npx wrangler secret put OAUTH_CLIENT_SECRET --env staging
```

```bash
npx wrangler secret put CI_SECRET --env staging
```

Then each Discord webhook cert had (`DISCORD_APP_WEBHOOK_URL`,
`DISCORD_FRC_DESIGN_LIB_WEBHOOK_URL`, `DISCORD_CONFIG_LIB_WEBHOOK_URL`,
`DISCORD_FEATURESCRIPTS_WEBHOOK_URL`) the same way. The Worker must exist
first: if `secret put` says so, do step 9 and come back.

**It worked** if `npx wrangler secret list --env staging` lists them.

## 9. Merge, rename `cert` to `staging`, and deploy

1. Merge this pull request into `cert`. Nothing deploys: the workflows run on
   `staging` and `main`.
2. **Settings**, **Branches**: rename `cert` to `staging`. GitHub retargets
   open pull requests.
3. **Settings**, **Rules**, **Rulesets**: in `cert`'s ruleset, change the
   target branch to `staging`, and keep **Deploy keys** in its bypass list
   (Always allow).
4. **Actions**, **Deploy**, **Run workflow** on `staging`.
5. Point local clones at it:

    ```bash
    git fetch origin && git branch -m cert staging && git branch -u origin/staging staging
    ```

**It worked** if the run is green, the dashboard shows the Worker
`frc-design-app-staging` with five `-staging` Workflows, and
<https://staging.frcdesign.org> loads.

## 10. Delete the old cert Worker

Once staging works. Its D1, KV and R2 are staging's now; keep them.

```bash
npx wrangler delete --name frc-design-app-cert
```

```bash
for workflow in reload-library-workflow render-thumbnail-workflow version-manager-workflow auto-assembly-workflow load-featurescripts-workflow; do npx wrangler workflows delete "$workflow-cert"; done
```

Delete the `cert` GitHub environment too.

**It worked** if the dashboard lists no `-cert` Worker or Workflow.

## 11. Sign in on staging as the owner

CI acts as the owner through this session.

1. Open <https://staging.frcdesign.org> outside Onshape, **Sign in** as the
   owner, and open **Admin settings**.
2. Check CI can get a token, with step 7's `CI_SECRET`:

    ```bash
    curl -sS -o /dev/null -w '%{http_code}\n' -X POST -H "Authorization: Bearer $CI_SECRET" https://staging.frcdesign.org/api/ci/onshape-token
    ```

**It worked** if it prints `200`. A `409` means the session is missing or
can't refresh: sign in again. Do this again whenever a workflow fails saying
to sign in on staging.

## 12. Give staging production's groups

Staging keeps every library document production has, and loads them itself.
This copies which groups exist and their settings, never anyone's data.

```bash
npx wrangler d1 execute DB --remote --env production --json --command "SELECT library_id, document_id, name, sort_order, sort_alphabetically FROM groups" > prod-groups.json
```

```bash
npx wrangler d1 execute DB --remote --env production --json --command "SELECT id, hold_new_versions FROM libraries" > prod-libraries.json
```

```bash
npx wrangler d1 execute DB --remote --env staging --json --command "SELECT library_id, document_id FROM groups" > staging-groups.json
```

```bash
npx tsx scripts/environments/match-staging-groups.ts prod-groups.json prod-libraries.json staging-groups.json > match.sql
```

Read `match.sql`, then:

```bash
npx wrangler d1 execute DB --remote --env staging --file match.sql
```

Then on staging, as the owner, **Admin settings**, each library, **Reload
all**. Delete the four files.

**It worked** if each library on staging shows as many groups as
production's, all loaded, once the reloads finish.

## 13. Choose the demo document

1. Pick an Onshape document you keep, with at least one Part Studio and one
   Assembly; one of `seed.toml`'s is fine. It is never written to, but keep
   its Part Studio and Assembly in place.
2. In `wrangler.jsonc`, set `DEMO_DOCUMENT_ID`, `DEMO_WORKSPACE_ID`,
   `DEMO_PART_STUDIO_ID` and `DEMO_ASSEMBLY_ID` in the top-level vars (dev)
   and in `staging`'s, from its url
   (`/documents/<document>/w/<workspace>/e/<element>`). Never in
   `production`'s.
3. Merge it in a pull request.

**It worked** if, on that pull request's environment, signed in outside
Onshape, the settings menu shows **Demo document**, picking **Assembly** opens
Mass Analysis on it, and **Insert** is disabled saying "The demo document is
read-only".

## 14. Build the first seed

1. Add MKCad's test documents to `seed.toml`: a `[[groups]]` with
   `library = "mkcad"` and the document's `url`, for one or two of its
   documents. Rebuild seed refuses until every library has a group.
2. Merge it, then **Actions**, **Rebuild seed**, **Run workflow** on
   `staging`. It spends the owner's Onshape calls, through production's app.
3. The run's summary lists each document and the version it loaded. Add each
   as its group's `version` in `seed.toml`, and merge it, so later builds load
   the same.
4. Run **Rebuild seed** again; it now checks every pin.

**It worked** if the second run is green and, in the dashboard, R2,
`frc-design-app-seed` holds `d1.sql` and a `blob/` folder. Run it again
whenever `seed.toml` changes.

## 15. Try a pull request end to end

Open a pull request from a branch of this repo that changes a file in `src/`
and a FeatureScript.

**It worked** if:

- the **PR environment** comment links the app and the backend workspace;
- the workspace, `pr-<n> <branch>`, is in the backend document's workspaces,
  holding the changed FeatureScript, and has no version. This also checks
  that branching from a microversion works, which is unverified: record the
  result in `docs/ONSHAPE.md`, under **Workspaces**;
- the app shows the seed's libraries and a banner naming the pull request;
- signing in there goes through `staging.frcdesign.org/auth/callback` and
  back;
- staging's **Switch environment** lists the pull request, and choosing it
  opens the panel, in an Onshape document, on the pull request's build;
- closing the pull request deletes its Worker, Workflows, D1, KV, bucket and
  workspace, and updates the comment.

If the backend job's log shows the workspace listing answered without
credentials, record that in `docs/ONSHAPE.md` too.

## 16. Checks to record

Each unverified fact this work rests on, and the step that checks it:

| Fact                                                                                 | Step | Where to record it            |
| ------------------------------------------------------------------------------------ | ---- | ----------------------------- |
| A new grant for the same user and app doesn't revoke the user's other refresh tokens | 1    | `docs/ONSHAPE.md`, OAuth apps |
| Who sees a private app's extensions, and how to share them                           | 4    | `docs/ONSHAPE.md`, OAuth apps |
| A workspace branches from another's microversion, with no version                    | 15   | `docs/ONSHAPE.md`, Workspaces |
| A public document's workspaces list without credentials                              | 15   | `docs/ONSHAPE.md`, Workspaces |
