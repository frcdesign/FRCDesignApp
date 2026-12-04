# Staging runbook

The one-time setup only the owner can do, for staging and its Previews. Work straight down it. Each step says where to click or what
to run, and how to tell it worked.
[architecture/environments.md](./architecture/environments.md) explains what
each piece is for.

Commands run from the repo root, with `npx wrangler login` to the FRCDesign.org
Cloudflare account. Everything lives in that one account. Nothing here is
needed again, except where a step says so.

## 1. Check whether a new grant signs you out elsewhere

Staging signs in through production's OAuth app. Whether a new grant for the
same user and app revokes that user's other refresh tokens is unverified
([ONSHAPE.md](./ONSHAPE.md)). Either way staging works; at worst, someone
switching between production and staging signs in again on each.

1. In one browser, open <https://app.frcdesign.org> outside Onshape and sign
   in as the owner. Note the time.
2. In a second browser, or a private window, do the same.
3. Wait more than an hour, so the first browser's access token has expired.
4. In the first browser, reload and open **Admin settings**.

**It worked** if the first browser is still signed in. Record it in
`docs/ONSHAPE.md` as _observed_, with the date.

If the first browser is signed out, a grant revokes the others: record that
too.

## 2. Add staging's callback to production's OAuth app

Staging is the only non-production deployment that signs in. Previews never
do: staging signs them in and holds their tokens.

1. Open the [developer portal](https://cad.onshape.com/appstore/dev-portal/oauthApps)
   and production's OAuth app.
2. Under **Redirect URLs**, add `https://staging.frcdesign.org/auth/callback`
   beside the existing one, and save. Change nothing else.

**It worked** if both urls are listed after a reload.

## 3. Create the staging Onshape app

A private OAuth app, only for its extensions. Sign-in goes through
production's app, so this one's client id and secret are never used.

1. In the developer portal, **Create new OAuth application**:
    - Name: FRCDesignApp Staging
    - Primary format: `com.frc-design-app.staging`
    - Permissions: read your profile information, read your documents
    - Redirect URLs and OAuth URL: unused. If the form insists on them, give
      `https://staging.frcdesign.org/auth/callback` and
      `https://staging.frcdesign.org/auth/sign-in`.
2. On its **Extensions** tab, add two, each with the icon
   `public/frc-design-app-staging.svg` (the yellow book), **Location** Element
   right panel, and these:
    - "FRC Design App Staging", **Context** Inside assembly, **Action URL**:
      `https://staging.frcdesign.org/init?elementType=ASSEMBLY&documentId={$documentId}&instanceType={$workspaceOrVersion}&instanceId={$workspaceOrVersionId}&elementId={$elementId}`
    - "FRC Design App Staging", **Context** Inside part studio, **Action URL**:
      `https://staging.frcdesign.org/init?elementType=PARTSTUDIO&documentId={$documentId}&instanceType={$workspaceOrVersion}&instanceId={$workspaceOrVersionId}&elementId={$elementId}`
3. In the [App Store](https://cad.onshape.com/appstore/myapps), **My apps**,
   subscribe to it.

**It worked** if a document's right panel shows its icon. It opens an error
page until step 10 deploys staging.

## 4. Share the staging app with the admin team

Share the private app with the admin team, so its members see the staging
extensions and no one else does.

**It worked** if a team member, signed in as themselves, sees the yellow book
in a document's right panel.

## 5. Note the account's workers.dev subdomain

Previews are served from `pr-<number>-frc-design-app-preview.<subdomain>.workers.dev`.
Staging and the deploy job both read the subdomain from staging's vars.

`WORKERS_SUBDOMAIN` in `wrangler.jsonc`'s `staging` vars is set to
`frcdesign-org`, the subdomain the old cert Worker was served under. If the
dashboard's **Workers & Pages** shows another under **Subdomain**, change it in
a pull request.

**It worked** if `https://<anything>.<subdomain>.workers.dev` answers a
Cloudflare 404.

## 6. Make the Previews' API token

One token, in this account, used only by the trusted deploy jobs.

1. **Manage Account**, **Account API Tokens**, **Create Token**, **Create
   Custom Token**: "FRCDesignApp Previews CI".
2. Permissions, for this account alone:
    - Account: Workers Scripts, Edit
    - Account: Workers KV Storage, Edit
    - Account: D1, Edit
    - Account: Workers R2 Storage, Edit
    - Account: Account Settings, Read
3. Create it, and keep it for step 8. Note the account id too.

**It worked** if `npx wrangler whoami` with `CLOUDFLARE_API_TOKEN` set to it
lists the account and those permissions.

## 7. Deploy the base Worker

Every Preview is a Preview of `frc-design-app-preview`, which has to exist
first. Skip this step if **Workers & Pages** already lists it: a Preview
deploy may have made it.

Otherwise, build it as CI's build job does, then deploy it as the deploy job
does. `cloudflare.ts` calls Cloudflare's API with step 6's token, not
`wrangler login`:

```sh
export CLOUDFLARE_API_TOKEN='step 6 token'
export CLOUDFLARE_ACCOUNT_ID='the account id'
npm run build
rm -rf preview-build && mkdir -p preview-build
cp -r "$(dirname dist/*/wrangler.json)" preview-build/worker
cp -r dist/client preview-build/client && cp -r drizzle preview-build/drizzle
npx tsx scripts/environments/cloudflare.ts provision seed | tee provision.out
npx tsx scripts/environments/preview-config.ts seed \
    "$(sed -n 's/^d1_id=//p' provision.out)" "$(sed -n 's/^kv_id=//p' provision.out)" preview-build
npx wrangler d1 migrations apply DB --remote -c wrangler.preview-migrations.jsonc
npx --yes wrangler@4.169.1 deploy -c wrangler.preview.jsonc
```

**It worked** if the dashboard lists `frc-design-app-preview`, and its
**Previews** tab is there.

## 8. Set up the GitHub environments

In the repo's **Settings**, **Environments**:

1. **`staging`**: create it; GitHub can't rename `cert`. Add the same secrets
   `cert` has, with their values again, since GitHub never shows a secret's
   value. Deployment branches: `staging`.
2. **`pr`**: create it, with two secrets and nothing else:
    - `CLOUDFLARE_API_TOKEN`: step 6's token;
    - `CLOUDFLARE_ACCOUNT_ID`: the account's id.

    Deployment branches: **Selected branches**, the default branch alone
    (`staging` after step 10; `cert` until then). Only `preview.yml` and
    `preview-closed.yml` use it, and they run from the default branch on
    `workflow_run`. A pull request's own run uses its merge ref, so a workflow
    edited in a pull request can't read the token.

3. **`onshape`**: change its deployment branches from `cert` to `staging`.
4. Delete the `cert` environment once staging deploys (step 10).

**It worked** if `pr` lists exactly those two secrets, and its deployment
branches name only the default branch.

## 9. Set staging's Worker secrets

On the FRCDesign.org account:

```sh
npx wrangler secret put OAUTH_CLIENT_ID --env staging      # production's OAuth app's
npx wrangler secret put OAUTH_CLIENT_SECRET --env staging  # production's OAuth app's
```

Optionally, `GITHUB_TOKEN`: a fine-grained token with read-only access to this
public repository's pull requests. The picker lists pull requests with it;
without one, GitHub's limit for callers without a token applies.

Keep the Discord webhooks the `cert` Worker had.

Then the parts cache, which generated parts' renders live in (see
[architecture/generated-parts.md](./architecture/generated-parts.md)). Each
environment has its own bucket and its own ticket secret:

```sh
npx wrangler r2 bucket create frc-design-app-parts-staging
npx wrangler r2 bucket create frc-design-app-parts
npx wrangler r2 bucket create frc-design-app-parts-dev
openssl rand -hex 32 | npx wrangler secret put RENDER_TICKET_SECRET --env staging
openssl rand -hex 32 | npx wrangler secret put RENDER_TICKET_SECRET --env production
```

For `npm run dev`, put a `RENDER_TICKET_SECRET` of your own in `.dev.vars`.

Each environment takes release records from `fs` and CI with its own
`RELEASE_TOKEN`, set in [step 18](#18-post-releases-to-the-apps).

The renderer Container needs the account on the Workers Paid plan, with
Containers available. Each deploy builds its image with Docker, which GitHub's
runners have, and uploads OpenCascade's WebAssembly to the parts cache.

**It worked** if, after step 10's deploy,
`curl -sI https://staging.frcdesign.org/api/generated-parts/opencascade/2.0.0-beta.b5ff984.wasm`
answers 200, and the dashboard lists the renderer Container under **Workers &
Pages**, **Containers**.

Once production serves its parts from its own cache, delete the old
`frcdesign-parts` bucket, which nothing binds any more.

## 10. Merge, rename `cert` to `staging`, and deploy

1. Merge this pull request into `cert`.
2. **Settings**, **Branches**: rename `cert` to `staging`.
3. **Settings**, **Rules**, **Rulesets**: in `cert`'s ruleset, change the
   branch to `staging`, keeping the deploy key's bypass.
4. **Actions**, **Deploy**, **Run workflow** on `staging`.
5. In the dashboard, **Workers & Pages**, `frc-design-app-staging`,
   **Settings**, **Domains & Routes**: add the custom domain
   `staging.frcdesign.org`, as production has `app.frcdesign.org`.
6. Point local clones at it: `git fetch -p && git branch -m cert staging &&
git branch -u origin/staging staging`.
7. Change the `pr` environment's deployment branch to `staging`.

**It worked** if `curl -sI https://staging.frcdesign.org/init` answers a 302.

## 11. Delete the old cert Worker

Once staging serves, delete `frc-design-app-cert` in the FRCDesign.org
account's dashboard. Staging kept its D1, KV and R2 by id.

## 12. Check the FeatureScripts' first push on staging

The branch rewrote `featurescripts/`'s imports as paths, and every push now
ends a studio with a push record. On its first push to `staging`, `onshape.yml`
runs `fs push --force --yes`. Path and id imports hash alike, so it should
change no code. Until a studio has a record, a branch's second push of it is a
conflict; this push writes one only for studios it pushes. To give every studio
one, run the Onshape workflow once with every FeatureScript as a target, or
push one change that touches them all.

**It worked** if the run's push step pushes no code changes and commits
nothing.

## 13. Give staging production's groups

`scripts/environments/match-staging-groups.ts` says how, in its comment.
Then **Reload all** on staging, as the owner.

## 14. Check Emulate Onshape

Emulate Onshape opens the panel in a generated document the Worker answers
for (`lib/onshape/emulated/`). It needs nothing set and calls Onshape for
nothing.

**It worked** if staging's settings offer **Emulate Onshape** outside
Onshape, and with **Assembly** chosen, Mass Analysis lists the emulated
robot's plates, spacers and bracket.

## 15. Build the first seed

1. Add MKCad's test documents to `seed.toml`, and merge it.
2. **Actions**, **Rebuild seed**, **Run workflow** on `staging`.
3. When the run says to, open the app in Onshape and choose **Seed** in
   staging's build menu, **Staging** in the navbar. It's offered to the owner
   alone, once the seed's Preview is up.
4. In the seed's build menu, **Build seed**. When the groups have loaded,
   **Finish and archive**.
5. The run sees it archived, and exports the D1.
6. Pin each document's version in `seed.toml` from the seed page's groups, and
   run it once more.

**It worked** if a new pull request's Preview opens with the seed's groups and
thumbnails.

## 16. Try a pull request end to end

1. Open a pull request from a branch of this repository. **Preview** runs,
   and its summary has the url.
2. In Onshape, open staging, open **Staging** in the navbar, and choose the
   pull request.
3. The panel reopens on the Preview, signed in through staging, with the
   navbar saying so.
4. **Push FeatureScripts**, in that menu. If you can't edit the backend
   document, it sends you back to staging: choose your own in **Preview
   settings**.
5. Change a pushed studio in Onshape, push again, and check it's listed as
   "edited in Onshape".
6. **Back to staging**, then close the pull request. **Preview closed**
   deletes the Preview and its resources, and staging drops the choice.

## 16a. Try a generated part

1. On staging, open a group a part set's release placed. Or in a Preview, push a change to a part set to your own
   document (step 16), and open the contributor group it makes.
2. Open a configuration nobody has rendered: its preview renders in the browser, then shows.
3. Download its STEP file: it renders if need be, then saves.
4. Load the group again: the configurations the Container rendered meanwhile show at once.

## 17. Checks to record

Record each in `docs/ONSHAPE.md` or `environments.md`, as _observed_:

- step 1's answer: whether a new grant revokes a user's other refresh tokens;
- that the build keeps the `previews` block for `wrangler preview`, and that
  the version pinned in the workflows (`wrangler@4.169.1`) deploys it;
- whether Workers Builds would build Previews for forks. The workflows here
  use GitHub Actions, which skip forks;
- that `workflow_run` runs `preview.yml` from the default branch and its
  deploy job can read `pr`'s secrets, while the pull request's build can't;
- how long a first render in the browser takes, OpenCascade's download
  included, and whether Containers run in Worker Previews (Cloudflare documents
  partial support; Previews bind none for now).

## 18. Post releases to the apps

`fs` and the Onshape workflow post each release's record to the app (see
[architecture/releases.md](./architecture/releases.md)). This turns that on,
and gives each app the releases made before it. Do it in this order, once the
branch that posts is merged to `staging`. Each command is given for PowerShell
and for a POSIX shell.

1. Make each environment's token, and give it to Cloudflare, to GitHub's
   `onshape` environment, and to your `.env` for the posts below. Setting
   it again replaces one set before. In PowerShell:

    ```powershell
    foreach ($app in "staging", "production") {
        $bytes = New-Object byte[] 32
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        $token = -join ($bytes | ForEach-Object { $_.ToString("x2") })
        $token | npx wrangler secret put RELEASE_TOKEN --env $app
        $token | gh secret set "RELEASE_TOKEN_$($app.ToUpper())" --env onshape
        Add-Content .env "RELEASE_TOKEN_$($app.ToUpper())=$token"
    }
    ```

    In a POSIX shell:

    ```sh
    for app in staging production; do
        token=$(openssl rand -hex 32)
        echo "$token" | npx wrangler secret put RELEASE_TOKEN --env $app
        echo "$token" | gh secret set "RELEASE_TOKEN_$(echo $app | tr a-z A-Z)" --env onshape
        echo "RELEASE_TOKEN_$(echo $app | tr a-z A-Z)=$token" >> .env
    done
    ```

2. Check staging serves its releases. Until the posts below, it answers none:
   `curl -s https://staging.frcdesign.org/api/releases` (in PowerShell,
   `curl.exe`).
3. Post every release staging has, from `staging`'s commit. It spends a few
   Onshape calls a release, and two a Part Studio. The same in either shell:

    ```sh
    git fetch
    git checkout origin/staging
    npm run fs -- post --all --to staging
    ```

    A part set's record is built from the checkout. A release from before
    records names no commit, and is built from this one. A release that names
    another is left: the command ends by listing a `git checkout <commit>` and
    the `npm run fs -- post <set> --to staging` to run there, for each. Run
    those as listed, then `git checkout origin/staging` again.

    A part set released before releases built its studios in the backend
    fails here. It keeps loading from its manifest, as before. Its next
    release, from a `releases/` file, posts it.

4. On staging, as the owner, **Reload** the FeatureScripts tab once. An icon
   stays blank until a load reads its icon tab again.
5. Push `staging` to `main`, as [AGENTS.md](../AGENTS.md) says, and wait for
   the production deploy.
6. Post every release production has, from `main`'s commit, running whatever
   it lists as in step 3:

    ```sh
    git fetch
    git checkout origin/main
    npm run fs -- post --all --to production
    ```

7. On production, **Reload** the FeatureScripts tab once.
8. Rebuild the seed, as in [step 15](#15-build-the-first-seed), so Previews
   start with production's releases.

**It worked** if production's `/api/releases` counts every released
FeatureScript and part set, and production's fasteners still insert. In
PowerShell:
`(Invoke-RestMethod https://app.frcdesign.org/api/releases).records.Count`; in
a POSIX shell:
`curl -s https://app.frcdesign.org/api/releases | jq '.records | length'`.
From then on, the Onshape workflow's release step says "Posted it to
https://staging.frcdesign.org/api/releases", and its publish step the same of
production.

## 19. Remove the old path

Step 7 of [architecture/releases.md](./architecture/releases.md#building-it)
stops reading the tabs releases wrote before records. Merge it only once
step 18 has given every part set and FeatureScript a record, on staging and
production.

1. Release again each part set that step 18 couldn't post, from a
   `releases/` file. It isn't placed until its record is posted.
2. On staging, as the owner, delete the FRCDesignLib Test Document's group
   (`b82fec8aded5d7a705a3d658`). No release places it, and `fs` no longer
   names it.
3. Merge step 7. Its migration deletes the FeatureScripts webhook's row, so
   Onshape deactivates the webhook at its next delivery.

**It worked** if staging's and production's fasteners still insert and
fasten, and the FeatureScripts tab lists every released feature with its
icon.
