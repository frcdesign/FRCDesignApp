# Environments

**Last reviewed:** 2026-11-30

## Purpose

Where the app runs besides production, and how a pull request is tried in
Onshape without giving its code anything worth stealing.

- **Production** (`app.frcdesign.org`) deploys from `main`.
- **Staging** (`staging.frcdesign.org`) deploys from `staging`, holds every
  non-production Onshape token, and is what the panel opens by default.
- **Previews** are Worker Previews of one base Worker in a separate Cloudflare
  account: one per pull request from this repository, and one for the seed.
- **Development** is `npm run dev`.

It is not a way to try a fork's pull request: forks get no Preview.

## Code map

`src/backend/features/environments/environment.ts`

```ts
function toEnvironmentKind(value: string | undefined): EnvironmentKind;

enum EnvironmentKind {
    PRODUCTION = "production",
    /** staging.frcdesign.org: the picker, and the backend holding every non-production token. */
    STAGING = "staging",
    /** One Worker Preview in the previews account: a pull request's, or the seed's. */
    PREVIEW = "preview",
    /** `npm run dev`. */
    DEVELOPMENT = "development"
}
```

`src/backend/features/environments/names.ts`

```ts
function prPreviewName(prNumber: number): PreviewName;
function previewOrigin(name: PreviewName): string;
function previewOfOrigin(origin: string): PreviewName | undefined;
function prNumberOf(name: PreviewName): number | undefined;

/** `pr-<number>` for a pull request's Preview, or the seed's. */
type PreviewName = `pr-${number}` | typeof SEED_PREVIEW;
```

`src/backend/features/environments/routes.ts`

```text
GET /api/environment
```

`src/backend/features/environments/contract.ts`

```ts
/** GET /api/environment: which deployment this is, for the banner. */
interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A Preview's pull request; undefined for the seed's Preview. */
    pr?: {
        number: number;
        url: string;
    };
}
```

`src/frontend/features/environments/components/environment-banner.tsx`

```ts
function EnvironmentBanner(): ReactNode;
```

The seed's tooling:

- `seed.toml` lists the test documents the seed loads, by fs.toml's names.
- `scripts/environments/seed-manifest.ts` resolves it to document ids.
- `src/backend/features/environments/synthetic-analytics.ts` makes up 90 days
  of usage for the seed's dashboard.
- `scripts/environments/match-staging-groups.ts` gives staging production's
  groups, unloaded, as SQL.
- `scripts/environments/restore-seed-local.sh` restores the seed into local D1.

## Storage

Each deployment's vars say which it is: `ENVIRONMENT` (`staging`,
`production` or `preview`) and, in a Preview, `PREVIEW_NAME`.

## User-facing strings

[environments.md](../strings/environments.md).

## Invariants

- Production shows no banner; staging and every Preview do.
- A Preview's name is `pr-<number>` or `seed`, and its origin is
  `previewOrigin(name)`. Nothing else is taken as a Preview's origin.

## Decisions

- **Previews are named by pull request number,** not branch. A number needs
  no escaping into a hostname, and survives a branch rename.
