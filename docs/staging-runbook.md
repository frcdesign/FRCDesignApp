# Staging runbook

The one-time setup only the owner can do, for staging, the previews account
and its Previews. Work straight down it. Each step says where to click or what
to run, and how to tell it worked.
[architecture/environments.md](./architecture/environments.md) explains what
each piece is for.

Commands run from the repo root. Steps on the FRCDesign.org Cloudflare account
need `npx wrangler login` to it; steps on the previews account say so. Nothing
here is needed again, except where a step says so.

## 1. Check whether a new grant signs you out elsewhere

Staging signs in through production's OAuth app, so this has to be known
before anyone relies on staging. Whether a new grant for the same user and app
revokes that user's other refresh tokens is unverified
([ONSHAPE.md](./ONSHAPE.md)).

1. In one browser, open <https://app.frcdesign.org> outside Onshape and sign
   in as the owner. Note the time.
2. In a second browser, or a private window, do the same.
3. Wait more than an hour, so the first browser's access token has expired.
4. In the first browser, reload and open **Admin settings**.

**It worked** if the first browser is still signed in. Record it in
`docs/ONSHAPE.md` as _observed_, with the date.

If the first browser is signed out, a grant revokes the others. Stop here:
signing in on staging would sign people out of production. Staging then needs
an OAuth app of its own before going on.

## 2. Add staging's callback to production's OAuth app

Staging is the only non-production deployment that signs in. Previews never
do: staging signs them in and holds their tokens.

1. Open the [developer portal](https://cad.onshape.com/appstore/dev-portal/oauthApps)
   and production's OAuth app.
2. Under **Redirect URLs**, add `https://staging.frcdesign.org/auth/callback`
   beside the existing one, and save. Change nothing else.

**It worked** if both urls are listed after a reload.

## 3. Create the staging Onshape app

A private OAuth app, only for its extensions: sign-in still goes through
production's.

1. In the developer portal, **Create new OAuth application**:
    - Name: FRCDesignApp Staging
    - Primary format: `com.frc-design-app.staging`
    - Redirect URLs: `https://staging.frcdesign.org/auth/callback`
    - OAuth URL: `https://staging.frcdesign.org/auth/sign-in`
    - Permissions: read your profile information, read your documents
2. On its **Extensions** tab, add the README test app's two, with
   `https://staging.frcdesign.org` in place of `https://dev.frcdesign.org`.
3. In the [App Store](https://cad.onshape.com/appstore/myapps), **My apps**,
   subscribe to it.

**It worked** if a document's right panel shows its icon. It opens an error
page until step 10 deploys staging.

## 4. Check who sees the staging app's extensions

Who sees a private app's extensions is unverified. Signed in as a tester's
account, look for the icon; if it's missing, try sharing the app to them.
Record what made it show in `docs/ONSHAPE.md` as _observed_.

## 5. Create the previews account

A separate Cloudflare account holds every Preview and its D1, KV and R2, so a
token that leaks from a pull request's job reaches nothing else.

1. In the Cloudflare dashboard, create an account: "FRCDesignApp Previews".
   Add only the people who should manage Previews.
2. Open **Workers & Pages** once, so it gets a workers.dev subdomain. Note it.
3. If it isn't `frcdesign-previews`, set `PREVIEWS_SUBDOMAIN` in
   `src/backend/features/environments/names.ts` to it, in a pull request.

**It worked** if `https://<anything>.<subdomain>.workers.dev` answers a
Cloudflare 404.

## 6. Make the previews account's API token

1. In that account, **Manage Account**, **Account API Tokens**, **Create
   Token**, **Create Custom Token**: "FRCDesignApp Previews CI".
2. Permissions, for that account alone:
    - Account: Workers Scripts, Edit
    - Account: Workers KV Storage, Edit
    - Account: D1, Edit
    - Account: Workers R2 Storage, Edit
    - Account: Account Settings, Read
3. Create it, and keep it for step 8. Note the account id too.

**It worked** if `npx wrangler whoami` with `CLOUDFLARE_API_TOKEN` set to it
lists the previews account and no other.

## 7. Deploy the base Worker

Every Preview is a Preview of `frc-design-app-preview`, which has to exist
first.

```sh
export CLOUDFLARE_API_TOKEN=<step 6's token> CLOUDFLARE_ACCOUNT_ID=<previews account id>
npx tsx scripts/environments/cloudflare.ts provision seed
npx tsx scripts/environments/preview-config.ts seed <d1_id> <kv_id>
npx wrangler d1 migrations apply DB --remote -c wrangler.preview-migrations.jsonc
WRANGLER_CONFIG=wrangler.preview.jsonc npm run build
npx --yes wrangler@4.169.1 deploy
```

**It worked** if the dashboard lists `frc-design-app-preview` in the previews
account, and its **Previews** tab is there.

## 8. Set up the GitHub environments

In the repo's **Settings**, **Environments**:

1. **`staging`**: create it, with the `cert` environment's secrets. Deployment
   branches: `staging`.
2. **`pr`**: create it, with two secrets and nothing else:
    - `PREVIEWS_CLOUDFLARE_API_TOKEN`: step 6's token;
    - `PREVIEWS_CLOUDFLARE_ACCOUNT_ID`: the previews account's id.

    Deployment branches: no restriction, since every pull request's branch
    deploys. Forks get no secrets, and the workflows skip them.

3. **`onshape`**: change its deployment branches from `cert` to `staging`.
4. Delete the `cert` environment once staging deploys (step 10).

**It worked** if `pr` lists exactly those two secrets.

## 9. Set staging's Worker secrets

On the FRCDesign.org account:

```sh
npx wrangler secret put OAUTH_CLIENT_ID --env staging      # production's OAuth app's
npx wrangler secret put OAUTH_CLIENT_SECRET --env staging  # production's OAuth app's
```

Optionally, `GITHUB_TOKEN`: a fine-grained token with read-only access to this
public repository's pull requests. The picker lists pull requests with it;
without one, GitHub's limit for callers without a token applies.

Keep the Discord webhooks the `cert` Worker had. Staging needs no other
secret: nothing calls it with one.

## 10. Merge, rename `cert` to `staging`, and deploy

1. Merge this pull request into `cert`.
2. **Settings**, **Branches**: rename `cert` to `staging`.
3. **Settings**, **Rules**, **Rulesets**: in `cert`'s ruleset, change the
   branch to `staging`, keeping the deploy key's bypass.
4. **Actions**, **Deploy**, **Run workflow** on `staging`.
5. Point local clones at it: `git fetch -p && git branch -m cert staging &&
git branch -u origin/staging staging`.

**It worked** if `curl -sI https://staging.frcdesign.org/init` answers a 302.

## 11. Delete the old cert Worker

Once staging serves, delete `frc-design-app-cert` in the FRCDesign.org
account's dashboard. Staging kept its D1, KV and R2 by id.

## 12. Check the FeatureScripts' first push on staging

The branch rewrote `featurescripts/`'s imports as paths. On its first push to
`staging`, `onshape.yml` runs `fs push --force --yes`. Path and id imports
fingerprint alike, so it should push nothing.

**It worked** if the run's push step says every FeatureScript is in sync, and
commits nothing.

## 13. Give staging production's groups

`scripts/environments/match-staging-groups.ts` says how, in its comment.
Then **Reload all** on staging, as the owner.

## 14. Choose the demo document

1. Pick an Onshape document you keep, for demos.
2. Set `DEMO_DOCUMENT_ID` in `wrangler.jsonc`'s `staging` vars to its id, in a
   pull request.

**It worked** if, in a Preview opened in that document, an insert is refused
with "The demo document is read-only".

## 15. Build the first seed

1. Add MKCad's test documents to `seed.toml`, and merge it.
2. **Actions**, **Rebuild seed**, **Run workflow** on `staging`.
3. When the run says to, open the app in Onshape and choose **Seed** in
   staging's picker. It's offered to the owner alone.
4. On the seed's banner, **Build seed**. When the groups have loaded,
   **Finish and archive**.
5. The run sees it archived, and exports the D1.
6. Pin each document's version in `seed.toml` from the seed page's groups, and
   run it once more.

**It worked** if a new pull request's Preview opens with the seed's groups and
thumbnails.

## 16. Try a pull request end to end

1. Open a pull request from a branch of this repository. **Preview** runs,
   and its summary has the url.
2. In Onshape, open staging, **Switch**, and choose the pull request.
3. The panel reopens on the Preview, signed in through staging, with the
   banner saying so.
4. **Push FeatureScripts**. It asks for settings if you can't edit the
   backend document; choose your own there.
5. Change a pushed studio in Onshape, push again, and check it's listed.
6. **Back to staging**, then close the pull request. **Preview closed**
   deletes the Preview and its resources, and staging drops the choice.

## 17. Checks to record

Record each in `docs/ONSHAPE.md` or `environments.md`, as _observed_:

- step 1's answer: whether a new grant revokes a user's other refresh tokens;
- how much the proxy adds to the panel's Onshape calls: time a Preview's
  library load against staging's;
- that the build keeps the `previews` block for `wrangler preview`, and that
  the version pinned in the workflows (`wrangler@4.169.1`) deploys it;
- whether Workers Builds would build Previews for forks. The workflows here
  use GitHub Actions, which skip forks.
