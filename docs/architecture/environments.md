# Environments

## Purpose

Where the app runs besides production, and how a pull request is tried in
Onshape.

- **Production** (`app.frcdesign.org`) deploys from `main`.
- **Staging** (`staging.frcdesign.org`) deploys from `staging`, signs every
  non-production session in, keeps their refresh tokens, and is what the panel
  opens by default.
- **Previews** are Worker Previews of one base Worker, one per pull request
  from this repository. Each starts with a copy of staging's D1.
- **Development** is `npm run dev`.

It is not a way to try a fork's pull request: forks get no Preview.

## Invariants

- Production shows no build menu; staging and every Preview do.
- A Preview's name is `pr-<number>`, and its origin is
  `previewOrigin(name)`. Nothing else is taken as a Preview's origin.

- No refresh token or OAuth client secret is ever sent to a Preview. It gets
  access tokens alone, from staging, and only while its handle lasts.
  Every non-production sign-in finishes on staging.
- Production never offers Emulate Onshape or Testing, and never answers a
  call from the emulated document: its Worker sets no `EmulatedOnshape`.
  Elsewhere an emulated call never reaches Onshape.
- Production signs no caller in without an Onshape session. Elsewhere a
  sessionless caller sends nothing to Onshape, and is refused what needs a
  session (`requireOnshapeSessionMiddleware`).
- Staging mints a code only for the Preview this browser's picker chose.
- A code is spent once, by the Preview it names.

- A Preview writes only its own D1, KV and R2. No two Previews bind the same
  one. It reads staging's buckets, and never writes them.
- A new Preview's D1 is staging's, less its webhooks,
  `preview_settings`, accounts, invite links, reports and kept log.
- Every statement of that copy stands alone: under D1's 100 KB, and after the
  rows it references. A D1 import commits part-way, checking foreign keys each
  time, and D1's own export heeds neither.
- A Preview whose pull request isn't open is deleted by the next cleanup, at
  most a day later.
- Only jobs running from the default branch can read the Cloudflare token: the
  `pr` environment's deployment branches are the default branch alone.
- No job that holds the token runs code from a pull request. It uploads the
  pull request's bundle and applies its migrations to that Preview's D1.
- A Preview's bindings come from `preview-config.ts`, never from the build.
- Forks get no Preview: every Preview job checks the head repository.
- In a Preview, every Workflow binding runs in `PreviewWorkflowRunner`.
- A `step.do` that finished never runs again in the same instance.

- Push FeatureScripts writes only to the main workspace of the user's
  FeatureScript document. With none chosen, it writes nothing, and never
  the backend.
- It resolves every import, of studios the branch changed or not, to the tab
  `pairTabs` pairs it with.
- It overwrites a studio only when Onshape's copy is this branch's last push or
  what the branch started from, or the user says so.
- Every studio it writes ends with a push record in the same call.
- It never deletes a tab. It versions only the user's own document.
- The picker's choice is per person and per browser; a closed pull request's
  choice is dropped at the next `/init`. No choice leaves the panel on a build
  that isn't there.

## Decisions

- **Only a Preview that answers is offered.** A choice of a Preview that
  isn't up sends every launch of the panel to nothing, with no menu to leave by.
- **No workspace per pull request.** As with git branches, two pull requests
  shouldn't change one studio at once; the push record catches it.
- **Conflicts are decided from a record in Onshape, not git history.** Every
  push ends a studio with its branch and hash, in the same call, so it costs
  nothing and can't race. Push FeatureScripts and `fs push` read the same
  record, so they agree. Studios with no record conflict until a push writes
  one.
- **Push FeatureScripts writes in a request, and builds in a Workflow.** A
  pull request changes a few studios; a first push to an empty document
  creates every tab and may need several presses. Building a part set takes
  many calls, so it runs in a Workflow after the write.
- **One Cloudflare account, with CI split in two.** The pull request's code
  is built where no secret is readable. Only jobs from the default branch
  hold the token, and they run nothing from the pull request. A second
  account would add setup without protecting more.
- **A new Preview copies staging's D1.** It then shows what staging shows,
  with no Onshape calls and no one building it by hand. The export blocks
  staging's D1 for its length, once per new pull request, which a test
  environment can take. Copying at deploy keeps the copy current and needs no
  archive.
- **The copy keeps staging's users, favorites, recents and analytics.**
  Staging holds contributors' test data, and a person sees their own in a
  Preview. Accounts and invite links go, since an account is
  somebody's email address and nobody signs in to a Preview with one.
  Staging's webhooks and `preview_settings` go too: the webhooks
  are registered to staging with its tokens, and staging grants each Preview
  session its FeatureScript document.
- **A Preview reads staging's buckets; it doesn't copy them.** Copying every
  thumbnail would slow each deploy by the bucket's size. Reads fall through
  per key, and writes stay in the Preview's own buckets. The Preview binds no
  renderer Container, so its browsers render what neither bucket holds.
- **Cleanup sweeps the account.** GitHub runs no `pull_request` workflow for a
  pull request with a merge conflict, closing included. A sweep of what the
  account holds, against the open pull requests, also catches a failed or
  missed run. The daily run covers pull requests into other branches, which
  the `pr` environment refuses.
- **The workers.dev subdomain is a staging var,** `WORKERS_SUBDOMAIN`. Staging
  and the deploy job both need it, and the dashboard is its only source.
- **Workflows run in a Durable Object in Previews.** Cloudflare doesn't make
  Workflows per Preview yet; its docs say it's planned. The runner goes then.
- **The Preview upkeep routes need no secret.** A Preview holds disposable
  test data, and its route only empties its own buckets.
- **Staging hands Previews access tokens; it doesn't proxy their calls.** The
  pull requests are this repository's own, from people with write access, and
  the app holds no financial or personal data worth stealing. So a Preview
  acts as its signed-in user while they use it, as production does. Keeping
  the refresh token and client secret on staging stops it keeping access after.
  Limits on what a Preview may ask of Onshape can be added on staging later.
- **Emulation over a real demo document.** A document someone keeps in
  Onshape only shows its reads, and needs recording again when the app asks
  for something new. A generated one shows writes too, changes with the code,
  and spends no Onshape calls. A new endpoint is a function in `endpoints.ts`.
- **Signed out, an emulated launch is a fake user.** Anybody can try the
  guarded pages on staging or a Preview without an Onshape account. The fake
  user can only reach the emulated documents and the app's own storage, which
  outside production is test data.
- **The FeatureScript document is set where it's used.** A Preview can't read
  staging's cookies, so it saves through its handle, as it gets tokens. One
  setting serves every Preview, since staging grants it to each.
- **The emulator is answered in `OnshapeApi`,** below every route and
  Workflow, so a page needs no change to run on it. The client holds only the
  hook; the Worker's entry sets it, so production's never does.
