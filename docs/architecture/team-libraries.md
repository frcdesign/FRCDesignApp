# Team libraries

## Purpose

A FIRST team's own library, beside FRCDesignLib, ConfigLib and MKCad. A team
is a registered FIRST team ([teams.md](./teams.md)), and has at most one
library, named after it. Each document added to it is a group, and each Part
Studio and Assembly in the document can be inserted, as in the built-in
libraries.

Its members see it and insert from it, and nobody else does. Who is on the
team, and who administers it, is what [teams.md](./teams.md) syncs from
Onshape, so the library keeps no members, editors or invites of its own.
Public sharing between teams is not part of it.

## Code map

`src/backend/features/library/library-id.ts`

```ts
enum BuiltInLibraryId {
    FRC_DESIGN_LIB = "frc-design-lib",
    CONFIG_LIB = "config-lib",
    MKCAD = "mkcad"
}
/** A FIRST team's own library, named by the team's id. */
type TeamLibraryId = `team-${string}`;
type LibraryId = BuiltInLibraryId | TeamLibraryId;

function parseLibraryId(value: string | undefined): LibraryId | undefined;
function isTeamLibraryId(value: string): value is TeamLibraryId;
function toTeamLibraryId(teamId: string): TeamLibraryId;
function getTeamLibraryTeamId(libraryId: TeamLibraryId): string;
```

`src/backend/features/teams/access.ts`

```ts
/** On every `/api/*` request: a team library, or a part in one, needs a member. */
const teamLibraryGate: MiddlewareHandler<AppContextEnv>;
```

`src/backend/features/auth/request-auth.ts`

```ts
function lookUpTeamLibraryAccessLevel(
    c: AppContext,
    libraryId: TeamLibraryId,
    userId: string
): Promise<AccessLevel>;
```

`src/backend/features/teams/routes.ts`

```text
POST   /api/teams/:teamId/library   team admin: creates it
DELETE /api/teams/:teamId/library   team admin: deletes it once it has no groups
```

`MyTeam.hasLibrary` and `TeamSettings.membersEditLibrary` in
`src/backend/features/teams/contract.ts` carry the rest to the app.

The frontend:

- `src/frontend/features/teams/queries.ts`: `useTeamLibraries`, and the
  create and delete mutations.
- `src/frontend/features/teams/components/team-panel.tsx`: the Team panel's
  **Library** section.
- `src/frontend/features/teams/components/empty-team-library.tsx`: a team
  library with no documents.
- `src/frontend/components/app-navbar.tsx`: the page picker's **Your teams**
  section.

## Storage

- **D1** `libraries`: a team library's row is its id, `team-` and the team's
  id, with the columns every library has. Its `admin_team` stays empty.
- **D1** `teams.members_edit_library`: whether the team's members, not only
  its admins, may add and reload documents. Off by default.
- Groups, insertables, thumbnails, search indexes and favorites are stored as
  any library's, keyed by the team library's id.

## Flows

### Seeing your teams' libraries

1. The page picker reads the team context (`GET /api/teams/context`), which
   the app reads anyway ([teams.md](./teams.md)). Each of the caller's teams
   says whether it has a library (`hasLibrary`).
2. `useTeamLibraries` lists those, in the order of the caller's teams. The
   picker lists them under **Your teams**, named by `teamLabel`, in the team
   library color. With none, the section is absent.

### Creating one

1. A team admin opens the Team panel. Its **Library** section offers **Create
   library** while the team has none.
2. `POST /api/teams/:teamId/library` inserts the `libraries` row, if absent,
   and bumps its version.
3. The panel closes and shows the new library. Empty, it shows **Add this
   document** when the panel was launched in a document, and **Add another
   document** for a url. A member who can't edit is told admins add documents.

### Adding a document

The same as any library's ([loading.md](./loading.md)): `POST
/api/group/library/:libraryId` makes a shell group and starts a load. The
add-group modal offers **Add this document** whenever the panel was launched
in a document, in every library.

A load nobody is signed in behind borrows a team admin's session, then a
member's, never the owner's (`getBackgroundOnshapeApi`). Only sessions of
those who can edit the library are kept by user id.

### Access

`teamLibraryGate` runs on every `/api/*` request, after `bindAuth`:

1. It reads a library id from a `/library/:libraryId` segment of the path. For
   a team library, the row must exist (else 404) and the caller must be a
   member (else 403).
2. It reads an insertable id from an `/insertable/:insertableId` segment and
   looks up the insertable's library. For a team library, the same check.
3. A member is anyone in `team_members` for the team, and the owner.

`getAccessLevel` on a team library, after the owner check:

| Level      | Who                                                    |
| ---------- | ------------------------------------------------------ |
| **Admin**  | The team's admins                                      |
| **Editor** | The team's members, while **Edit library** is Everyone |
| **User**   | The team's members otherwise                           |

**Edit library** is in the Team panel's **Library** section, beside **Open
library** and **Delete library**.

### Deleting one

**Delete library** is enabled once the library has no groups. It confirms, then
`DELETE /api/teams/:teamId/library` refuses with 409 while a group remains and
deletes the row.

## User-facing strings

[team-libraries.md](../strings/team-libraries.md).

## Invariants

- Every route that names a team library or a part in one passes
  `teamLibraryGate`. A route never checks membership itself.
- A team library's access level comes from `team_members` and the team's
  settings, never from its `admin_team`. No request calls Onshape to decide it.
- A team library's responses are cached privately (`libraryCacheMiddleware`).
  Only the built-in libraries' are public.
- Only `POST /api/teams/:teamId/library` creates a team library's row.
  `ensureLibrary` and `bumpLibraryVersion` never run for one before it exists,
  as the gate answers 404 first.
- A team library has no admin team to set or refresh: those routes refuse it.
- Loads for a team library never borrow the owner's session.
- **Report an issue** is not offered in a team library, and a report started
  there is about the app (`libraryTopic`).

## Failure and recovery

| Failure                                     | Result                                                 | Recovery                                    |
| ------------------------------------------- | ------------------------------------------------------ | ------------------------------------------- |
| Someone joins or leaves the team in Onshape | Seen at the team's next sync                           | **Sync members** ([teams.md](./teams.md))   |
| No admin or editor has a working session    | A webhook's load finds no session and fails            | An editor opens the app, or reloads by hand |
| A document isn't shared with the team       | Members can browse its parts, but inserting fails      | Share the document with the team in Onshape |
| A guessed thumbnail url of a team's element | Served: thumbnails are keyed by Onshape ids, not gated | None needed; the ids are unguessable        |

## Decisions

- **One library per FIRST team.** The library belongs to the team the app
  already knows, so its members and admins are the team's, synced from
  Onshape once for every team feature.
- **The team's id in the library's.** The id says whose library it is without
  a read, and one library per team needs no naming.
- **A switch, not a list of editors.** The app keeps no member names, so
  admins can't pick editors from a list. **Edit library** lets every member
  edit, as **Edit favorites** does for team favorites.
- **Created by an admin, not with the team.** A team that never adds a document
  shows no empty library in everyone's page picker.
- **One gate for every route.** Matching the path catches a route added later
  that names a library or a part. A check in each route would be forgotten.
- **All team libraries are one line on the dashboard.** The dashboard is
  public; no team's numbers show on their own.

_Last reviewed: 2026-12-01_
