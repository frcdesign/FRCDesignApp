# SOLIDWORKS and Fusion

## Purpose

An add-in for each program shows the app in a side panel, and puts the parts
picked there into the open assembly or design. It offers FeatureScript parts
alone, whose files the app draws itself, so nobody needs Onshape. It is not a
port of the rest: no fastening, saved parts, utilities or sign-in. SOLIDWORKS's
also sends the open robot to Aster.

`/solidworks` and `/fusion` serve both ends. An add-in opens its own with
`?install=`; an ordinary browser goes on to `/setup`, which says how to get the
app in every program.

## Invariants

- Nothing here calls Onshape or takes signing in.
- What the page and an add-in say to each other
  (`src/frontend/features/cad/bridge.ts`) only gains fields and types. People
  don't update an add-in, and the page is always the newest.
- The server stores a robot being sent only once somebody signed in asked for it,
  gives it to them alone, and deletes it once they have it, or in a day.
- An add-in takes messages only from the app, and opens any other site in the
  person's browser.
- A `fileKey` names one configuration of one part in every release. SOLIDWORKS
  parts hold theirs in a property, and in their file name where another part has
  the plain one.
- An insert is recorded once the add-in says the part is in, with the part, its
  selection, the program and the add-in's random id, and nothing about the
  person, their files or their designs. `/setup` says so:
  change what is recorded only with that text.
- A decal that can't be put back never costs somebody the part.
- SOLIDWORKS takes decals only while the part is open in a window. It says it
  added a hidden part's, and drops them.
- An add-in never replaces a part file it already made: somebody may have
  edited it.
- The add-in's GUID and class name in `cad/solidworks/installer.nsi` are
  `AddIn.cs`'s.

## Decisions

- **The add-ins hold no library code.** They show the web app and import a
  file, so a new part or feature reaches people without an update.
- **A path, not a query parameter.** People type `/solidworks` to get the
  add-in, and links to it say what they are.
- **The page sends the file.** A configuration nobody has drawn before is drawn
  in the page and exists nowhere else, so an address to download wouldn't do.
- **The add-in puts decals back.** A STEP file holds no images, only its colors.
  The page places each from the part's mesh, in the program's own units, so a
  placement that reads wrong is put right without a new add-in.
- **A robot goes to Aster through the person's own browser.** They're signed in
  there, and Google refuses to sign anybody in inside an add-in. The browser
  builds the robot, as it does from any STEP file.
- **An add-in says its version**, so the page offers only what it can do.
- **A random id, not an account.** Without one, everybody in these programs
  reads as one person. Somebody who also uses the app in Onshape counts twice.
- **SOLIDWORKS parts are files beside the assembly**, in a `FRCDesignApp`
  folder, since an assembly holds only references. That is why it must be saved
  first, and why sharing the robot's folder shares its parts. Decals' images are
  files there too, as a part holds only where they are.
- **Mass is set through the density**, as neither program takes a mass with a
  STEP file. A result that is off keeps the program's own.
- **The installer needs an administrator.** SOLIDWORKS lists add-ins from the
  computer's half of the registry alone.
- **SOLIDWORKS's interop types are embedded**, so one build runs in every
  version and ships none of its libraries.

## Testing

`npm run test:cad` runs the Fusion add-in against a stand-in for Fusion. The CAD
add-ins workflow runs the SOLIDWORKS one on Windows against a stand-in too, with
its real web view, then installs it and loads it as SOLIDWORKS would. Neither
program runs in CI, so try a change to an import in the program itself: on
staging, the Staging menu inserts a part with flat and round decals.
