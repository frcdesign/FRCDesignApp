# BOM

## Purpose

Lists what an assembly takes: its parts to buy and make, and a cut list of the
stock to cut for them. It acts on whatever assembly Onshape launched the app
from, under the caller's own Onshape permissions; the library's access levels
have no say over it.

- **Parts** groups the BOM's items by vendor, assembly or material. An item's
  material says the stock it's cut from too, like 1/8" plate.
- **Cut list** measures each part, and lists the cuts under the bar, tube or
  plate they come from, and those that are 3D printed. Given the length a stock
  comes in, it plans which cuts to take from each.

It doesn't nest sheet parts, which FRCShaper does, and it keeps no prices,
stock on hand or progress. Which parts are in the BOM is set in Onshape, not
here.

## Invariants

- The feature only reads. It writes nothing to Onshape, and nothing to storage
  beyond its analytics event and its cache of measurements.
- A part the cut list can't size is listed as not measured, never dropped: a
  list that looks whole but isn't costs a team a part. That covers a Part
  Studio Onshape wouldn't read, and a row counting several configurations.
- Lengths cross the API in meters and angles in degrees. Only the page converts
  them, to the document's units.
- A measurement is cached only by what pins its geometry: a version, a document
  microversion, or the tab's microversion the BOM read. A workspace without one
  is measured each time.
- The parts are listed before, and whether or not, they can be measured. Each
  Part Studio at each configuration is a call to Onshape.
- A tag is trusted only while its part still fits it. A tagged part cut into
  something else is judged by its shape, as one without a tag is.
- The scan reads every version of the tag's format it has read before. One it
  can't read counts as no tag.
- Each BOM read records `BOM_REPORT`, after the read, in the background.

## Decisions

- **The BOM as the team set it up.** Excluded rows stay out and a subassembly's
  BOM behavior is respected, unlike Mass Analysis, which wants everything that
  weighs something. This also keeps out the parts Auto Assembly excludes.
- **A library's assembly, or one with a vendor, is one item.** It's bought
  whole, so its parts aren't the team's to buy or cut.
- **A part with no vendor is the team's**, unless it's from a library or
  Onshape's standard content. Teams seldom fill a vendor in for what they make.
- **Parts are measured by a FeatureScript, not Onshape's cut list.** A cut list
  covers only frames whose Part Studio has one. The scan
  (`src/backend/features/bom/cut-scan.fs`) sizes any part along its own axes,
  and reads a frame's profile and end angles where it has them.
- **Our FeatureScripts tag what they make with its stock**
  (`featurescripts/core/stockTags.fs`): only the feature knows that a tube is
  WCP's, that a plate it pockets was one, or that a spacer is printed. The tag
  is an attribute, so it reaches the app through the scan and not Onshape's own
  BOM, and Onshape's material stays the alloy alone.
- **Without a tag, what a part is cut from is judged from its shape**
  (`src/backend/features/bom/measure.ts`): how much of the block its end or its
  face makes it fills. The scan answers what it measured and the Worker judges,
  so the rules can be tested and changed without FeatureScript.
- **A bought part is cut only when it's long for its section, or a frame.**
  FRCDesign's shaft and tube features name their stock's vendor, and so do
  spacers and bearings, which nobody cuts.
- **A library part is measured only if its configuration has a length.** The
  rest come at a set size, and a robot has hundreds of them.
- **Ids are the row's place in the BOM.** Onshape's `rowId` comes from the part
  number, so it repeats.
- **Cuts are fitted longest first**, each on the first stock with room. It's
  rarely one length over the fewest possible, and a person can check it.
- **Stock is named as it's sold**, in fractions of an inch, though lengths are
  in the document's units: nobody asks for 0.125 in plate.
- **A stock's length starts as the longest it's sold in**, where its tag says.
- **Stock lengths and the saw's kerf are kept in the browser**, by stock, so a
  team types each once.
