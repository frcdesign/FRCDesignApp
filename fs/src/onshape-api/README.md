# Onshape API

A small client for the Onshape REST API, used by the `fs` CLI and the std updater.

- `api.ts`: `makeKeyApi(env)` builds a `KeyApi` authenticated with the API keys in `.env` or the environment.
- `paths.ts`: `DocumentPath`, `InstancePath`, `ElementPath` and `PartPath`, plus conversions to and from Onshape urls,
  and `STD_PATH`, the path to the Onshape std library.
- `endpoints.ts`: one async function per REST endpoint (documents, feature studios, part studios, versions, std
  versions).
- `types.ts`: hand-written types for the parts of each response we read.

## The API reference

`reference/openapi.json` is Onshape's OpenAPI definition (the one behind the
[Glassworks API explorer](https://cad.onshape.com/glassworks/explorer)), trimmed to the operations we call and the
schemas they use. Nothing imports it; it's there to read, and to diff against when Onshape changes the API.
Regenerate it with:

```
npx tsx fs/src/onshape-api/reference/generate.ts
```

To call a new endpoint or read a new field:

1. Add the operation to `OPERATIONS` in `reference/generate.ts` and regenerate.
2. Read the operation's response schema in `reference/openapi.json` for the real shape.
3. Hand-write the subset you need in `types.ts`, and add a function to `endpoints.ts`.

Onshape limits API calls per year (see [API limits](https://onshape-public.github.io/docs/auth/limits/)), so prefer
endpoints that answer several questions at once (e.g. document contents lists every tab with its microversion and
folder).

## Anonymous requests

Onshape answers some requests without credentials about documents anyone with the link can open, and those don't
count against the API limits of the keys' owner. That's a **public** document or a **link-shared** one: link sharing
is enough. Onshape reports both with `"permission": "ANONYMOUS_ACCESS"` to an anonymous `GET /documents/{did}`, a
public one with `"public": true` and a link-shared one with `"public": false`. As of November 2026 the backend and
frontend documents are public, and FRCDesign's Enterprise test document (the `enterprise` backend, which `fs push --to` reaches) is link-shared, which
answered an anonymous tab listing just the same.

Endpoints which can pass `anonymous: true` to `api.get`: `KeyApi` sends the request unsigned, and if the document is
neither (401, 403, or 404), sends it again signed, and signs every later request about that document from the start.
With `fallback: false` too, it throws the refusal instead, to find out for free whether anyone can open a document
(`getDocument`, which `fs push --to` checks another backend with).

Tested in October 2026 (API v16), on public documents (and `GET /documents/{did}` and the elements listing in
November 2026, on a link-shared one too):

| Endpoint | Anonymous | Used by |
| --- | --- | --- |
| `GET /documents/{did}` | Yes | `getDocument` |
| `GET /documents/d/{did}/{wvm}/{wvmid}/elements` | Yes | `getDocumentElements` |
| `GET /metadata/d/{did}/{wvm}/{wvmid}/e/{eid}` | Yes, but without what's `editable` | `getElementMetadata` |
| `GET /blobelements/d/{did}/{wvm}/{wvmid}/e/{eid}` | Yes | `downloadFile` |
| `GET /documents/d/{did}/{wvm}/{wvmid}/contents` | No (401) | `getDocumentContents` |
| `GET /documents/d/{did}/versions` | No (401) | `getVersions` (and so the std's versions) |
| `GET /featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}` | No (401) | `getContents` |
| `GET /featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}/featurespecs` | No (401) | `getFeatureSpecs` |
| `GET /partstudios/d/{did}/{wvm}/{wvmid}/e/{eid}/features` | Yes | `getFeatures` |
| `GET /partstudios/d/{did}/{wvm}/{wvmid}/e/{eid}/boundingboxes` | No (401) | |
| `GET /parts/d/{did}/{wvm}/{wvmid}/e/{eid}` | No (401) | |

`makeKeyApi(env, { prefix, baseUrl, anonymous: false })` makes a `KeyApi` of other keys (an Onshape Enterprise's,
from `<prefix>_API_ACCESS_KEY` and `<prefix>_API_SECRET_KEY`) on their own domain, which signs every request (but
those with `fallback: false`): an Enterprise's documents usually aren't shared, so anonymous requests about them would
only be refused, and the Enterprise's API limits are its own.

Anything that changes a document always needs credentials. To check an endpoint, request it with `curl` and no
credentials (e.g. `curl -sS "https://cad.onshape.com/api/v16/documents/d/{did}/w/{wid}/elements"`); when one
works, pass `anonymous: true` in its function, and add it to this table.
