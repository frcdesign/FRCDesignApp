---
name: part-render
description: Build FeatureScript-backed parts (part sets such as fasteners, bearings, bushings, gears, pulleys and sprockets) offline, without Onshape, and show them: PNG renders, their metadata (name, vendor, part number, material, mass, size, threads), STEP files, and a 3D page published as an Artifact the user can open on a phone. Use when the user asks to see, render, screenshot, preview, or check a part set's part or configurations, or after changing a part set's FeatureScript or tables.
---

# Rendering parts

`fs render` runs a part set's FeatureScript in the evaluator with real geometry (OpenCascade) and draws the result. It
calls no Onshape API, so it needs no asking. `docs/featurescripts/rendering.md` covers how it works.

1. Render what the user asked for, and only that: the page lists every configuration rendered. Pick configurations by
   their input and option ids, as the part set's definition names them (`featurescripts/<folder>/<definition>.ts`'s
   `STUDIOS`; a mistyped or unoffered option makes `fs render` list what's offered). `--set` picks options, and the
   rest take their defaults. `--each INPUT` renders every option of one input, to compare them. For example:
   - "show me a 1/4-20 button head screw, 1/2 in long":
     `npm run fs -- render fasteners/screw --set size=QUARTER_20 --set head=BUTTON --set length=IN_0_5 --artifact -o <scratchpad>/render`
   - "what nuts are there for #10-32?": `npm run fs -- render fasteners/nut --set size=NO_10_32 --each type --artifact -o <scratchpad>/render`
   - "show me bearings and bushings": name each, on one page:
     `npm run fs -- render bearings/bearing bushings/bushing --each bore --artifact -o <scratchpad>/render`
   - "a STEP file of it": add `--step`, and send the `.step` with SendUserFile (`display: "attach"`).
   Add `--artifact` when the user will look at it: the page is then an Artifact's, its data in `parts.json` beside it.
2. Look at the PNGs yourself (Read them) before showing anything. Check the part is what was asked for and nothing's
   missing or inside out. The JSON beside each has its name, part number, material, mass, size, threads and mate
   connectors: quote them rather than guessing.
3. Show it:
   - Publish the page with the Artifact tool: `file_path` its `index.html`, `files: {"parts.json": "<dir>/parts.json"}`,
     `icon` "gear" on its first publish, and a one-sentence `description`. Give the user its link. Publish later renders
     of the same question from the same `index.html` path, so the link stays the same.
   - Where SendUserFile works, also send the PNG, with `display: "render"`.
4. After changing a part set's FeatureScript or tables, also run `npm run fs -- render <set> --check-all`, which builds
   every configuration and reports those that fail and why.

Cosmetic threads are drawn as helices on the faces they thread, in the PNG and on the page, and listed in the spec
sheet. Mate connectors are drawn as Onshape draws them; tapping one shows its triad (red X, green Y, blue Z).

If a build fails with "isn't available in the evaluator" or "aren't supported", the part uses an operation or query
`fs/src/eval/geometry.ts` doesn't model yet: say so, and offer to add it, with a test in `fs/tests/geometry.test.ts`.
Don't fall back to Onshape without asking (AGENTS.md).
