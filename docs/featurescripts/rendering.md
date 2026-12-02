# Rendering parts offline

`fs render` builds FeatureScript-backed parts without Onshape and draws them. These are the part sets' configurations:
fasteners, bearings, and whatever else `fs.toml`'s `[parts]` declares (see [parts.md](parts.md)). It runs their
FeatureScript in the evaluator, with the operations modeling real geometry on OpenCascade. So a part can be shown, and
a change to one checked, without opening Onshape or spending API calls.

```
npm run fs -- render bearings                                   # each bearing studio's default
npm run fs -- render fasteners/screw --set size=QUARTER_20 --step   # a 1/4-20 screw, with a STEP file
npm run fs -- render fasteners/nut --set size=NO_10_32 --each type  # every #10-32 nut, on one 3D page
npm run fs -- render fasteners --check-all                      # build every configuration, report the ones that fail
npm run fs -- render bearings --all -o <dir>                    # every configuration, as a catalog for FRCDesignApp
```

OpenCascade is opencascade.js, a WebAssembly build, a devDependency. `loadGeometryKernel()`
(`fs/src/eval/geometry-node.ts`) loads it in a few seconds, once per process.

## What it writes

To `.fs-render/<targets>/` (or `-o`), for each configuration (`<set>-<studio>-<choices>`):

- `.png`: the part drawn from `--view` (`iso` by default), `--size` pixels square, shaded, with its edges, its
  cosmetic threads and its mate connectors (below). `--no-threads` and `--no-mates` leave them out. It's drawn in
  software (`fs/src/cli/raster.ts`), so it needs no browser or GPU and draws the same anywhere.
- `.json`: what it is: name, vendor, part number, material, density, appearance, volume, mass, center of mass, size,
  threads and mate connectors. Threads come from the hole attributes threading it, as std's External thread and Hole
  set them.
- `.step`, with `--step`: its solids as STEP, written with OpenCascade's XDE (`fs/src/cli/part-step.ts`), in
  millimeters. Each solid is named as the part is and colored as its appearance; a face with its own, like a nylock's
  insert, keeps it. Mate connectors and cosmetic threads aren't STEP geometry, so they're only in the `.json`.

And `index.html`, a page showing them all in 3D (below), unless `--no-page`.

Choose configurations by their inputs' ids and option ids, as the part set's definition names them (`size=NO_10_32`,
`head=BUTTON`). `--set` picks options; the rest take their defaults, or the first option offered with the choices.
Choices are checked against what the configuration offers, so a mistyped or unoffered option says what is offered.
`--each INPUT` renders every option of an input offered with the other choices, to compare them. Rendering several
studios, each takes the `--set` and `--each` inputs it has, and an input none of them has is an error. At most
`--limit` (60) configurations render at once. `--check-all` builds them all and draws nothing.

## The 3D page

`index.html` (`fs/src/cli/part-page.ts`) shows the configurations rendered in 3D, drawn with three.js from jsDelivr:

- the part, turned, zoomed and panned by mouse or touch, from four views, with its edges;
- its cosmetic threads, as helices (below);
- its mate connectors, drawn as Onshape draws them, with the selected one's triad;
- a list of the configurations, to step through;
- its spec sheet: name, vendor, part number, material, appearance, mass, size, volume and threads.

**Edges**, **Threads** and **Mate connectors** toggle each, and the page remembers them. Its data is inline, so it opens from disk. With `--artifact`, it's a claude.ai Artifact's page instead: no document
around it, its data in `parts.json` beside it, to publish.

`fs audit` of a part set's Feature Studio shows the same page in a **Parts** section, with each studio's default
configuration (`featurePartsPage` in `fs/src/cli/render.ts`). Choosing an option in a configuration panel shows that
configuration's part, where the page has it, or the `fs render` command that builds it. VS Code's preview builds the
configuration its panel chooses, through the language server's `featurescript/buildPart` request (`PartBuilder`),
from the files on disk.

## A catalog for FRCDesignApp

`fs render --all` renders every configuration of the part sets named (every part set, when none is), past `--limit`.
Each configuration's files go in `<set>/<studio>/<choices>`:

- `.300x300.png` and `.70x40.png`: its thumbnails at the two sizes FRCDesignApp stores Onshape's (`ThumbnailSize`),
  the part fitted and centered in each;
- `.step` and `.json`, as above.

Its `index.json` lists them:

```json
{
    "inputs": { "bearings/bearing": ["vendor", "type", "bore", "size", "dimensions", "seal"] },
    "configurations": [
        {
            "partSet": "bearings",
            "studio": "bearing",
            "configuration": { "vendor": "WCP", "type": "FLANGED", "bore": "ROUND", "size": "MM_35" },
            "name": "35 mm Round Flanged Bearing (…)",
            "partNumber": "WCP-1471",
            "files": {
                "300x300": "bearings/bearing/WCP-FLANGED-ROUND-MM_35.300x300.png",
                "70x40": "bearings/bearing/WCP-FLANGED-ROUND-MM_35.70x40.png",
                "step": "bearings/bearing/WCP-FLANGED-ROUND-MM_35.step",
                "json": "bearings/bearing/WCP-FLANGED-ROUND-MM_35.json"
            }
        }
    ]
}
```

`studio` is the studio's key in the part set's manifest. `configuration` holds the inputs shown with its choices, by
input and option id, as FRCDesignApp inserts it with. A load keys each file by that selection (`partFileKey`), so the
app finds a configuration's thumbnail and STEP file without asking Onshape. A configuration that fails to build is
reported and fails the command, so a catalog is never missing one quietly.

## How it works

`new Evaluator(files, root, { geometry: true })` adds `geometryBuiltins` (`fs/src/eval/geometry.ts`) to the
evaluator's own: the built-ins std calls to model geometry (`@opExtrude`, `@evaluateQuery`, `@startFeature`, ...).
Std's own FeatureScript runs on top of them unchanged. Without `geometry`, they're errors. `buildFeature`
(`fs/src/eval/build-part.ts`) runs a feature in a context with Onshape's default geometry, and reports its error if it
fails.

- **The model** (`GeometryModel`): the context's bodies (solid, sheet, wire, point, mate connector), each an
  OpenCascade shape. Every face, edge and vertex in them is named by a transient id, as `qTransient` names them, and
  knows the operation that created it, which `qCreatedBy` finds them by. Bodies are replaced, never changed, so a
  feature's rollback (`@abortFeature`) restores them as they were at its `@startFeature`.
- **Sketches**: a solved sketch's entities become edges on its plane (a wire body): lines, arcs, circles and fit
  splines. The regions they bound become faces (a sheet body), found by splitting a face larger than the sketch by its
  edges, so a circle inside another makes a ring and a disk. `qSketchRegion`'s `filterInnerLoops` leaves out the
  regions inside another's hole. Construction edges are a wire body of their own, which `qConstructionFilter` finds.
  Sketches aren't solved: entities are built as given (see `fs/src/eval/sketch.ts`), which every part set's are.
- **Text**: `skText` draws each character's outline from Open Sans (`fs/src/eval/text.ts`; the fonts are in
  `fs/fonts/`, embedded into `fonts.ts` by `npx tsx fs/src/cli/gen-fonts.ts`), its quadratic curves as short lines,
  inside a construction box as wide as the text. Any font is drawn as Open Sans, bold where its name says so, without
  kerning.
- **Operations**: extrude (blind, through all), revolve, loft (ruled, solid, between faces' outlines without holes), pattern (of solids, by transforms), boolean (union, subtraction, intersection), mate connectors,
  deleting bodies, and construction planes and points. A boolean's result keeps the identity of what it changed (a
  union's first tool, a subtraction's targets); an intersection's is new. Faces it splits or trims keep their creator,
  from OpenCascade's history.
- **Queries**: transient, nothing, everything, union, intersection, subtraction, created by, sketch region, cap
  entity, body type, entity filter, owned by body, owner body, sketch and construction filters, nth element, geometry
  type, and contains point.
- **Evaluations, properties and attributes**: `evSurfaceDefinition` (planes, cylinders, cones, spheres and tori, made
  with std's own constructors), `evLength`, `evBox3d`, `evVolume`, `setProperty` and `getProperty` (on bodies and faces), and attributes.

What it doesn't model is an error naming the built-in or query (`@opFillet isn't available in the evaluator`,
`Queries of type ADJACENT aren't supported`), so a part set using something new fails loudly. Add it in
`geometry.ts`, with a test in `fs/tests/geometry.test.ts`. Threads are cosmetic, as in Onshape.

### Cosmetic threads

A thread is drawn from std's cosmetic thread attribute, which std's Hole and External thread set on the faces they
thread, as the part sets do (`addCosmeticThreadAttribute` in `fs/std/cosmeticThreadUtils.fs`). `meshPart`
(`fs/src/cli/part-mesh.ts`) turns each threaded face into a helix (`threadHelix`), in `PartMesh.threads`:

- **Its axis and turns** are the attribute's coordinate system's Z axis and pitch: right-handed, a turn per pitch.
- **Its length** is the tapped depth from the origin. A depth of 0 is std's tapped through, so the whole face. The
  axis's sign doesn't say which way the thread runs, so it runs along the face.
- **Its radius** is the face's, from its mesh, lifted 2% off it on the side it faces: out of a hole's bore, off a
  screw's shank. So the face's facets don't hide it.
- **Its angles** are the face's: a face that's part of a cylinder gets that part of the helix.

The page draws them as lines; the PNG strokes them under the edges, thinner and lighter. Onshape's own look for them
is unverified ([ONSHAPE.md](../ONSHAPE.md#cosmetic-threads)), so this is a stand-in that reads as a thread.

### Mate connectors in the PNG

Drawn as the page draws them, over the part: a white disc in the connector's XY plane, its rim, and a dot at its
origin, 13 pixels across at 640. FRCDesignApp's thumbnails (`renderPart`) leave them out, as Onshape's do.

opencascade.js's typings give each enum member as `{}`, so `geometry.ts` passes them cast. Its build has no
`TColgp_HArray1OfPnt`, so a fit spline is approximated through its points (within 1e-9 m) rather than interpolated.

## Checking it

`fs/tests/geometry.test.ts` tests the operations, queries, rollback and errors on FeatureScript of its own: regions with
and without inner loops, a revolved cut, arcs, an intersection, and measured volumes.

## Rendering for FRCDesignApp

FRCDesignApp never asks Onshape for a generated part's thumbnails or STEP files: it renders them with this renderer.
`fs/src/cli/render-part.ts` is the part of it that runs anywhere, on the same code as the command. The browser's Web
Worker and the renderer Container run it, as `fs render` does (see
[generated-parts.md](../architecture/generated-parts.md#rendering-and-the-parts-cache)).

- **The render source.** `fs release` writes `<set>.render.json` beside a part set's manifests (`renderSource` in
  `fs/src/cli/render-source.ts`). It holds every file building each studio's default reads, std's included, and each
  studio's inputs. `sourceEvaluator` evaluates from those files alone, so a render anywhere builds what the release
  built.
- **`renderPart`** builds one configuration from a source and returns its files by kind: `300x300` and `70x40` PNGs
  from the `iso` view, its STEP file, and its metadata as JSON.
- **The same bytes everywhere.** PNGs are deflated with fflate, and the STEP header's time is fixed, so a render's
  files depend on its inputs alone.
- **`RENDERER_VERSION`** keys every cached file. Bump it whenever a render's output may change: the evaluator, the
  mesher, the rasterizer, the STEP writer, std, or opencascade.js. FRCDesignApp's copy in
  `src/backend/features/generated-parts/render-contract.ts` must match it; `scripts/featurescripts-bundle.test.ts`
  checks they do.
