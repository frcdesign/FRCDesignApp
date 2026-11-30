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

## Code map

`src/backend/features/testbench/routes.ts` and
`src/backend/features/testbench/webhook-probe.ts`

```text
POST   /api/testbench/onshape                one Onshape call as the owner, answered whatever its status
GET    /api/testbench/webhooks               every probe, newest first, with its deliveries
POST   /api/testbench/webhooks               registers a probe's webhook
DELETE /api/testbench/webhooks/:probeId      unregisters it and forgets it
POST   /api/testbench/webhooks/deliveries    Onshape's deliveries, matched by ?probe=&token=
```

`src/backend/lib/onshape/client.ts`

```ts
// Onshape's response whatever its status, for probing Onshape rather than using it.
OnshapeApi.send(method: string, path: string, options?: SendOptions): Promise<Response>;
function onshapeUrl(path: string, options?: Pick<SendOptions, "version" | "query">): string;

interface SendOptions extends QueryOptions {
    /** The API version to call; the app's own by default. */
    version?: number;
    body?: unknown;
}
```

`src/backend/features/testbench/contract.ts`

```ts
const onshapeCallBody: ZodObject; // method, version, path, query, body

interface OnshapeCallResult {
    url: string;
    status: number;
    /** From just before the Worker sends it to Onshape's last byte. */
    durationMs: number;
    /** Every header Onshape answered with, names lowercased. */
    headers: Record<string, string>;
    /** Parsed when it is JSON, otherwise text; cut at MAX_BODY_CHARS. */
    body: unknown;
    truncated?: boolean;
}
```

`src/frontend/features/testbench/presets.ts` and
`src/frontend/features/testbench/rate-limit.ts`

```ts
function presetCall(
    id: PresetId,
    elements: PresetElements,
    script: string
): OnshapeCallBody | undefined;
// Names Onshape might put a limit, a count left or a reset time under.
function isLimitHeader(name: string): boolean;
function limitHeaderLines(headers: Record<string, string>): string[];

enum PresetId {
    EVALUATE_FEATURESCRIPT = "evaluate-featurescript",
    PART_STUDIO_FEATURES = "part-studio-features",
    ASSEMBLY_DEFINITION = "assembly-definition",
    ASSEMBLY_FEATURES = "assembly-features",
    DOCUMENT_ELEMENTS = "document-elements",
    SESSION_INFO = "session-info"
}

/** The tabs the presets call against, each pasted as a url. */
interface PresetElements {
    partStudio?: ElementPath;
    assembly?: ElementPath;
}
```

`src/frontend/features/testbench/copy-tab.ts`

```ts
// Undefined for a microversion source.
function moveElementCall(
    source: ElementPath,
    target: CopyTarget,
    flags: MoveElementFlags
): OnshapeCallBody | undefined;
// Undefined unless the source is in a workspace.
function copyElementCall(
    source: ElementPath,
    target: CopyTarget
): OnshapeCallBody | undefined;

/** Where the copy goes: a workspace, after `anchorElementId` when given. */
interface CopyTarget {
    workspace: WorkspacePath;
    anchorElementId?: string;
}

interface MoveElementFlags {
    isCopy: boolean;
    isDeepCopy: boolean;
}
```

`toDraft` in `src/frontend/features/testbench/call-draft.ts` turns a built
call into the Raw request tab's form.

`src/frontend/features/testbench/toolbar.ts` holds the toolbar endpoints'
calls and the shapes observed of them; the tabs are in
`src/frontend/features/testbench/components/`, under
`src/frontend/routes/testbench.tsx`.

## Storage

- **KV** `webhook-probe` (one key, every probe) and
  `webhook-probe-deliveries` (per probe, its last 50 deliveries): a day.
- Nothing else. A rate-limit check's answers live in the page until it's
  closed.

## Flows

### A call — `POST /api/testbench/onshape`

1. The owner guard, then the body is validated: a path of non-empty segments
   with no `..`, a version from 1 to 99.
2. `OnshapeApi.send` calls `https://cad.onshape.com/api/v{version}{path}` with
   the owner's token, refreshing it on a 401 as every call does.
3. Answers 200 with Onshape's status, headers, timing and body. A 429 is an
   answer here, not an error.

### A rate-limit check — the Rate limits tab

1. Each preset is a call Auto Assembly or insert makes per hole or per part,
   uncached, against the Part Studio or assembly a pasted url names; the Raw
   request tab's call is checked beside them.
2. **Check** makes one call; **Check all** makes each in turn, one at a time.
   Evaluating FeatureScript sends `{ script }` alone, as Auto Assembly does.
3. Each row shows Onshape's status and every header whose name looks like a
   limit's (`limitHeaderLines`), or every header when none does; a call
   Onshape refused shows its answer too.

### The custom toolbar tab

1. **List tools** reads the owner's user id (`/users/sessioninfo`) and lists
   `GET /toolbar/tools` at the chosen version, showing the owner's own tools
   (`ownerType` 0). Nothing is called until it's clicked.
2. **Create** posts the edited body to `/toolbar/tools/u/{userId}/create`;
   **Copy to create** fills it from a listed tool. **Remove** sends
   `DELETE /toolbar/tools/u/{userId}/delete` with `{ remove: [id] }`.
3. Each answer is shown whole, so a refusal says what Onshape wanted. Onshape
   refuses all of them from the app's token (see
   [ONSHAPE.md](../ONSHAPE.md#custom-toolbar)).

### Copying a tab

1. The owner pastes the tab to copy, from a workspace or a version, and a
   workspace to copy into. A target url with a tab open puts the copy after
   that tab (`anchorElementId`).
2. **Move element** posts `moveelement` on the target workspace, naming the
   source's version or workspace, with `isCopy` and `isDeepCopy` as checked.
   `isCopy` starts checked. Unchecked, the call may move the tab out of its
   document, and the tab says so.
3. **Copy element** posts `copyelement` into the target workspace. It needs a
   source in a workspace, since its body names no version.
4. Each is one call, shown whole when it answers. **Edit in Raw request**
   opens the call in that tab to change before sending, such as calling
   `moveelement` on the source document instead.

### The webhooks tab

1. Registers a transient webhook with the events and params chosen, pointed at
   the delivery route with a fresh token. The probe is stored before Onshape is
   asked, since Onshape pings the url before it answers.
2. Each delivery is kept, newest first. The tab polls every three seconds while
   shown. **Delete** unregisters the webhook and forgets the probe.

## User-facing strings

[strings/testbench.md](../strings/testbench.md).

## Invariants

- Every testbench route but the delivery route is the owner's alone; the
  delivery route takes only a probe's own token.
- A call goes to `cad.onshape.com` under `/api/`, with the owner's token, and
  nowhere else.
- The Worker makes one Onshape call per request, so no request runs long or
  fans out.
- Nothing the testbench does is retried: each retry would be another call
  against the account's allocation.

## Failure and recovery

| What goes wrong                   | What happens                      | What puts it right                  |
| --------------------------------- | --------------------------------- | ----------------------------------- |
| The owner's session has lapsed    | Calls answer 401, shown in red    | Sign in again                       |
| Onshape refuses a probe's webhook | The probe shows Onshape's refusal | Change the params; delete the probe |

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

_Last reviewed: 2026-11-08_
