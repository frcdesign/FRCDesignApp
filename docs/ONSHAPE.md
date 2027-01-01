# How Onshape works

What we know about Onshape's behavior, for anyone changing code that calls it.
Each fact says where it comes from:

- _documented_ — Onshape's API guide or its OpenAPI spec says so.
- _observed_ — seen in the running app or in testing; Onshape doesn't promise it.
- _unverified_ — the code assumes it, and nobody has seen it either way yet.

Feature documents in [`architecture/`](./architecture/README.md) say what the
app does with these facts and link here rather than explaining Onshape again.
When you learn something about Onshape, add it here. When Onshape proves an
entry wrong, fix the entry and every piece of code that relied on it.

[Glassworks](https://cad.onshape.com/glassworks/explorer) runs any endpoint
against your own account, which is the quickest way to check an entry. The
owner's testbench at `/testbench` ([testbench.md](./architecture/testbench.md))
makes any call at any API version, shows which webhook events fire, and
shows the rate-limit headers Onshape answers each call with.

## Documents, workspaces, versions and microversions

A **document** holds **workspaces** and **versions**, and each of those holds
the same set of **elements** (tabs). Every id is a string unique within its
level: `documentId`, then an `instanceId` with its `instanceType` (`w`, `v` or
`m`), then an `elementId`. The app's path types for these are in
`src/backend/lib/onshape/path.ts`; [GUIDE.md](./GUIDE.md) shows how to build
them and the urls they become.

- **A workspace** is a branch someone edits. Every document has a default
  workspace, named on `GET /documents/{did}` as `defaultWorkspace` — _documented_.
  That it is always sent is _unverified_; the load throws when it isn't.
- **A version** is an immutable snapshot cut from a workspace. Nothing can be
  written to a version, and references between documents always point at one —
  _documented_.
- **A microversion** is the state of a document after one change. Every edit
  makes a new microversion, whether or not a version is ever cut. A microversion
  can be read and never written — _documented_.
- **An element's `microversionId`** (in `contents`) is the microversion it last
  changed in. It moves whenever the tab changes, including a change that comes
  from a tab it depends on: Onshape carries that change on to the dependent tab
  by itself. Cutting a version doesn't move it, and nor does reordering tabs, so
  an untouched tab has the same microversion in the workspace and in every
  version since its last change — _observed_. The load skips unchanged tabs on
  this, thumbnails are stored under it, and the library's change badges compare
  it ([loading.md](./architecture/loading.md),
  [thumbnails.md](./architecture/thumbnails.md),
  [version-manager.md](./architecture/version-manager.md)).
- **Edits since the last version** are counted per workspace, as
  `changesSinceVersionSave` on `GET /documents/d/{did}/w/{wid}/insertables`,
  and absent for a version — _documented_ as a field, its meaning _observed_.
  There is no count per tab. The endpoint's `elementId` parameter names the tab
  something is being inserted into, not a tab to count — _unverified_.
- **Versions** list oldest first, starting with the one Onshape names "Start"
  — _observed_. `POST /documents/d/{did}/versions` cuts one, takes the workspace
  in the body as well as the document in the path, and needs write on the
  document — _documented_. Onshape's own dialog suggests `V<n>`, one past the
  highest such name — _observed_.
  Whether two versions of a document may share a name is _unverified_: a
  Preview's push adds " (2)" to a name already taken
  ([releases.md](./architecture/releases.md)).
- **A new document** is made by `POST /documents` with its `name` and
  `isPublic`, owned by the signed-in user, and answers it with its `id` —
  _unverified_: the trimmed spec in `fs/src/onshape-api/reference/` leaves it out. Create document uses it with `isPublic: false`
  ([environments.md](./architecture/environments.md)).
- **Contents** (`GET /documents/d/{did}/{wvm}/{wvmid}/contents`) answers a
  folder tree in tab-bar order and a flat list of elements. Some tabs are in
  the flat list and missing from the tree — _observed_.
- **Folders and tab order** are read-only to the API: no endpoint makes a
  folder, moves a tab into one or reorders tabs. `moveelement` only moves tabs
  between documents — _documented_, by their absence from the OpenAPI spec.
- **A few endpoints take a bare document id with no `/d/`**:
  `GET /documents/{did}` and `GET /documents/{did}/permissionset` —
  _documented_.

### References between documents

- `GET /documents/d/{did}/w/{wid}/externalreferences` lists every version of
  another document the workspace's tabs reference, and the latest version of
  each such document. It is missing from the OpenAPI spec and appears to work
  only with OAuth; its shape is _unverified_.
- `POST /elements/d/{did}/w/{wid}/e/{eid}/updatereferences` moves one tab's
  references. That it needs write on the tab's document and link on each
  document it references, and its body shape, are _unverified_.

[version-manager.md](./architecture/version-manager.md) is built on both.

### Copying tabs between documents

Onshape's OpenAPI spec has two endpoints that copy a tab into another document.
Their fields are _documented_ there; what they do with them is _unverified_.
The testbench's **Copy tab** tries both
([testbench.md](./architecture/testbench.md)).

- `POST /elements/copyelement/{did}/workspace/{wid}` copies into the workspace
  in its path. Its body names the source as `documentIdSource`,
  `workspaceIdSource` and `elementIdSource`, so it copies only from a
  workspace. `anchorElementId` places the copy after that tab, and it goes
  last without one — _documented_.
- `POST /documents/d/{did}/w/{wid}/moveelement` takes `elements` and a source:
  `sourceDocumentId` with `sourceWorkspaceId` or `sourceVersionId`. It takes a
  target as `targetDocumentId` and `targetWorkspaceId`, or `isNewDocument` —
  _documented_. It answers `elementOriginalToNewMap` and the new document's
  ids. The spec describes neither the endpoint nor its `isCopy` and
  `isDeepCopy` flags. Which document its path should name is _unverified_.
- What either does with a reference to another tab in the source document,
  such as a Feature Studio's feature or a derived Part Studio, is
  _unverified_.

## Elements

- An anonymous `GET /documents/d/{did}/w/{wid}/elements` can give a tab the name
  it had before a rename, minutes after it or later. It did on 2027-01-01, and a
  release wrote into the wrong tab. A tab's metadata, read signed in, had the
  new name.
- The types the app handles are `PARTSTUDIO`, `ASSEMBLY`, `DRAWING`,
  `FEATURESTUDIO` and `BLOB` (`OnshapeElementType`) — _documented_.
- A part studio can hold any number of parts. An **open composite** is a part
  studio whose parts include a composite (`bodyType: "composite"`) beside the
  parts it is made of; the composite is the one to use, and its constituents
  are ignored — _observed_.
- **An assembly definition lists each distinct part and subassembly once**, in
  `parts` and `subAssemblies`, nested ones included, however many instances it
  has. An instance finds its entry by tab, configuration, microversion and part
  id, never by position — _documented_ (`BTAssemblyDefinitionInfo` in
  <https://cad.onshape.com/api/openapi>).
- A part studio's thumbnail is rendered when it is saved, and can still be
  being written out just after — _observed_.
- A document's list of elements can leave out a tab created seconds before,
  though the create call returned its id and writes to it work: `fs` lists
  again after a pause (`listUntilFound`) — _observed_.
- **A Hole feature attributes every face it makes** with a `HoleAttribute`:
  the hole's cylinder and a countersink's cone alike. Its `holeType` is the
  hole's style (`SIMPLE`, `C_BORE`, `C_SINK`), and a tapped hole's says
  `isTappedHole` with its `majorDiameter`. Its edges carry none, but in sheet
  metal. Std's source (`hole.fs`, `holeAttribute.fs`) says so; std's types are
  internal, so this can change — _documented_.
- **A Part Studio's feature list can name a feature that's gone.** Deleting the
  one it named answered 404, "Feature not found", an hour after the tab was last
  built, with no other write to it by `fs` between — _observed_ (2026-12-23). That
  the list was behind is _unverified_.

## Configurations

A part studio or assembly declares **configuration parameters**
(`GET /elements/d/{did}/{wvm}/{wvmid}/e/{eid}/configuration`): enum, quantity,
boolean and string, told apart by `btType` (`OnshapeParameterType`) —
_documented_. [configurations.md](./architecture/configurations.md) covers what
the app makes of them.

- A parameter or an enum option can be hidden by a **visibility condition**.
  An always-visible parameter carries a no-op condition,
  `BTParameterVisibilityCondition-177` — _observed_.
- **A list none of whose options show is hidden**, as a parameter hidden by its
  condition is — _observed_.
    - A configuration setting such a list to anything but its default regenerates
      nothing: the part studio answers no parts, and an instance inserted with it
      errors. The same configuration without it answers the part. Seen with the
      Fasteners washer studio: `vendor=WCP;type=OD_3_8_X_0_031;finish=BLACK`
      gave no part, `vendor=WCP;type=OD_3_8_X_0_031` gave the washer —
      _observed_.
- Onshape doesn't mark what a parameter is for. A part number, a derivation
  variable or a channel is only recognized by its name — _observed_.
- **A configuration is sent as text**, `id=value;id=value`.
    - As a query parameter, only `;`, `=` and `%` in a value are escaped. A value
      encoded twice reaches Onshape as `0.381%20m`, which isn't a quantity —
      _observed_.
    - Onshape reads a `+` in the query literally, and ignores a configuration
      with one in it without an error. Spaces have to be sent as `%20` —
      _observed_.
- **A quantity** can be sent as an expression, such as `(2 + 3) in`. A derived
  feature shows the value as it was sent — _observed_.
- **Onshape names a render by the value it computes from what it is sent**, so
  the same length spelled in other units, or rounded, can render separately —
  _observed_.
- **An integer quantity parameter** (`BTMConfigurationParameterQuantity-1826`,
  `quantityType` `INTEGER`) holds its range and default in `rangeAndDefault`,
  as ConfigLib's custom pulleys' Teeth does — _observed_. A feature parameter
  reads it by the expression `#<parameterId>`. Writing one as `fs build` does
  (`rangeAndDefault` as `BTQuantityRange-181`, `units` empty) — _unverified_.
  Nor is writing a length or angle one, with its `units` as Onshape spells
  them (`inch`), or a condition that names a checkbox — _unverified_.
- **A text parameter** (`BTMConfigurationParameterString-872`) holds its
  default in `defaultValue`, as ConfigLib's custom pulleys' Color does
  (`4DD188`) — _observed_. An `isAnything` feature parameter reads it by the
  expression `#<parameterId>`, as any expression reads a variable
  (fsdoc/uispec.md) — _documented_. That a Text input is such a variable, and
  `fs build` storing the parameter as a `BTMParameterQuantity-147` expression
  — _unverified_.
- **Inserting a part studio** with an empty configuration is refused; an
  assembly's is fine — _observed_.
- **A list left out of a STEP export** isn't always exported at its default.
  Two part studios whose default option's id isn't `Default`, while another
  option's is, exported that other one, though the parts call named the true
  default. Naming the default exports it — _observed_ (2026-12-30). That an
  insert leaving it out takes the true default is _unverified_.
- **Metadata** (`GET /metadata/...`) with computed properties is slow, which
  matters when it is asked once per configuration — _observed_.
- **Units** are per document, and
  `onshape.model.lifecycle.updateworkspaceunits` fires when a workspace's
  change — _observed_.
- **A document's mass unit** is `defaultUnits`' entry keyed `MASS`, one of
  `kilogram`, `gram`, `pound` and `ounce`, with its precision in
  `unitsDisplayPrecision` under the unit's name — _unverified_. The app shows
  kilograms when it finds none it knows.

## Decals

- **A custom feature prints an image on a face** with std's `decalUtils.fs`: an
  image tab's `BLOB_DATA`, a coordinate system, and the face's attribute.
  Whether what one makes draws everywhere the Decal feature's do is
  _unverified_.
- They go on **planar and cylindrical faces only**, from a PNG, JPG, GIF or BMP
  of at most 4096 by 4096 pixels, not an SVG. Transparency works — _documented_.
- Drawings show them in shaded views only, and Render Studio shows them —
  _documented_. A STEP export doesn't carry them — _unverified_.

## Bill of materials

[mass-analysis.md](./architecture/mass-analysis.md) is built on these.

- **The BOM** (`GET /assemblies/d/{did}/{wvm}/{wvmid}/e/{eid}/bom`) answers
  `headers` and `rows`. Each row's cells are `headerIdToValue`, keyed by a
  header's `id`. `indented` with `multiLevel` expands every subassembly.
  `includeExcluded` and `ignoreSubassemblyBomBehavior` keep rows a team's BOM
  would hide. `generateIfAbsent` answers an assembly with no BOM yet instead
  of 404 — all _documented_.
- **A BOM row's `itemSource`** names the item's `documentId`, `elementId`,
  `partId`, `wvmType`, `wvmId` and `configuration`. `nonGeometricItemId` marks
  a row added by hand — the fields _documented_, their meaning _unverified_.
- **What the app assumes of the BOM**, all _unverified_:
    - a subassembly's rows follow it at `indentLevel` one deeper, and it has no
      `partId`;
    - a row's quantity is per one of its parent;
    - the columns are named "Name", "Quantity", "Mass" and "Mass override";
    - a Mass cell is a number, a string such as `1.5 lb`, or an object holding
      a value and unit; a part with no material has none;
    - a row's `relatedOccurrences` are its item's instances, each a path of
      instance ids from the top assembly down, joined by `/` or as an array.

## Thumbnails

[thumbnails.md](./architecture/thumbnails.md) covers how the app uses these.

- The element thumbnail endpoint is unreliable in its version form and reliable
  in its workspace form — _observed_.
- An empty Part Studio may have no thumbnail: the workspace form answered 404,
  "No thumbnail found with that ID.", moments after one was made, and still
  hours later — _observed_.
- Asked with `Accept: image/*`, a thumbnail still rendering answers 406 rather
  than 404; `*/*` gets the 404 — _observed_.
- **A configuration's thumbnail.** On a version, `insertables` with
  `elementId` and `configuration` reports a `predictableThumbnailId`; the first
  request for `GET /thumbnails/{id}/s/{size}` starts the render, and it answers
  404 until the render is done — _observed_. In a workspace, insertables reports
  one id for every configuration — _observed_. The documented configured
  thumbnail endpoint (`/ac/`) returned the default image — _observed_.
- **Asking for a second render abandons the first**, so ask for one size at a
  time — _observed_.
- **A workspace's own thumbnail** is served only to an OAuth caller, never to a
  browser fetching it directly — _observed_.

## Accounts, companies and teams

- **An owner** (`BTOwnerInfo`) is a user (`type: 0`) or a company (`type: 1`).
  A company is an enterprise or an educator plan's classroom;
  `isEnterpriseOwnedResource` tells them apart — the fields are _documented_,
  their meaning _observed_.
- **`cad`** is the company id of everything outside an enterprise: a personal
  account and a classroom alike — _observed_.
- **A launch** carries `companyId`, the company that owns the document (`cad`
  for a personal one), and `sessionCompanyId`, the company the caller's session
  is in: an enterprise's id, and `cad` everywhere else. Onshape adds both on
  its own, so the extension's action url names neither — _unverified_.
  [auth.md](./architecture/auth.md) covers sign-in.
- **OAuth's `company_id`** takes an enterprise's id and nothing else: a
  classroom's id is refused as "Invalid company ID", and `cad` is rejected.
  Without one, Onshape asks the caller which account to use — _observed_.
- **Every personal account shares the company `cad`**, so the company alone
  doesn't tell two personal accounts apart; the launch's `userId` does —
  _observed_.
- **Public documents** (`public` on the document) can be viewed and copied by
  every Onshape user — _documented_. An enterprise's document is never public
  — _observed_. Whether any user may also export one is _unverified_. Some reads
  of a public document answer without credentials, but a translation doesn't
  ("Unauthenticated API request", 401) — _observed_. Listing a public or
  link-shared document's tabs is one of them: `fs` lists them so —
  _observed_. A public version's Part Studio `/features` is another. Its
  `/parasolid`, `/stl`, `/gltf`, `/tessellatededges` and `/bodydetails`, and an
  assembly's definition and `/features`, all answer 401 — _observed_,
  2026-12-30. `GET /documents/{did}` answers too, for a link-shared
  enterprise document as for a public one, on cad.onshape.com as on the
  enterprise's own address, with `public` false — _observed_, 2026-12-31.
- **A private OAuth app can be shared with a team,** whose members then see its
  extensions; nobody else does — _observed_ by the owner, 2026-12-01.
- **Teams** are owned by a company, or by a person (an old kind Onshape no
  longer creates). A team's events reach only a webhook registered on the
  company that owns it, by an admin of that company; a person's team has no
  such company, so it can't be watched — _documented_ (`companyId` on a
  webhook) and _observed_. Members are paged, 20 at a time — _observed_.
- **Who administers a company**: `GET /companies/{cid}` answers `BTCompanyInfo`,
  whose `admin` says whether the caller administers it. Registering a team
  relies on it — _unverified_, and unverified for a classroom in particular.
- **A company's people**: `GET /companies/{cid}/users` lists them, 20 a page,
  each with `admin` and `guest`; `roleFilter` narrows it by role ordinal, `0`
  owner and `1` admin — _documented_. How it reads several `roleFilter`s, and
  whether anyone but a company admin may list them, a classroom's in
  particular — _unverified_. Team syncs run under an admin's session for this.
- **Who may read a team's members**: a sync reads a registered Onshape team's
  members, and an admin team's, under an admin's session, and keeps the last
  list when refused. Whether an ordinary member may read them — _unverified_.
- **A company's documents are the company's**: a document in an enterprise is
  owned by it, never by an Onshape team in it, so nothing on the document says
  which of its teams it belongs to — _unverified_.

## Permissions

- `GET /documents/{did}/permissionset` answers the caller's permissions on a
  document, such as `READ`, `WRITE` and `LINK` — _documented_. A document
  shared with nobody answers 403 rather than an empty set — _observed_.
- `GET /documents/{did}` carries the same set as `permissionSet` — the field is
  _documented_; that it is always sent is _unverified_.
- A document the caller can't see answers 403 or 404 — _observed_.

## Webhooks

- **Transient or not.** `isTransient` defaults to `true`, and a transient
  webhook is deleted after a while without events — _documented_. How long a
  while is _unverified_. A webhook that must last is registered with
  `isTransient: false`.
- **Onshape drops a webhook without saying so.** A registration whose
  `webhook.register` ping fails is cancelled, and one whose deliveries error or
  stall is deactivated. Asking for it then answers 404 — _observed_. So
  deliveries are answered with a 200 at once, and the work done after. That a
  delivery answered 410 deactivates it, as an error does, is _unverified_.
- **Deliveries are not signed** — _observed_. The url carries a token, and
  a forged delivery can at most cause a refetch.
- **Events the app relies on** — names _documented_, behavior _observed_:
    - `onshape.model.lifecycle.createversion` — a version was cut.
    - `onshape.model.lifecycle.changed` — the workspace was edited.
    - `onshape.model.lifecycle.metadata` — a name or other metadata changed.
    - `onshape.model.lifecycle.updateworkspaceunits` — the units changed.
    - `onshape.document.lifecycle.shared` — sent for sharing and unsharing
      alike.
    - `onshape.team.addmember`, `onshape.team.removemember` — at company scope
      only, and for every team the company owns.
    - `webhook.register`, `webhook.unregister`, `webhook.ping` — about the
      webhook itself.
- `options.collapseEvents` merges a burst of the same event into fewer
  deliveries — _documented_ as a field, its effect _observed_.
- **Each webhook delivers on its own.** Several registered on one workspace
  with the same url each deliver every event, within milliseconds of each
  other — _observed_ (2026-11-13, dozens on one workspace).

## Calling the API

[platform.md](./architecture/platform.md) covers the client, retries and
errors.

- Every call goes to `https://cad.onshape.com/api/v17` with an OAuth bearer
  token, or an API key pair signed with an HMAC for scripts — _documented_. An
  expired access token answers 401, and the refresh token gets a new one —
  _documented_.
- **An access token lasts an hour** (`expires_in` is 3600), and a refresh token
  as long as the user's grant — _documented_
  (<https://onshape-public.github.io/docs/auth/oauth>). Whether a refresh token
  still works once it has been used is _unverified_: the page says a refresh
  returns an updated one to use next, and says nothing of the old.
- **Rate limits** answer 429 — _documented_ — usually with `Retry-After`,
  which is sometimes absent — _observed_. Calls also count against the account's API
  allocation, which a full library reload spends a lot of — _documented_.
- **Limits are per endpoint, per time window.** Every answer carries
  `X-Rate-Limit-Remaining` for its endpoint, and a 429's `Retry-After` is the
  seconds until that endpoint's count resets — _documented_
  (<https://onshape-public.github.io/docs/api-adv/errors>).
- **The app's App Store listing is public**, and calls from a public App Store
  OAuth app don't count toward the annual API limits — the owner, from Onshape
  staff. The per-endpoint limits still apply.
- **Each answer says how many calls are left** in `x-rate-limit-remaining`,
  and in no other header: nothing names the limit or when it resets —
  _observed_ (2026-11-08, the owner's OAuth token through the testbench). What
  it read after one check of each:
    - assembly definition (`GET /assemblies/d/…/e/…`): about 3,000;
    - everything else checked — evaluating FeatureScript, Part Studio and
      assembly features, document elements, session info: about 9,000.

    So reading an assembly's definition is the scarce one, a third of the rest.
    Which calls share a count is _unverified_: Part Studio features, assembly
    features and session info counted down together (8990, 8989, 8988), while
    document elements stood apart (8998) — consistent with a count per endpoint
    group, not proven. The counts are per user, so one person's heavy use
    doesn't spend another's — the owner. The window they refill over is
    _unverified_; checking again an hour later would tell.

- **A user who runs out is locked out for about a day** — _observed_ in
  production Workers Logs, 2026-11-23 to 24. Every 429 in those two days sent
  a `Retry-After` between 76,620 and 86,367 s (21–24 h). They fell into five
  groups, and each group counted down to one reset instant, to the second:
  call time plus `Retry-After` gave the same moment for every 429 in it. In
  the clearest group the first 429 came at 07:45:46 UTC with 86,367 s, so the
  lockout began within a minute of it and ran 24 h. Other users' inserts went
  through during that lockout, so it is not app-wide; it is the user's own
  count, as above. Nearly every 429 came from Auto Assembly's check, which then
  read the assembly on every pick. Which endpoint ran out, and whether its
  remaining count was at 0, these logs can't say: each 429 now logs both.
- **A user runs out within seconds, not over a long session** — _observed_ in
  production Workers Logs, 2026-11-23 to 24. Clients locked out had sent only
  30–70 checks in the 36 h before. Two, traced request by request:
    - Four checks ran at once 21 s before the first 429, each 10–15 s, then
      seven more a few seconds apart. All eleven answered 502.
    - Auto Assembly's prepare got 86,383 s about 40 s after the panel opened.
      So that count's 24 h began during prepare's own scan of every Part
      Studio. A check 5 s later got 9,877 s from a second count, empty since
      the evening before.

    So seconds of calls emptied a count, though the owner's account reads
    ~3,000 and ~9,000. Whether these users' limits are lower (many FRC
    users are on Education or free plans), or a burst limit carries a day's
    lockout, is _unverified_. Every 429 found came before 2026-11-24 20:50
    UTC, when the caches went live.

- **Onshape publishes neither the per-endpoint limits nor how plans differ**
  — _documented_: "Onshape does not publish this information"
  (<https://onshape-public.github.io/docs/api-adv/errors>). Only the annual
  allocation is broken down by plan
  (<https://onshape-public.github.io/docs/auth/limits>).
- **Calls answered 4xx or 5xx don't count** toward the limits — _documented_
  (<https://onshape-public.github.io/docs/auth/limits>). A FeatureScript
  evaluation whose script fails can answer 200 with notices
  (`evaluateScan` handles it); that it then counts is _unverified_.

- **A workspace's current microversion**
  (`GET /documents/d/{did}/w/{wid}/currentmicroversion`) moves on every edit
  to any tab — _documented_. The app pins a workspace tab by the tab's own
  `microversionId` instead, from `GET /documents/d/{did}/w/{wid}/elements`
  with no `elementType` (optional in the OpenAPI spec), so an edit to an
  unrelated tab keeps its caches. Being a documents endpoint, the listing
  doesn't spend the assembly definition's count; what its own allows is
  _unverified_.
- **Dragging an instance in an assembly** is an edit, so it moves the
  assembly tab's microversion — the owner. The insert location's cache relies
  on it to find a dragged marker where it now is.

- **Inserts often take several seconds** — _observed_ in Workers Logs for the
  week to 2026-11-09, as the whole insert request's wall time, which includes
  reading the insert location and building a fasten mate:

    | Succeeded          | Median | Over 5 s | Over 10 s | Over 20 s | Over 30 s |
    | ------------------ | ------ | -------- | --------- | --------- | --------- |
    | Into an assembly   | 1.3 s  | 12.5%    | 4.6%      | 1.0%      | 0.3%      |
    | Into a Part Studio | 3.0 s  | 33%      | 15%       | 2.6%      | 0.7%      |

    About 1% of insert requests went the full 60 s without an answer, and none
    answered 5xx. Whether a 5xx means nothing was inserted is _unverified_.

- **An insert can land after the app stops waiting** — _observed_
  2026-11-16: four inserts of the same mecanum wheel into one assembly, a few
  seconds apart, were each called twice, neither call answered within 20 s,
  and the assembly got four wheels, not eight. So one call of each pair landed
  and the other didn't; which one, and why not both, is _unverified_. At least
  six of that part's inserts in the week before went unanswered twice too.
  Inserts into one assembly seem to wait on each other, so
  several in a row each take as long as those before it — _unverified_.

- **Evaluating FeatureScript** (`POST /partstudios/d/{did}/{wvm}/{wvmid}/e/{eid}/featurescript`)
  takes only a lambda as its `script` — _documented_: "Only lambda expressions
  can be evaluated with this endpoint"
  (<https://onshape-public.github.io/docs/api-adv/fs/>). The guide's examples
  take `context is Context` and a second parameter, and call std with no
  imports. A script calling std's common.fs works so — _observed_, Auto
  Assembly's scans. Whether a script sees more than common.fs, such as the
  Part Studio's own imports, is _unverified_.
- **Internal endpoints** — the ones Onshape's own web client calls, such as the
  custom toolbar's — are served at `/api/v14` — _observed_. Whether the same
  paths answer at the app's own version is _unverified_.
- **Onshape's error messages** are written for developers, not for the people
  using the app — _observed_.
- **Translations** (STEP export) run asynchronously and are polled. The file is
  kept as external data, and a translation can be read only by whoever started
  it — _observed_. [download.md](./architecture/download.md) covers the flow.
- **An instance's configuration can't be changed** through the API. Its spec
  offers inserting, deleting, transforming and suppressing instances, and
  nothing that replaces one or re-points a mate — _documented_ (by omission).
  [edit-parts.md](./architecture/edit-parts.md) inserts and deletes instead.
- **A fasten mate** between two instances, neither of them fixed, tends to
  move the first onto the second — _observed_.
- **A mate connector a custom feature made** is named in a fasten mate's
  `BTMPartStudioMateConnectorQuery` by its whole id, each part joined with
  `.`: one made at `id + "hi" + "bye"` is `<featureId>.hi.bye` — the owner.
  The fasteners' generated studios, whose connector is at
  `id + "mateConnector"`, are named `<featureId>.mateConnector` — _observed_.
  The evaluated `lastModifyingOperationId` of the connector giving that same
  id is the owner's expectation, _unverified_. So is `qMateConnectorsOfParts`
  answering connectors a feature attached to a part with `owner`. Auto
  Assembly's FeatureScript parts rely on all of these
  ([auto-assembly.md](./architecture/auto-assembly.md)).

## STEP files

- **A Part Studio's export** is AP242, written by ST-Developer. Lengths are in
  meters. A part's name is its `PRODUCT`'s, its solid is in an
  `ADVANCED_BREP_SHAPE_REPRESENTATION` tied to the product's own by a
  `SHAPE_REPRESENTATION_RELATIONSHIP`, and there's no material or part number —
  _observed_ in the vendors' files kept in `featurescripts/`.
- **An assembly's export** is AP242, written by HOOPS Exchange, in millimeters and
  degrees, all _observed_ in two whole robots' exports. Other programs' differ in each of these:
    - Every `PRODUCT` is named `0`. A part's name is on its
      `NEXT_ASSEMBLY_USAGE_OCCURRENCE`, with ` <1>` after it, and on its solids.
    - A part used once isn't a product: its solid is in the assembly's own
      representation.
    - A part of several bodies is several solids, named `NAME`, `NAME_1` and so on.
    - An `ITEM_DEFINED_TRANSFORMATION` gives the assembly's place first and the
      part's second, the reverse of other programs'.
    - A cone's angle is in degrees, as the file's units say.
    - Part numbers, materials and mates aren't in it.
- **Importing a STEP assembly** makes an assembly of it, with the subassemblies
  and names in the file — _unverified_. `assembly export` relies on it.

## Selection messages

What the panel's window messages say about what's picked, in `SELECTION` and
`REQUESTED_SELECTION` messages (`parseSelections` in `src/frontend/lib/selection.ts`).

- Each of `selections` names a `selectionType`. A face or edge is `ENTITY`,
  with its `entityType`, `selectionId` and `occurrencePath`. _Observed._
- A part, picked while the panel asks for solid bodies, is `BODY`, with a
  `selectionId` and `occurrencePath` but no `entityType`, and a
  `workspaceMicroversionId`. One message can name the same part twice.
  _Observed._
- A whole instance is `OCCURRENCE`. _Observed._
- A click in the window after a `requestSelectionHighlight` deselects
  everything the highlight selected, in one `SELECTION` message, and nothing
  resumes a selection request it cancelled. _Observed._
- A highlight of a whole instance, as an `OCCURRENCE` selection with its
  `occurrencePath` alone, lights that instance up. _Unverified._

What the web client does with the messages the panel sends, read from its
bundle on 2026-12-23. All _observed_:

- `requestSelection` reads `messageId`, `requiredSelectionCount`,
  `entityTypeSpecifier`, `bodyTypeSpecifier` and `geometryTypeSpecifier`, and
  ignores anything else. It takes no `selections`, so a request can't start
  with picks lit up, and there is no filter by `selectionType`.
- Each specifier is an array. A pick has to match any one value of every array
  given. Values the client doesn't know are skipped, and a request left with
  none is refused. As a geometry type, `CIRCLE` is a closed circle and `ARC` an
  open one.
- `requestSelectionHighlight` cancels a pending request before anything else. An
  empty `selections` clears what's selected, unless a selection list has focus,
  and gets no answer.
- The answer to `stopRequest` names the request it stopped as
  `stoppedRequestId`, not the `stoppedMessageId` Onshape documents.

## Custom toolbar

What Onshape's web client sends to change someone's custom toolbar, captured
from the browser — _observed_. None of it is documented, and none of it works
from the app's OAuth token: the testbench's Custom toolbar tab tried each, and
Onshape refused them all — _observed_. The app can't manage anyone's toolbar.

- `GET /toolbar/tools` lists every tool the signed-in user can see: Onshape's
  built-in ones (`ownerType` 2) and the user's own custom features
  (`ownerType` 0, `ownerId` the user's id).
- `POST /toolbar/tools/u/{userId}/create` adds tools under `parentId` (a node
  of the user's toolbar; where its id comes from is _unverified_), each as
  `{ insertableId, tool }`. A custom feature's `tool` names its Feature Studio
  as `commandDetails`, `d{documentId}::v{versionId}::e{elementId}::m{microversionId}`,
  with `command` its feature type and `signature` the two joined by `::`.
- `DELETE /toolbar/tools/u/{userId}/delete` takes `{ "remove": [toolId] }` as
  its body.

_Last reviewed: 2026-11-07_
