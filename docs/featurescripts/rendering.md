# Rendering parts offline

`fs render` builds FeatureScript-backed parts without Onshape and draws them. These are the part sets' configurations:
fasteners, bearings, and whatever else `fs.toml`'s `[parts]` declares (see [parts.md](parts.md)). It runs their
FeatureScript in the evaluator, with the operations modeling real geometry on brepkit. So a part can be shown, and
a change to one checked, without opening Onshape or spending API calls.

```
npm run fs -- render bearings                                   # each bearing studio's default
npm run fs -- render fasteners/screw --set size=QUARTER_20 --step   # a 1/4-20 screw, with a STEP file
npm run fs -- render fasteners/nut --set size=NO_10_32 --each type  # every #10-32 nut, on one 3D page
npm run fs -- render fasteners --check-all                      # build every configuration, report the ones that fail
npm run fs -- render bearings --all -o <dir>                    # every configuration, as a catalog for FRCDesignApp
```

[brepkit](https://github.com/andymai/brepkit) (`brepkit-wasm`) is a solid modeler built for WebAssembly, licensed
AGPL-3.0. `loadGeometryKernel()` (`fs/src/eval/geometry-node.ts`) loads it, once per process. Its version is pinned:
check a new one by rendering some of each part set's configurations with both.

## What it writes

To `.fs-render/<targets>/` (or `-o`), for each configuration (`<set>-<studio>-<choices>`):

- `.png`: the part drawn from `--view` (`iso` by default), `--size` pixels square, shaded, with its edges, on a
  transparent background, and its mate connectors as Onshape draws them (`fs/src/cli/mate-glyph.ts`, measured from
  Onshape's own geometry; a catalog's thumbnails leave them out). It's fitted to its outline, not its bounding box, with a small margin. It's drawn
  in software (`fs/src/cli/raster.ts`), so it needs no browser or GPU and draws the same anywhere.
- `.json`: what it is: name, vendor, part number, material, density, appearance, volume, mass, center of mass, size,
  threads and mate connectors. Threads come from the hole attributes threading it, as std's External thread and Hole
  set them. Volume is exact, and the center of mass is measured on a mesh, to within about 0.01 mm.
- `.step`, with `--step`: its solids as STEP, in millimeters. brepkit writes the geometry, and
  `fs/src/cli/part-step.ts` adds the names and colors. Each solid is named as the part is and colored as its appearance; a face with its own, like a nylock's
  insert, keeps it. Mate connectors and cosmetic threads aren't STEP geometry, so they're only in the `.json`.

And `index.html`, a page showing them all in 3D (below), unless `--no-page`.

Choose configurations by their inputs' ids and option ids, as the part set's definition names them (`size=NO_10_32`,
`head=BUTTON`). `--set` picks options; the rest take their defaults, or the first option offered with the choices.
Choices are checked against what the configuration offers, so a mistyped or unoffered option says what is offered.
`--each INPUT` renders every option of an input offered with the other choices, to compare them. Rendering several
studios, each takes the `--set` and `--each` inputs it has, and an input none of them has is an error. At most
`--limit` (60) configurations render at once. `--check-all` builds them all and draws nothing.

A configuration its feature refuses prints `FAILED` with the feature's message, and the command fails. It still draws
what the feature shows of what's wrong, in the `.png` and on the page: its error entities in red, and its debug entities
in their colors. A feature's warning or info is printed, and shown with its part the same way.

## Running a feature

`fs run` runs one of the repo's features and draws what it makes, with the same files and page:

```
npm run fs -- run featurescripts/released/frame/robotFrame.fs --scene fs/tests/featurescript/scenes/edge.fs
npm run fs -- run featurescripts/released/belt/robotBelt.fs --scene fs/tests/featurescript/scenes/pulleys.fs
```

It goes as someone adding the feature would (`runFeature` in `fs/src/cli/run-feature.ts`). The dialog takes its defaults
and editing logic runs. Then each selection and `--set` choice is made in turn, with editing logic after each. Editing
logic that throws leaves the definition alone and is reported. The PNG shows what the feature draws while its dialog is
open, like Show preview's parts, in place: the part hides what's inside it, where an error's highlights show through.
Parts the feature gives no appearance are each drawn in a color of their own.

A scene is a `.fs` file for what the feature is added to. It exports `scene(context, id)`, which builds sketches or
parts and returns a map of selections, and any other values, by parameter. Without one, every selection is empty.

The picture and the page show the feature's manipulators, as Onshape does while it's open. On the page they can be
dragged and clicked. To see what that makes, add `--live`:

```
npm run fs -- run featurescripts/released/frame/robotFrame.fs --scene fs/tests/featurescript/scenes/edge.fs --live
```

It serves the page on this computer (`fs/src/cli/run-live.ts`) and prints its address. Each change goes through the
feature's manipulator change function, then its editing logic, then the feature (`FeatureRunner.change`), and the page
shows the part it makes and the parameters it changed. A change that makes the feature fail shows its error, and isn't
kept. It runs the FeatureScript as it was when it started: run it again after editing. Without `--live`, a manipulator
goes back where it was when it's let go.

### Manipulators

`fs/src/cli/manipulators.ts` holds how Onshape draws and drags them, for the picture and the page alike
(`gen-assets.ts` compiles it into the page). Its sizes, colors, fades and snapping were read from Onshape's web client in
December 2026 (its design tokens were v1.0.54). Flip and linear arrows and points were then checked against Robot frame
open in Onshape, in the dark theme. Angular handles, toggled points, the other styles and the light theme weren't.

- **Drawing.** Sizes are in pixels, the same at any zoom, and drawn over the part. A linear manipulator turns about its
  direction to face the viewer, points backwards at a negative offset, and fades out seen end on. An angular one is
  drawn at its own radius, but never within 75 pixels of its axis unless `disableMinimumOffset` is set. Points shrink as
  the nearest two get closer on the screen, and are drawn over arrows.
- **Dragging.** The one dragged follows the mouse, and once the feature has been rebuilt, a faint copy shows where that has
  it. One change runs at a time, then the latest since. Lengths snap to a step of the document's units that suits the zoom (inches,
  here), and angles to 5, 1 or 0.1 degrees, finer the farther out the mouse is. Shift turns snapping off.
- **Clicking.** A flip manipulator flips, a linear or angular one turns to its opposite if its limits allow, and a point
  is chosen or toggled.
- **Whose.** Only those added with the feature's own id show, not those of a feature it calls with an id of its own.

Triads (`triadManipulator` and `fullTriadManipulator`) aren't drawn: `fs run` names those a feature adds. No feature here
uses them.

## The 3D page

`index.html` (`fs/src/cli/part-page.ts`) shows the configurations rendered in 3D, drawn with three.js from jsDelivr:

- the part, turned, zoomed and panned by mouse or touch, with its edges, in Onshape's graphics area: lit from the
  viewer, on a gradient, with a view cube whose faces turn to that view, and Home for the isometric one;
- its mate connectors, drawn as Onshape draws them, axes and all: orange under the pointer, and the selected one blue;
- in `fs run`'s page, the feature's manipulators (see [Manipulators](#manipulators));
- a list of the configurations, to step through;
- its spec sheet: name, vendor, part number, material, appearance, mass, size, volume and threads.

The controls around the view are styled as Mantine's default theme styles FRCDesignApp's, in light and dark.

Its data is inline, so it opens from disk. With `--artifact`, it's a claude.ai Artifact's page instead: no document
around it, its data in `parts.json` beside it, to publish.

VS Code's preview of a part set's Feature Studio shows this page in its **Parts** section, with the configuration its
panel chooses, built through the language server's `featurescript/buildPart` request (`PartBuilder`) from the files on
disk. `fs audit`'s page has pictures instead (see [fs-cli.md](fs-cli.md)'s `fs audit`), drawn as the `.png` is.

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

- **The model** (`GeometryModel`): the context's bodies (solid, sheet, wire, point, mate connector), each with
  its shape in the model's `Solids` (`fs/src/eval/solids.ts`), which wraps brepkit. Every face, edge and vertex in them is named by a transient id, as `qTransient` names them, and
  knows the operation that created it, which `qCreatedBy` finds them by. Bodies are replaced, never changed, so a
  feature's rollback (`@abortFeature`) restores them as they were at its `@startFeature`.
- **Sketches**: a solved sketch's entities become edges on its plane (a wire body): lines, arcs, circles and fit
  splines. The regions they bound become faces (a sheet body), which `fs/src/eval/regions.ts` finds by cutting the
  curves where they meet and tracing what they enclose. So a circle inside another makes a ring and a disk. A spline
  that crosses another curve is an error. `qSketchRegion`'s `filterInnerLoops` leaves out the
  regions inside another's hole. Sketches aren't solved: entities are built as given (see `fs/src/eval/sketch.ts`),
  which every part set's are.
- **Operations**: extrude (blind, through all), revolve, loft (a solid, smoothly through one planar face each), boolean, transform, pattern, fillet, chamfer (equal offsets),
  draft (from a plane), split by a plane, offset wire, offset face, mate connectors, deleting bodies, polylines, and construction planes and points. A
  boolean's result keeps the identity of what it changed (a union's first tool, a subtraction's targets). An
  intersection's is new. Faces it splits or trims keep their creator, found by the surface they're on, and tracking
  queries follow them. Each piece of a split face keeps its appearance. brepkit may fail to cut a cone with a plane,
  depending on which way they face, so a boolean with a cone that fails is tried again with both solids turned.
- **Offset face** (`offset-faces.ts`) moves the faces' surfaces, and every edge and corner to where they then meet. It
  can't remove or add a face, as Onshape can: a face shrinking to nothing, or a rounded edge offset without the sides
  it goes into, is an error. A freeform face has to be a spline extruded straight, and is written as a spline within
  1e-7 mm of its offset.
- **Queries**: std's, but for a few that name what isn't modeled. `queries.ts` lists them by query type.
- **Evaluations**: planes, lines, axes, surfaces, curves and tangents, distances and boxes, lengths, areas and volumes,
  convexity, collisions, and raycasts at faces. `evaluations.ts` lists them.
- **Properties and attributes**: `setProperty` and `getProperty` (on bodies and faces), and attributes.
- **What a feature reports**: its error, warning or info, the parameters it highlights, and its error and debug
  entities, which are kept when it fails, as the rest of what it made is rolled back (`featureStatus` in
  `fs/src/eval/build-part.ts`, `highlightsOf` in `fs/src/cli/part-mesh.ts`). Highlighted points and mate connectors
  aren't drawn.
- **Manipulators**: those each feature adds, by its id, which `fs run` draws.
- **A pattern's instance data**, which only Onshape shows, does nothing.

What it doesn't model is an error naming the built-in or query (`@opShell isn't available in the evaluator`), so a
FeatureScript using something new fails loudly. The largest gaps:

- `opDeleteFace`, `opMoveFace`, `opShell` and `opThicken`, which change a solid's existing faces. Robot lighten needs
  the first and third.
- `opSweep` and `opHelix`, and a loft's guides, connections and surfaces.
- Extruding up to a face, body or vertex.
- Sheet metal, sketch constraints, and parts derived from other documents (Robot motor's Block Motor).

Add one in the module for its kind (`operations.ts`, `queries.ts` or `evaluations.ts`), with a test in
`fs/tests/geometry.test.ts`.

Threads are cosmetic, as in Onshape: a face with std's cosmetic thread attribute stays smooth, and is shaded as its
helix, from the attribute's origin, pitch and depth. `fs/src/cli/cosmetic-thread.ts` holds that shading twice, for the
rasterizer and as GLSL for both 3D viewers (`part-page.js` and FRCDesignApp's `part-viewer.tsx`): change both together.

Decals are drawn from the `decals` attribute std's `associateDecalAttribute` sets, by `part-mesh.ts`, as the triangles of
the face their image reaches, with where each corner is on the image: the rasterizer and both 3D viewers draw them just
over the face. Only PNGs are, which `BLOB_DATA` carries as a `dataUrl` here alone. A render source holds them as data
URLs, since its files are text. Aster's robots draw them too (`skill/src/assembly/`). STEP files leave decals out.

Six things about brepkit shape how it's used:

- **It can't intersect surfaces that only just touch**, like a cone tangent to a flat. It answers with a triangle mesh,
  which `Solids` makes an error. Move one surface slightly past the other in the FeatureScript, as nuts' chamfers are
  (`chamferStart` in `featurescripts/fasteners/fasteners.fs`).
- **Its revolve splits a profile with an arc in it into quarters.** `fs/src/eval/revolved.ts` writes such a profile's
  full revolve as STEP, its faces whole, which brepkit reads.
- **It can't chamfer around a polygonal hole's corners.** `Solids.chamfer` cuts those with a tapered tool instead.
- **It can't chamfer a spline bore's entrance**, whose lines and arcs meet at corners both ways.
- **It's slow to union a face of many edges, and fails at some counts.** `Solids` joins one sitting flat on another's
  face itself (`joined-through.ts`), as a pulley's teeth sit on its flanges.
- **It misjudges the distance to some arcs**, so `Solids` measures a circular edge's itself.

## Checking it

`fs/tests/geometry.test.ts` tests the operations, queries, evaluations, rollback and errors on FeatureScript of its
own, against sizes worked out by hand. `fs/tests/featurescript/run-features.test.ts` runs Robot frame, Robot belt and
Robot spline profile, and drags the manipulators of a feature with one of each (`scenes/manipulators.fs`).
Neither compares a feature with what Onshape makes of it.

## Rendering for FRCDesignApp

FRCDesignApp never asks Onshape for a generated part's thumbnails or STEP files: it renders them with this renderer.
`fs/src/cli/render-part.ts` is the part of it that runs anywhere, on the same code as the command. The browser's Web
Worker and the renderer Container run it, as `fs render` does (see
[generated-parts.md](../architecture/generated-parts.md)).

- **The render source.** A part set's release record holds it (`renderSource` in
  `fs/src/cli/render-source.ts`). It holds every file building each studio's default reads, std's included, and each
  studio's inputs. `sourceEvaluator` evaluates from those files alone, so a render anywhere builds what the release
  built.
- **`renderPart`** builds one configuration from a source and returns its files by kind: `300x300` and `70x40` PNGs
  from the `iso` view, its STEP file, and its metadata as JSON.
- **The same files everywhere.** PNGs are deflated with fflate, and the STEP header's time is fixed. A coordinate's last
  digit can differ between a browser and Node, whose trigonometry differs.
- **`RENDERER_VERSION`** keys every cached file. Bump it whenever a render's output may change: the evaluator, the
  mesher, the rasterizer, the STEP writer, std, or brepkit-wasm. FRCDesignApp's copy in
  `src/backend/features/generated-parts/render-contract.ts` must match it; `scripts/featurescripts-bundle.test.ts`
  checks they do.
