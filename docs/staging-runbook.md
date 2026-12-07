# Staging runbook

The owner's one-time steps still to do, for staging, production and the
Previews. Work straight down it. Each step says where to click or what to run,
and how to tell it worked. The steps already done are in this file's git
history.
[architecture/environments.md](./architecture/environments.md) explains what
each piece is for, and [architecture/releases.md](./architecture/releases.md)
what the release records are.

Commands run from the repo root, with `npx wrangler login` to the FRCDesign.org
Cloudflare account. `.env` holds `RELEASE_TOKEN_STAGING` and
`RELEASE_TOKEN_PRODUCTION`, each on its own line. Each command is the same in
PowerShell and in a POSIX shell, but where a step says otherwise.

## 1. Release again the part sets made before records

`fs post --all --to staging` posted every release staging had, but four part
sets: Fasteners, FTC Fasteners, Retainers and FTC Retainers. Their releases
came before a soft release built a set's studios in the backend, so the
backend has none to record. They keep loading from their manifests until
[step 6](#6-remove-the-old-path).

A patch release of each builds them and posts the record. The
`releases/*-studios.toml` files ask for them, and the Onshape workflow on
`staging` makes each soft release and posts it.

**It worked** if the workflow's release step says "Posted it to
https://staging.frcdesign.org/api/releases" for each set, and on staging:

1. A fastener inserts and fastens.
2. A configuration nobody has rendered renders in the browser, then shows.
3. Its STEP file downloads.

## 2. Reload staging's FeatureScripts

On staging, as the owner, **Reload** the FeatureScripts tab once. An icon
stays blank until a load reads its icon tab again.

**It worked** if the tab lists every released feature, with its icon. Test
staging as long as you like before step 3.

## 3. Ship to `main`, and post production's releases

1. List what would move, as [AGENTS.md](../AGENTS.md#pushing-to-main) says,
   and push:

    ```sh
    git fetch
    git log origin/main..origin/staging
    git push origin origin/staging:main
    ```

2. Wait for the Deploy and Onshape workflows on `main`. The Onshape
   workflow's `fs publish` makes step 1's releases hard, and posts their
   records to production.
3. Post every release production has, from `main`'s commit:

    ```sh
    git checkout origin/main
    npm run fs -- post --all --to production
    ```

    It skips a FeatureScript the frontend no longer has, such as Robot spline
    shaft (renamed Robot spline profile) and Robot shaft end. For a part set
    released at another commit, it ends by listing the `git checkout` and
    `fs post` to run. Run those as listed, then `git checkout origin/main`
    again.

**It worked** if production's `/api/releases` counts every released
FeatureScript and part set, and production's fasteners still insert. In
PowerShell:
`(Invoke-RestMethod https://app.frcdesign.org/api/releases).records.Count`; in
a POSIX shell:
`curl -s https://app.frcdesign.org/api/releases | jq '.records | length'`.

## 4. Reload production's FeatureScripts

On production, as the owner, **Reload** the FeatureScripts tab once.

**It worked** if the tab lists every released feature, with its icon.

## 5. Build the seed

The seed copies production's releases, so build it after step 3.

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

**It worked** if a new pull request's Preview opens with the seed's groups,
thumbnails and released FeatureScripts.

## 6. Remove the old path

Step 7 of [architecture/releases.md](./architecture/releases.md#building-it)
stops reading the tabs releases wrote before records. Merge it only once
every part set and FeatureScript has a record, on staging and production.

1. On staging, as the owner, delete the FRCDesignLib Test Document's group
   (`b82fec8aded5d7a705a3d658`). No release places it, and `fs` no longer
   names it.
2. Merge step 7. Its migration deletes the FeatureScripts webhook's row, so
   Onshape deactivates the webhook at its next delivery.

**It worked** if staging's and production's fasteners still insert and
fasten, and the FeatureScripts tab lists every released feature with its
icon. From then on, the Onshape workflow's release step says "Posted it to
https://staging.frcdesign.org/api/releases", and its publish step the same of
production.

## 7. Give FeatureScripts' records their examples

The pull request after step 7 of
[architecture/releases.md](./architecture/releases.md#building-it) removes the
FeatureScripts load and its **Reload**. Each record carries its feature's
example instead, and the app's source sets the categories. Records posted
before it carry none, so post them again.

1. Merge it. Once it's deployed to staging, post staging's releases again and
   delete the load's Workflow, which nothing binds any more:

    ```sh
    npm run fs -- post --all --to staging
    npx wrangler workflows delete load-featurescripts-workflow-staging
    ```

2. Once it reaches `main` and is deployed, from `main`'s commit:

    ```sh
    git checkout origin/main
    npm run fs -- post --all --to production
    npx wrangler workflows delete load-featurescripts-workflow-prod
    ```

**It worked** if each FeatureScripts tab lists every released feature in its
category, with its icon and its example's thumbnail, and the owner sees no
build check on any.

## 8. Checks to record

Record each in `docs/ONSHAPE.md` or `environments.md`, as _observed_:

- whether a new grant revokes a user's other refresh tokens;
- that the build keeps the `previews` block for `wrangler preview`, and that
  the version pinned in the workflows (`wrangler@4.169.1`) deploys it;
- whether Workers Builds would build Previews for forks. The workflows here
  use GitHub Actions, which skip forks;
- that `workflow_run` runs `preview.yml` from the default branch and its
  deploy job can read `pr`'s secrets, while the pull request's build can't;
- how long a first render in the browser takes, OpenCascade's download
  included, and whether Containers run in Worker Previews (Cloudflare documents
  partial support; Previews bind none for now).
