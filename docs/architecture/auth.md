# Auth, access levels and environment

## Purpose

Who is calling, what they may do, and how the server reaches Onshape on their
behalf. Everyone signs in with their own Onshape account through OAuth. Aster and teams
also take an **account**, for whoever has none in Onshape: an email address,
signed in to with a code sent there (`features/accounts/`). Access beyond browsing comes from a library's Onshape admin
team, plus one owner set by configuration.

## Environment variables

| Name                                                                                             | Where it is set                                  | Read by                                            | Effect                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------ | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`                                                         | Secrets per environment; `.env` locally          | `onshape-oauth.ts`                                 | The Onshape OAuth app                                                                                                                                                                                                      |
| `OWNER_USER_ID`                                                                                  | `wrangler.jsonc` vars                            | `request-auth.ts`, `background-sessions.ts`        | The owner; unset grants nobody                                                                                                                                                                                             |
| `NODE_ENV`                                                                                       | `wrangler.jsonc` vars                            | `request-auth.ts`                                  | Anything but `production` arms the two dev overrides below                                                                                                                                                                 |
| `VITE_ACCESS_LEVEL_OVERRIDE`                                                                     | `.env`                                           | Server and client                                  | Server grants it (dev only); client views the app at it by default                                                                                                                                                         |
| `FORCE_SIGNED_IN`                                                                                | `.env`                                           | `request-auth.ts`                                  | Dev only: every caller is sessionless, a fake user with no Onshape session                                                                                                                                                 |
| `APP_URL`                                                                                        | `wrangler.jsonc` vars; `.env` to override in dev | `onshape-oauth.ts`, webhooks, `vite.config.ts`     | Where the app is served: the OAuth redirect uri, every webhook url, and the host the dev server accepts                                                                                                                    |
| `ENVIRONMENT`, `PREVIEW_NAME`                                                                    | `wrangler.jsonc` vars; a Preview's from CI       | `environments/choice.ts`, `preview-auth/routes.ts` | Which deployment this is; a Preview signs in through staging ([environments.md](./environments.md))                                                                                                                        |
| `GITHUB_TOKEN`                                                                                   | Staging's secret, optional                       | `environments/previews.ts`                         | A read-only token the picker lists pull requests with; unset asks GitHub without one                                                                                                                                       |
| `RELEASE_TOKEN`                                                                                  | Secret per environment; `.dev.vars` locally      | `releases/routes.ts`                               | What `POST /api/releases` takes a release record with, and grants nothing else; unset takes none. `fs` sends it from `RELEASE_TOKEN_STAGING` or `RELEASE_TOKEN_PRODUCTION`, in `.env` or the Onshape workflow's secrets    |
| `FIRST_FRC_API_USERNAME`, `FIRST_FRC_API_TOKEN`, `FIRST_FTC_API_USERNAME`, `FIRST_FTC_API_TOKEN` | Secrets per environment, optional                | `teams/first-teams.ts`                             | What each program's team list is read with nightly. The usernames are secrets too, since a deploy removes a plain variable added in the dashboard; unset leaves it as it was, and a team not listed is known by its number |
| `FEATURESCRIPTS_DOCUMENT_ID`                                                                     | `wrangler.jsonc` vars                            | `releases/routes.ts`                               | The frontend document FeatureScript records are taken for; unset takes none                                                                                                                                                |
| `DISCORD_ALERTS_WEBHOOK_URL`                                                                     | Secret per environment                           | `performance/watch.ts`                             | Discord webhook of the private text channel alerts go to; unset, they're only on the dashboard                                                                                                                             |
| `CLOUDFLARE_BILLING_TOKEN`                                                                       | Secret on staging alone                          | `performance/costs.ts`                             | Cloudflare API token with Billing Read on the account, and nothing else; unset, no costs are read                                                                                                                          |
| `DISCORD_APP_WEBHOOK_URL`                                                                        | Secret per environment; `.env` locally           | `feedback/channels.ts`                             | Discord webhook for reports about the app and the Version Manager; unset refuses them                                                                                                                                      |
| `DISCORD_FRC_DESIGN_LIB_WEBHOOK_URL`                                                             | Secret per environment; `.env` locally           | `feedback/channels.ts`                             | The same, for FRCDesignLib and MKCad                                                                                                                                                                                       |
| `DISCORD_CONFIG_LIB_WEBHOOK_URL`                                                                 | Secret per environment; `.env` locally           | `feedback/channels.ts`                             | The same, for ConfigLib                                                                                                                                                                                                    |
| `DISCORD_FEATURESCRIPTS_WEBHOOK_URL`                                                             | Secret per environment; `.env` locally           | `feedback/channels.ts`                             | The same, for FeatureScripts                                                                                                                                                                                               |

### Turning on email sign-in

Without an `EMAIL` binding, nobody is offered email sign-in. In development the
code is logged instead of sent. To turn it on, onboard `frcdesign.org` under
Email Sending in Cloudflare's dashboard, then add this to the environment in
`wrangler.jsonc`:

```jsonc
"send_email": [
    {
        "name": "EMAIL",
        "allowed_sender_addresses": ["aster@frcdesign.org"]
    }
]
```

`README.md` also lists `API_ACCESS_KEY` and `API_SECRET_KEY`, which no code
reads.

Bindings (`DB`, `KV`, `BLOB`, `PARTS`, `ASSETS`, the workflows,
`CLIENT_RELAY`, `EVENT_LOG`, `PERFORMANCE`) are
declared in `wrangler.jsonc` per environment and typed in `AppBindings`. Run
`npx wrangler types` after changing them.

## Invariants

- The cookie holds only an opaque id; tokens never leave KV.
- Auth cookies are written only through `setAuthCookie` and `clearAuthCookie`:
  always partitioned, and at most one `Set-Cookie` per name per response.
- No unpartitioned cookie ever carries an auth cookie's name. The browser
  sends an older one first and `getCookie` reads the first, so one would hide
  the session: the caller signs in and still reads as signed out.
- A session is only created by a completed sign-in, with a fresh id.
- Only Onshape refusing a refresh, or there being no session, reads as signed
  out. A session that can't be read or refreshed just then fails the request, so
  the app asks again. Requests side by side each refresh: one that's refused uses
  what another saved.
- A Preview never holds a refresh token or the OAuth client secret. Its
  session holds an access token and staging's handle (`stagingHandle`), and
  `getOnshapeApiFromSessionId` refreshes it from staging
  (`tokenFromStaging`).
- `libraries.adminTeam` is written only by `saveAdminTeam`, which writes the KV
  copy with it.
- Access is decided on the server per library; the client's viewed level only
  hides UI and can never exceed the server's.
- Every elevated route checks the library the resource belongs to, not one the
  request claims.
- The dev overrides do nothing when `NODE_ENV` is `production`, and an override
  still requires a session, real or sessionless, to pass a guard.
- Production has no sessionless caller: `EMULATION_HEADER` is ignored there,
  and `NODE_ENV` turns `FORCE_SIGNED_IN` off.
- An account is never an Onshape session: `isSignedIn` is false for one, so a
  route refuses it unless it asks with `requireIdentified`. Only Aster, agents
  and teams do. It has no library access beyond a user's.
- An account's id stands wherever an Onshape user id does. It's a UUID, and an
  Onshape id is 24 hex digits, so neither is ever taken for the other.
- An emailed code works once, for ten minutes and five guesses, and only the
  newest does. Its limits are in D1, since KV's would lag. Only its hash is
  kept, for a day.
- Asking for a code answers the same whether or not the address has an account.
- A deleted account is signed out everywhere: its session is looked up in D1.
- An AI agent's key, or the token of one that signed in, is no session: it stands for a person only on the routes
  [aster.md](./aster.md) names. A key reaches Onshape only to download a library's
  part, for an admin, under the session they allowed that from
  (`agents/onshape-access.ts`), which it's never sent. A token never does.
- The access level is a D1 read; no request calls Onshape to decide access.

## Decisions

- **A code, not a password or Google.** Nobody has one to choose, reuse or
  reset. Google blocks an app its admin hasn't approved for students under 18
  on a school's account.
- **An account isn't joined to an Onshape one.** Someone with both is two
  people here. Joining them would move every row keyed by user.
- **Access reads the admin team from KV, not D1.** Every `/api/access-data` and
  every guard asks for it, and D1 failing made each of them fail with it. KV
  lags a write by up to a minute, so someone removed from a team keeps their
  level that long after the sync; the hour's expiry bounds a copy that a write
  missed.
- **Sign in as the session's enterprise.** OAuth's `company_id` takes an
  enterprise's id alone, and the session company is exactly that: Onshape
  fills it in for an enterprise and sends `cad` everywhere else. Asking for the
  document's company instead sent an educator plan classroom's id, which OAuth
  refused as "Invalid company ID", so no classroom launch could sign in.
- **Who owns the document, from the document.** A launch can't tell a
  classroom from an enterprise by its `companyId`, so the document's own
  `owner` says which notice to show. It comes in the same response as the
  permissions, so the check is one Onshape call per launch. The launch is the
  fallback for a document the grant can't see.
- **Match the launch's user, not only its company.** Every personal account
  shares the company `cad`, so a session left from another personal account,
  such as a team's shared one on the same browser, passes the company check
  and then can't see the owner's own document. Onshape names the launching
  user in `userId`, and the session's user comes back with its company from
  the same `sessioninfo` call, so comparing them costs nothing.
- **A personal grant opens a personal document from any session.** An
  enterprise's grant can't edit a personal document, and OAuth can't be asked
  for the personal account. Holding the session to the session company made
  `/init` sign in as the enterprise again straight after the caller chose
  their personal account, so **Sign in** on the access page never took.
- **Onshape teams as the permission source.** Library admins already manage the
  documents in Onshape; the app mirrors that rather than keeping its own roles.
- **Synced, not live.** Asking Onshape on every request would spend the
  allocation and add latency; membership rarely changes, and Onshape says when
  it does.
- **Ask about the document, not only the company.** The grant's company can
  match the document's while it still can't edit it, which surfaced as
  a 403 on the first insert. One call per launch finds it before anything is
  tried.
- **Partitioned cookies.** Keyed to the top-level site, they survive a browser
  that blocks third-party cookies. The panel and the standalone app hold
  separate sessions, each signed in on its own; `/init` already signs the panel
  in, so nothing relies on sharing one.
- **`__Host-` names, not the names the cookies had unpartitioned.** A
  partitioned cookie is separate from an unpartitioned one of the same name,
  and Chrome sends the older first. Expiring the old one in the same response
  fails in Firefox, which partitions a frame's cookies regardless, so the
  expiry lands on the new cookie. New names leave the old cookies unread until
  they expire; `__Host-` also keeps a subdomain from setting them.
- **Login state in a cookie, not KV.** A caller who abandons sign-in keeps the
  session they had, and nothing needs cleaning up.
