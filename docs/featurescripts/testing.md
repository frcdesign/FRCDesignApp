# Testing

```
npx vitest run --project fs fs/tests/featurescript   # the FeatureScripts' tests: after changing only FeatureScript
npm run test:fs                                      # every test: after changing the tooling (below)
cd fs/vscode-extension && npm test                   # TextMate grammar
cd fs/vscode-extension && npm run test:integration   # the extension inside a real VS Code
```

On a headless Linux machine, run the integration test under `xvfb-run -a`. `npm test` and `npm run check` run the `fs`
tests with the app's. CI skips them where nothing they read has changed (see `.github/workflows/checks.yml`).

## The FeatureScripts' tests, and the tooling's

`fs/tests/featurescript` tests the FeatureScripts in `featurescripts/`: the `*_test.fs` files, the Vitest tests which
evaluate their code (`fs-eval-*.test.ts`), and checks of what `fs gen` generates from their TypeScript definitions
(`generated.test.ts`). After changing only FeatureScript, or a lookup table's or profile's definition, run just these.
A `*.test.ts` file in `featurescripts/` runs with them too; `fs gen` doesn't read it as a definition.

The rest test the tooling: the fs CLI, the Onshape client, the evaluator, the language server and formatter
(`fs/tests/lsp/`), and the dialog preview and `fs audit` page. After changing any of it, run every test, since the
FeatureScripts' tests run on the evaluator.

So that changing a feature never breaks the tooling's tests, they don't depend on what's in the features: they write
the FeatureScript they need to a temporary repo (`tempRepo` in `fs/tests/cli-helpers.ts`, with `std = "..."` in its
`fs.toml` pointing at the checked-in std, rather than a copy), or use `featurescripts/uiTestBench/uiTestBench.local.fs`,
a feature with every kind of parameter which exists for comparing dialogs. The exceptions are corpora: std, which the
parser and formatter are run over, and the shaft and frame features, whose dialogs `live-dialog.test.ts` draws (found
by name, wherever they are) without checking what's in them.

Vitest runs test files in parallel, so tests mustn't share files they write: each writes to its own temporary folder.
Within a file, tests run shuffled, as every Vitest project here does. Parsed files are cached per `Files` (`fileModules`
in `fs/src/lsp/project.ts`), so a test which makes its own `Project` costs little more than one which shares one.

## Testing FeatureScript

The evaluator (`fs/src/eval/`) runs FeatureScript locally: a parser and an interpreter for the language, which runs
std's own FeatureScript (units, vectors, transforms, lookup tables, and so on) on top of the built-ins (`@size`,
`@sqrt`, ...) it implements in TypeScript. So code which computes values can be tested without Onshape: math, lookup
tables, editing logic and manipulator change functions which don't query the Part Studio, and sketches. By default
nothing which models geometry runs: operations (`opExtrude`), evaluations (`evDistance`), and queries' results aren't
available, and calling them is an error saying so. An evaluator with geometry (below) models what part sets use.

Sketches are recorded rather than solved: each `skArc`, `skLineSegment`, and so on is kept as it's given, and
`fs/src/eval/sketch.ts` reads a solved sketch back as geometry, so a test can check properties of a profile (that its
curves join into closed loops, meet tangent, and stay within a radius) rather than a picture of it. Constraints aren't
solved, so only sketches whose entities are fully given come out right.

Tests are FeatureScript files in `fs/tests/featurescript` (outside the code folder, so they're never pushed), named
`*_test.fs`: each exported function named `test...` is a test, which fails if it throws. They import what they test by
path (`import(path : "core/loop.fs", version : "");`, and only see what it exports) and `testing.fs` beside them for
checks (`expectEqual`, `expectTolerantEquals`, `expectThrows`, ...). Compare computed values with
`expectTolerantEquals`, which uses std's `tolerantEquals` and its tolerances, never a tolerance of your own. Compare with
a value rounded where it's published (a vendor's drawing) by rounding to its places (`roundToPrecision`), or with the
formula it was rounded from. Compare with a measurement read off a vendor's or FRCDesign's model with
`expectMatchesModel`, which takes `MODEL_ACCURACY`, a tenth of a thou. `featurescript.test.ts` runs them with the rest,
one Vitest test per function:

```
FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "chain/robotChain.fs", version : "");
import(path : "testing.fs", version : "");

export function testSprocketPitchDiameter()
{
    // Published to 4 places
    expectTolerantEquals(roundToPrecision(2 * getSprocketRadius(0.25 * inch, 16) / inch, 4), 1.2815);
}
```

Vitest tests can use the evaluator too (`Evaluator` from `fs/src/eval/index.ts`, or `sharedEvaluator()` from
`fs/src/eval/testing.ts` to share one), to evaluate expressions in a module's own scope (where what it doesn't export
is visible), or check recorded sketches: see `fs/tests/featurescript/fs-eval-features.test.ts` and
`fs/tests/featurescript/fs-eval-sketch.test.ts`. `fs/tests/eval-helpers.ts` compares values approximately. `fs eval`
evaluates an expression from the command line, in std's scope or a file's (`-m`).

Tests of geometry pass `{ geometry: true }` as the evaluator's third argument, after `await loadGeometryKernel()`
(`fs/src/eval/geometry-node.ts`), which loads brepkit. Then
operations, queries and evaluations model real geometry, as `fs render` builds parts with them (see
[rendering.md](rendering.md#how-it-works), which lists what's modeled). `buildFeature` (`fs/src/eval/build-part.ts`) builds a
feature in a new Part Studio and returns its model, whose parts' shapes a test can measure (`volume` and
`bounds` of `model.solids`). `runFeature` (`fs/src/cli/run-feature.ts`) runs one with its dialog's defaults, its
editing logic, and a scene's selections. `fs/tests/geometry.test.ts` tests the geometry on FeatureScript of its own, along with the STEP files and
thumbnails `fs render` writes. `fs/tests/step-reader.ts` reads STEP files back with
OpenCascade, and `fs/tests/regions.test.ts` tests the regions sketches bound.
`fs/tests/featurescript/part-sets-geometry.test.ts` builds the part sets' bearings and
checks them against vendors' STEP files, checks a catalog's `index.json` and files, and renders from a release's
render source alone what the repo renders.

The evaluator follows Onshape's semantics where std shows them (maps iterate in key order, enums by ordinal; assigning
undefined to a key removes it; overloads are chosen by their parameters' types), but it's not Onshape: number
formatting, error messages, and built-ins' edge cases may differ, so a passing test is good evidence, not proof.
