/**
 * Frame lookup tables for robotFrame: tube, channel, angle, and extrusion. Run `npm run fs -- gen` after editing.
 *
 * Each vendor's frames are chosen by profile (tube, with channel and extrusion, or angle) where it sells more than one,
 * then by size, then (where a size comes in more than one) by hole pattern, then by wall thickness. A choice with only
 * one option is kept when it says something (like the wall thickness), and left out when it wouldn't (like goBILDA's
 * series), so tables vary in depth. Options follow FRCDesign's (see docs/featurescripts/cots-research.md), checked
 * against the vendors' drawings and CAD (in vendor/).
 *
 * Each entry is a profile `width` (along X) by `height` (along Y), with walls `wallX` thick on its sides facing X and
 * `wallY` thick on its sides facing Y; `open` channels have no wall on +Y, `angle` has only the walls facing -X and -Y,
 * and beams with a `bore` are solid around a round hole that diameter instead. Anything else (like T-slot extrusion)
 * has a `profile`: a SketchDataArray of its cross section, centered on the origin. `holeDiameter` is the diameter of its
 * ordinary holes.
 *
 * Its holes are rows along its length: `xRows` go through the walls facing X, and `yRows` through the walls facing Y. A
 * row repeats a group of `shapes` every `pitch`, starting `start` from the end; each shape is `along` the frame and
 * `offset` across the face (along Y for `xRows`, X for `yRows`) from the row's position on the face's middle. Shapes are
 * ordinary holes, or `slot`s that long (between their ends' centers) along the frame, unless they have a `diameter` of
 * their own, or are MAXSpline cutouts (`maxSpline`). Each entry is a `Stock`, and is built by linearStock.fs's
 * `buildStock`.
 *
 * `tieStart` and `tieUnit` say which holes count for tying holes to the end (see linearStock.fs): the first one, and how
 * far apart they are. `stock` lists the lengths each is sold in, shortest first (see nutStripTables.ts).
 */

import { definitionFiles, modulePath } from "../../../fs/src/cli/definitions.ts";
import { Import } from "../../../fs/src/cli/gen.ts";
import { type Entity, Line, Point, Profile, Sketch, rotated, translated } from "../../../fs/src/cli/sketches.ts";
import { StepFile } from "../../../fs/src/cli/step.ts";
import { Node, Table, Value, inch, mm, string } from "../../../fs/src/cli/tables.ts";
import { dirname, join } from "../../../fs/src/util/path.ts";
import { pyFormatG, pyRound } from "../../../fs/src/util/pyformat.ts";

export const VENDOR = join(dirname(modulePath(import.meta.url)), "vendor");

// Materials: robotProperties.fs's (frames are Aluminum - 6061 unless their vendor says otherwise)
export const ALUMINUM_7075 = "ALUMINUM_7075";

// Appearances: robotProperties.fs's colors, for raw aluminum, other (like clear anodized) aluminum, and black anodized
export const LIGHT_GRAY = "LIGHT_GRAY";
export const MEDIUM_GRAY = "MEDIUM_GRAY";
export const BLACK = "BLACK";

type Unit = (value: number) => string;
type StockEntry = [string, string, string];

export function fsMap(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

export function shape(
    offset: string,
    options: { along?: string | null; diameter?: string; slot?: string; maxSpline?: boolean } = {}
): string {
    const values: Record<string, string> = { along: options.along || "0 * meter", offset };
    if (options.diameter !== undefined) values.diameter = options.diameter;
    if (options.slot !== undefined) values.slot = options.slot;
    if (options.maxSpline) values.maxSpline = "true";
    return fsMap(values);
}

export function row(start: string, pitch: string, shapes: string[]): string {
    return fsMap({ start, pitch, shapes: array(shapes) });
}

export function array(items: string[]): string {
    return "[" + items.join(", ") + "]";
}

/** Lengths it's sold in: (length, part number, url). */
export function stock(...lengths: StockEntry[]): string {
    return array(
        lengths.map(
            ([length, partNumber, url]) =>
                `{ ${string("length")} : ${length}, ${string("partNumber")} : ${string(partNumber)}, ${string("url")} : ${string(url)} }`
        )
    );
}

/**
 * A tube (or channel), with `description` for its part name, e.g. `2x1 Tube (WCP, 1/16 in. wall)`. A sketched
 * `profile`'s walls (`wallX` and `wallY`) are as thick as its sketch's are where its holes go through them.
 */
export function tube(
    name: string,
    description: string,
    width: number,
    height: number,
    wallX: number,
    wallY: number,
    holeDiameter: number,
    xRows: string[],
    yRows: string[],
    tieStart: string,
    tieUnit: string,
    lengths: string,
    options: { unit?: Unit; open?: boolean; bore?: number | null; angle?: boolean; profile?: string | null } = {}
): Value {
    const { unit = inch, open = false, bore = null, angle = false, profile = null } = options;
    return new Value(name, {
        partName: string(description),
        width: unit(width),
        height: unit(height),
        wallX: unit(wallX),
        wallY: unit(wallY),
        open: open ? "true" : "false",
        ...(bore !== null ? { bore: unit(bore) } : {}),
        ...(angle ? { angle: "true" } : {}),
        ...(profile !== null ? { profile } : {}),
        holeDiameter: unit(holeDiameter),
        xRows: array(xRows),
        yRows: array(yRows),
        tieStart,
        tieUnit,
        stock: lengths
    });
}

/** A row of holes `pitch` apart, in columns `pitch` apart centered across a face `face` wide, as on most FRC tube. */
export function grid(face: number, pitch = 0.5, start = 0.5): string[] {
    const count = Math.floor((face / 2 - pitch / 2) / pitch + 1e-9);
    const shapes: string[] = [];
    for (let k = -count; k <= count; k++) shapes.push(shape(inch(k * pitch)));
    return [row(inch(start), inch(pitch), shapes)];
}

// What's chosen by default, where it's an option: the most common size of tube, and wall
export const DEFAULT_SIZE = "2x1";
export const DEFAULT_WALL = "1/16 in.";

/** `name`, if it's one of `entries`, to choose it by default. */
export function byDefault(entries: Value[], name: string): string | null {
    return entries.some((entry) => entry.name === name) ? name : null;
}

export function sizesNode(sizes: Value[]): Node {
    return new Node("size", sizes, { default: byDefault(sizes, DEFAULT_SIZE) });
}

/**
 * A vendor's frames, by size (or by `profiles`; without the size, where it sells one), which all have `appearance`,
 * unless it's null (as values closer to the root win), and are `material` (robotProperties.fs's), unless it's null
 * (Aluminum - 6061).
 */
export function vendor(name: string, url: string, appearance: string | null, sizes: Value[] | Node, material: string | null = null): Value {
    const values: Record<string, string> = { vendor: string(name), url: string(url) };
    if (appearance !== null) values.appearance = appearance;
    if (material !== null) values.material = material;
    if (Array.isArray(sizes) && sizes.length === 1 && sizes[0]!.next !== null) {
        // One size isn't a choice: the vendor's next choice is its size's (as values closer to the root win)
        return new Value(name, { ...sizes[0]!.values, ...values }, sizes[0]!.next);
    }
    return new Value(name, values, sizes instanceof Node ? sizes : sizesNode(sizes));
}

/** A choice of profile, then size, for a vendor which sells tube (with channel and extrusion) and angle. */
export function profiles(tube: Value[], angle: Value[]): Node {
    return new Node("profile", [new Value("Tube", {}, sizesNode(tube)), new Value("Angle", {}, sizesNode(angle))]);
}

// The choices after size, by the key they're stored under
export const LEVELS: Record<string, string> = { pattern: "Pattern", wall: "Wall", finish: "Finish", variant: "Type" };

/** A size of a vendor's frames, with a choice between `entries`: of wall thickness, unless `level` says otherwise. */
export function size(name: string, entries: Value[], appearance: string | null = null, level = "wall"): Value {
    const values: Record<string, string> = appearance !== null ? { appearance } : {};
    const wall = level === "wall" ? byDefault(entries, DEFAULT_WALL) : null;
    return new Value(name, values, new Node(level, entries, { displayName: LEVELS[level]!, default: wall }));
}

/** A hole pattern a size comes in, with a choice of wall thickness. */
export function pattern(name: string, walls: Value[]): Value {
    return new Value(name, {}, new Node("wall", walls, { displayName: "Wall", default: byDefault(walls, DEFAULT_WALL) }));
}

/**
 * A choice that's a frame itself, for a size which comes in only one kind, when choosing that one would say nothing
 * (like goBILDA's series). Where the only option says something (a wall thickness, an angle's size), it's kept as a
 * choice.
 */
export function only(name: string, frame: Value, appearance: string | null = null): Value {
    const values = { ...frame.values };
    if (appearance !== null) values.appearance = appearance;
    return new Value(name, values);
}

// FRC tube: #10 clearance holes 1/2 in. apart, starting 1/2 in. from the end; one row on a 1 in. face, three on a 2 in.
// face (WCP's and REV's drawings)

export interface FrcTubeOptions {
    detail?: string | null;
    xHoles?: boolean;
    yHoles?: boolean;
    diameter?: number;
    xRows?: string[] | null;
    yRows?: string[] | null;
    tieStart?: number;
    tieUnit?: number;
    profile?: string | null;
}

/**
 * A tube with FRC's usual grid of holes, through the walls facing X and/or Y (or `xRows` and `yRows`). It's `name` in
 * the table, a wall thickness like "1/16 in.", and is described with `detail` (by default, its wall).
 */
export function frcTube(
    vendorName: string,
    name: string,
    width: number,
    height: number,
    wallX: number,
    wallY: number,
    lengths: string,
    options: FrcTubeOptions = {}
): Value {
    const { detail = null, xHoles = true, yHoles = true, diameter = 0.196, xRows = null, yRows = null } = options;
    const { tieStart = 0.5, tieUnit = 0.5, profile = null } = options;
    const sizeName = `${fraction(width)}x${fraction(height)}`;
    return tube(
        name,
        `${sizeName} Tube (${vendorName}, ${detail || name + " wall"})`,
        width,
        height,
        wallX,
        wallY,
        diameter,
        xRows !== null ? xRows : xHoles ? grid(height) : [],
        yRows !== null ? yRows : yHoles ? grid(width) : [],
        inch(tieStart),
        inch(tieUnit),
        lengths,
        { profile }
    );
}

export function fraction(value: number): string {
    return value === 0.5 ? "1/2" : pyFormatG(value);
}

export function wcp(partNumber: string): string {
    return `https://wcproducts.com/products/${partNumber.toLowerCase()}`;
}

/**
 * WCP's tube with a `wall` (its name in the table) `thickness` thick, with holes on every side, or (`sidesOnly`) only
 * through its 1 in. sides.
 */
export function wcpTube(partNumber: string, wall: string, width: number, height: number, thickness: number, sidesOnly = false): Value {
    return frcTube("WCP", wall, width, height, thickness, thickness, stock([inch(47), partNumber, wcp(partNumber)]), {
        detail: `${wall} wall` + (sidesOnly ? ", 1 in. sides only" : ""),
        yHoles: !sidesOnly
    });
}

export const WCP_BENT_WALL = 2.5 / 25.4;

/** WCP's angle and C-channel, with holes on its usual grid (see grid) on each face. */
export function wcpBent(
    partNumber: string,
    name: string,
    kind: string,
    width: number,
    height: number,
    options: { open?: boolean; angle?: boolean } = {}
): Value {
    return tube(
        name,
        `${name} ${kind} (WCP, 2.5 mm wall)`,
        width,
        height,
        WCP_BENT_WALL,
        WCP_BENT_WALL,
        0.196,
        grid(height),
        grid(width),
        inch(0.5),
        inch(0.5),
        stock([inch(47), partNumber, wcp(partNumber)]),
        options
    );
}

// https://wcproducts.com/products/punched-tubing (drawing: Web-Rectangle Punched Tubing.pdf); raw aluminum
export const WCP = vendor(
    "WCP",
    "https://wcproducts.com/products/punched-tubing",
    LIGHT_GRAY,
    profiles(
        [
            size("1x1", [
                wcpTube("WCP-0924", "1/16 in.", 1, 1, 0.0625),
                // Listed as 0.093 in.: 3/32 in., as WCP's 2x1 is
                wcpTube("WCP-1586", "3/32 in.", 1, 1, 0.09375),
                wcpTube("WCP-1023", "1/8 in.", 1, 1, 0.125)
            ]),
            size(
                "2x1",
                [
                    pattern("Full", [
                        wcpTube("WCP-0895", "1/16 in.", 2, 1, 0.0625),
                        wcpTube("WCP-1428", "3/32 in.", 2, 1, 0.09375),
                        wcpTube("WCP-1025", "1/8 in.", 2, 1, 0.125)
                    ]),
                    pattern("1 in. sides only", [
                        wcpTube("WCP-0894", "1/16 in.", 2, 1, 0.0625, true),
                        wcpTube("WCP-1427", "3/32 in.", 2, 1, 0.09375, true),
                        wcpTube("WCP-1024", "1/8 in.", 2, 1, 0.125, true)
                    ])
                ],
                null,
                "pattern"
            ),
            size("2x2", [
                wcpTube("WCP-0926", "1/16 in.", 2, 2, 0.0625),
                // Listed as 0.093 in.: 3/32 in., as WCP's 2x1 is
                wcpTube("WCP-1587", "3/32 in.", 2, 2, 0.09375)
            ]),
            // Bent from 2.5 mm sheet, as the angle is
            size(
                "C-Channel",
                [
                    wcpBent("WCP-0931", "1x1x1", "C-Channel", 1, 1, { open: true }),
                    wcpBent("WCP-0932", "1x2x1", "C-Channel", 2, 1, { open: true })
                ],
                null,
                "variant"
            )
        ],
        // Bent from 2.5 mm sheet (FRCDesign has 0.090 in., but WCP's pages say 2.5 mm); their bends are left sharp
        // TODO: WCP's drawings, to check that their holes are on the usual grid, centered on each face
        [wcpBent("WCP-0929", "1x1", "Angle", 1, 1, { angle: true }), wcpBent("WCP-0930", "2x2", "Angle", 2, 2, { angle: true })]
    )
);

export const REV_HALF_URL = "https://www.revrobotics.com/MAXTube-0.5x0.5/";
export const REV_1X1_URL = "https://www.revrobotics.com/MAXTube-1x1/";
export const REV_2X1_URL = "https://www.revrobotics.com/MAXTube-2x1/";
export const REV_2X2_URL = "https://www.revrobotics.com/MAXTube-2x2/";
export const REV_MM = 1 / 25.4;

// The thinner walls of MAXTube's sketched profiles (their STEP files'), between its hollow corners where its holes go:
// 0.040 in., which REV gives as 1 mm.
export const REV_PROFILE_WALL = 0.04;

/** MAXTube, 47 in. long, with 5 mm holes on FRC's usual grid (unless given other rows). */
export function revTube(
    partNumber: string,
    url: string,
    name: string,
    width: number,
    height: number,
    wall: number,
    options: FrcTubeOptions = {}
): Value {
    return frcTube("REV", name, width, height, wall, wall, stock([inch(47), partNumber, url]), { diameter: 5 * REV_MM, ...options });
}

/**
 * REV's MAX Pattern (drawings: MAXTube-2x1_MAX_Pattern-DR.pdf and MAXTube-2x1-0.125in_Wall-Max_Pattern-DR.pdf): on a
 * 2 in. face, a MAXSpline cutout every 2 in., starting 1.5 in. from the end, with a column of 3 holes between each.
 */
export function maxPattern(): string[] {
    return [
        row(inch(1.5), inch(2), [shape(inch(0), { maxSpline: true })]),
        row(inch(0.5), inch(2), [-1, 0, 1].map((k) => shape(inch(k * 0.5))))
    ];
}

/**
 * MAXTube 2x1 with MAX Pattern on its 2 in. sides (1/8 in. walls), and the usual grid on its 1 in. sides (`wallX`
 * thick). It's sold in odd lengths (3, 5, 7, 15, 23, 31, and 47 in.: `numbers`' part numbers), so the pattern ends the
 * way it starts.
 */
export function maxPatternTube(name: string, detail: string, numbers: number[], wallX = 0.125, options: FrcTubeOptions = {}): Value {
    const lengths = [3, 5, 7, 15, 23, 31, 47];
    const entries = lengths
        .slice(0, Math.min(lengths.length, numbers.length))
        .map((length, i): StockEntry => [inch(length), `REV-21-${numbers[i]}`, REV_2X1_URL]);
    return frcTube("REV", name, 2, 1, wallX, 0.125, stock(...entries), {
        detail,
        diameter: 5 * REV_MM,
        yRows: maxPattern(),
        tieUnit: 2,
        ...options
    });
}

/**
 * REV's angle (drawing: REV-21-3207-DR.pdf): 5 mm holes every 1/2 in. on each leg, 1/2 in. from the outside of the
 * other, starting 1/2 in. from the end.
 */
export function revAngle(): Value {
    const holes = [row(inch(0.5), inch(0.5), [shape(inch(0.5 - 0.74 / 2))])];
    const value = tube(
        "0.74x0.74",
        "0.74x0.74 Angle (REV)",
        0.74,
        0.74,
        0.125,
        0.125,
        5 / 25.4,
        holes,
        holes,
        inch(0.5),
        inch(0.5),
        stock([inch(47), "REV-21-3207", "https://www.revrobotics.com/rev-21-3207/"]),
        { angle: true }
    );
    value.values.appearance = MEDIUM_GRAY;
    return value;
}

export const REV_1IN_URL = "https://www.revrobotics.com/1in-extrusion/";
export const REV_15MM_URL = "https://www.revrobotics.com/15mm-extrusions/";

/** T-slot extrusion, which has no holes: `profile` names its cross section (see PROFILES). */
export function extrusion(
    name: string,
    description: string,
    width: number,
    height: number,
    profile: string,
    appearance: string,
    lengths: string,
    unit: Unit = inch
): Value {
    const isInch = unit === inch;
    const value = tube(
        name,
        description,
        width,
        height,
        0,
        0,
        isInch ? 0.196 : 4,
        [],
        [],
        unit(isInch ? 0.5 : 15),
        unit(isInch ? 0.5 : 15),
        lengths,
        { unit, profile }
    );
    value.values.appearance = appearance;
    return value;
}

/**
 * The cross section of a vendor's extrusion, with its bores and pockets, from its STEP file (some trimmed to just that
 * with `fs step`), rotated then moved to center it on the origin with its width along X. A `plainOutside` is left a
 * rectangle, as MAXTube's is but for the shallow grooves along it to drill on, which aren't worth modeling (the matching
 * grooves inside its walls are kept).
 */
export function stepProfile(file: string, options: { offset?: Point; degrees?: number; plainOutside?: boolean } = {}): Profile {
    const { offset = new Point(0, 0), degrees = 0, plainOutside = false } = options;
    const step = StepFile.read(definitionFiles(), join(VENDOR, file));
    let entities: Entity[] = step.profile({ holes: true });
    if (plainOutside) {
        const outside = step.profile().length;
        const points = entities.slice(0, outside).flatMap((entity) => {
            const ends = entity as { start: Point; end: Point };
            return [ends.start, ends.end];
        });
        const low = new Point(Math.min(...points.map((point) => point.x)), Math.min(...points.map((point) => point.y)));
        const high = new Point(Math.max(...points.map((point) => point.x)), Math.max(...points.map((point) => point.y)));
        const corners = [low, new Point(high.x, low.y), high, new Point(low.x, high.y)];
        entities = [...[0, 1, 2, 3].map((i) => new Line(corners[i]!, corners[(i + 1) % 4]!)), ...entities.slice(outside)];
    }
    return new Profile(translated(rotated(entities, degrees), offset));
}

// Cross sections which aren't plain rectangles, centered on the origin
export const PROFILES = [
    // T-slot extrusion
    new Sketch("REV_1IN_EXTRUSION", stepProfile("REV-21-1000.STEP")),
    new Sketch("REV_15MM_EXTRUSION", stepProfile("REV-41-1017.STEP")),
    // Modeled off center
    new Sketch("REV_15X30MM_EXTRUSION", stepProfile("REV-41-1093.STEP", { offset: new Point(7.5 / 25.4, 0) })),
    // MAXTube which isn't a plain tube: hollow corners, with thinner walls between them (and the 2x1s modeled with
    // their 2 in. sides facing X)
    new Sketch("REV_MAXTUBE_1X1", stepProfile("REV-21-2160.STEP", { plainOutside: true })),
    new Sketch("REV_MAXTUBE_2X1", stepProfile("REV-21-2162.STEP", { degrees: 90, plainOutside: true })),
    new Sketch("REV_MAXTUBE_2X1_MAX", stepProfile("REV-21-2163.STEP", { degrees: 90, plainOutside: true })),
    new Sketch("REV_MAXTUBE_2X1_LIGHT", stepProfile("REV-21-2161.STEP", { degrees: 90, plainOutside: true })),
    new Sketch("REV_MAXTUBE_2X1_LIGHT_GRID", stepProfile("REV-21-2289.STEP", { degrees: 90, plainOutside: true })),
    // REV-21-3287's is REV-21-3288's
    new Sketch("REV_MAXTUBE_2X2", stepProfile("REV-21-3288.STEP", { plainOutside: true })),
    new Sketch("REV_MAXTUBE_2X2_MAX", stepProfile("REV-21-3286.STEP", { plainOutside: true }))
];

// https://www.revrobotics.com/MAXTube (drawings: REV-21-xxxx-DR.pdf, and STEP files on each product page); clear
// anodized. The original profiles (REV's plain "MAXTube") have hollow corners, with 1 mm walls between them on the
// 1 in. sides of 2x1 (1/8 in. on its 2 in. sides; 1 mm on each side of Light); the grid pattern ones are plain tube,
// but for 2x2's, which also has hollow corners. Holes are 5 mm, every 1/2 in. starting 1/2 in. from the end (1/4 in. on
// 1/2x1/2), in each side's middle, three across 2 in. sides (the STEP files).
export const REV = vendor(
    "REV",
    "https://www.revrobotics.com/MAXTube",
    // Each size's own, since the extrusion comes in two
    null,
    profiles(
        [
            size(
                "1/2x1/2",
                [
                    revTube("REV-21-3289", REV_HALF_URL, "1/16 in.", 0.5, 0.5, 0.0625, {
                        xRows: [row(inch(0.25), inch(0.5), [shape(inch(0))])],
                        yRows: [row(inch(0.25), inch(0.5), [shape(inch(0))])],
                        tieStart: 0.25
                    })
                ],
                MEDIUM_GRAY
            ),
            size(
                "1x1",
                [
                    revTube("REV-21-2160", REV_1X1_URL, "Standard", 1, 1, REV_PROFILE_WALL, {
                        detail: "standard",
                        profile: "REV_MAXTUBE_1X1"
                    }),
                    revTube("REV-21-3540", REV_1X1_URL, "1/16 in.", 1, 1, 0.0625),
                    revTube("REV-21-3543", REV_1X1_URL, "1/8 in.", 1, 1, 0.125)
                ],
                MEDIUM_GRAY
            ),
            size(
                "2x1",
                [
                    pattern("Grid", [
                        revTube("REV-21-2289", REV_2X1_URL, "Light", 2, 1, REV_PROFILE_WALL, {
                            detail: "light",
                            profile: "REV_MAXTUBE_2X1_LIGHT_GRID"
                        }),
                        revTube("REV-21-3552", REV_2X1_URL, "1/16 in.", 2, 1, 0.0625),
                        revTube("REV-21-3555", REV_2X1_URL, "1/8 in.", 2, 1, 0.125),
                        revTube("REV-21-3586", REV_2X1_URL, "3/16 in.", 2, 1, 0.1875)
                    ]),
                    pattern("1 in. sides only", [
                        revTube("REV-21-2161", REV_2X1_URL, "Light", 2, 1, REV_PROFILE_WALL, {
                            detail: "light, 1 in. sides only",
                            yHoles: false,
                            profile: "REV_MAXTUBE_2X1_LIGHT"
                        }),
                        revTube("REV-21-2162", REV_2X1_URL, "Standard", 2, 1, REV_PROFILE_WALL, {
                            detail: "standard, 1 in. sides only",
                            yHoles: false,
                            profile: "REV_MAXTUBE_2X1"
                        })
                    ]),
                    pattern("MAX Pattern", [
                        maxPatternTube("Standard", "standard, MAX Pattern", [2163, 2164, 2165, 2169, 2173, 2177, 2185], REV_PROFILE_WALL, {
                            profile: "REV_MAXTUBE_2X1_MAX"
                        }),
                        maxPatternTube("1/8 in.", "1/8 in. wall, MAX Pattern", [3558, 3559, 3560, 3564, 3568, 3572, 3580])
                    ])
                ],
                MEDIUM_GRAY,
                "pattern"
            ),
            size(
                "2x2",
                [
                    // 1/8 in. walls, with hollow corners
                    pattern("Grid", [
                        revTube("REV-21-3288", REV_2X2_URL, "1/8 in.", 2, 2, 0.125, { detail: "grid", profile: "REV_MAXTUBE_2X2" })
                    ]),
                    pattern("MAX Pattern", [
                        revTube("REV-21-3286", REV_2X2_URL, "1/8 in.", 2, 2, 0.125, {
                            detail: "MAX Pattern",
                            xRows: maxPattern(),
                            yRows: maxPattern(),
                            tieUnit: 2,
                            profile: "REV_MAXTUBE_2X2_MAX"
                        })
                    ]),
                    pattern("MAX Pattern and grid", [
                        revTube("REV-21-3287", REV_2X2_URL, "1/8 in.", 2, 2, 0.125, {
                            detail: "MAX Pattern and grid",
                            yRows: maxPattern(),
                            profile: "REV_MAXTUBE_2X2"
                        })
                    ])
                ],
                MEDIUM_GRAY,
                "pattern"
            ),
            size(
                "1 in. Extrusion",
                [
                    // 4 ft (REV-21-1000's STEP file)
                    extrusion("Clear anodized", "1in Extrusion (REV, clear)", 1, 1, "REV_1IN_EXTRUSION", MEDIUM_GRAY,
                        stock([inch(48), "REV-21-1000", REV_1IN_URL])),
                    extrusion("Black anodized", "1in Extrusion (REV, black)", 1, 1, "REV_1IN_EXTRUSION", BLACK,
                        stock([inch(48), "REV-21-1404", REV_1IN_URL]))
                ],
                null,
                "finish"
            )
        ],
        [revAngle()]
    )
);

export const AM_URL = "https://andymark.com/products/pre-drilled-box-tube-extrusion";

/** AndyMark's tube, with holes on every side, or none (`plain`). */
export function amTube(partNumber: string, wall: string, width: number, height: number, thickness: number, plain = false): Value {
    return frcTube(
        "AndyMark",
        wall,
        width,
        height,
        thickness,
        thickness,
        stock([inch(47), partNumber, `https://andymark.com/${partNumber}`]),
        { detail: `${wall} wall` + (plain ? ", no holes" : ""), xHoles: !plain, yHoles: !plain }
    );
}

// https://andymark.com/products/pre-drilled-box-tube-extrusion (drawings: am-5177 to am-5180): the same grid as
// WCP's; or without holes (am-4203, am-4204, am-3214, am-4205); raw aluminum
export const ANDYMARK = vendor("AndyMark", AM_URL, LIGHT_GRAY, [
    size(
        "1x1",
        [
            pattern("Full", [amTube("am-5177", "1/16 in.", 1, 1, 0.0625), amTube("am-5178", "1/8 in.", 1, 1, 0.125)]),
            pattern("No holes", [
                amTube("am-4203", "1/16 in.", 1, 1, 0.0625, true),
                amTube("am-4204", "1/8 in.", 1, 1, 0.125, true)
            ])
        ],
        null,
        "pattern"
    ),
    size(
        "2x1",
        [
            pattern("Full", [amTube("am-5179", "1/16 in.", 2, 1, 0.0625), amTube("am-5180", "1/8 in.", 2, 1, 0.125)]),
            pattern("No holes", [
                amTube("am-3214", "1/16 in.", 2, 1, 0.0625, true),
                amTube("am-4205", "1/8 in.", 2, 1, 0.125, true)
            ])
        ],
        null,
        "pattern"
    )
]);

export const TTB_URL = "https://www.thethriftybot.com/products/thrifty-box-extrusion";

export function ttbTube(sku: string, wall: string, thickness: number): Value {
    return frcTube("TTB", wall, 2, 1, thickness, thickness, stock([inch(47), sku, TTB_URL]), { diameter: 5 / 25.4 });
}

// https://www.thethriftybot.com/products/thrifty-box-extrusion: 5 mm holes on a 1/2 in. grid; raw aluminum
// TODO: ThriftyBot's drawings, to check that their grid starts 1/2 in. from the end like WCP's
export const TTB = vendor("ThriftyBot", TTB_URL, LIGHT_GRAY, [
    size("2x1", [ttbTube("TTB-0291", "0.080 in.", 0.08), ttbTube("TTB-0094", "1/8 in.", 0.125)])
]);

export const SWYFT_URL = "https://swyftrobotics.com/structure/swyft-super-tube";

/**
 * Swyft's tube, with its grid of holes, or none (`plain`). Its grid has one column of holes on each side but for 2x1's
 * 2 in. sides, which have two, 1/2 in. either side of the middle, and none in it.
 */
export function swyftTube(sku: string, wall: string, width: number, height: number, thickness: number, plain = false): Value {
    const columns = width === 2 ? [shape(inch(-0.5)), shape(inch(0.5))] : [shape(inch(0))];
    return frcTube("Swyft", wall, width, height, thickness, thickness, stock([inch(47), sku, SWYFT_URL]), {
        detail: `${plain ? "plain" : "grid"}, ${wall} wall`,
        diameter: 5 / 25.4,
        xRows: plain ? [] : grid(height),
        yRows: plain ? [] : [row(inch(0.5), inch(0.5), columns)]
    });
}

// https://swyftrobotics.com/structure/swyft-super-tube; black anodized. Its CAD (in the Google Drive folder linked from
// the page; SR-TUBE STEP files.zip): 5 mm holes every 1/2 in., starting 1/2 in. from the end (see swyftTube). It's also
// sold with a Grid + Bearing pattern, which is left out.
export const SWYFT = vendor("Swyft", SWYFT_URL, BLACK, [
    size("1x1", [
        swyftTube("SR-TUBE-0625-GRID-1X1-47", "1/16 in.", 1, 1, 0.0625),
        swyftTube("SR-TUBE-125-GRID-1X1-47", "1/8 in.", 1, 1, 0.125)
    ]),
    size(
        "2x1",
        [
            pattern("Grid", [
                swyftTube("SR-TUBE-035-GRID-2X1-47", "0.035 in.", 2, 1, 0.035),
                swyftTube("SR-TUBE-0625-GRID-2X1-47", "1/16 in.", 2, 1, 0.0625),
                swyftTube("SR-TUBE-125-GRID-2X1-47", "1/8 in.", 2, 1, 0.125)
            ]),
            pattern("Plain", [
                swyftTube("SR-TUBE-035-PLAIN-2X1-47", "0.035 in.", 2, 1, 0.035, true),
                swyftTube("SR-TUBE-0625-PLAIN-2X1-47", "1/16 in.", 2, 1, 0.0625, true),
                swyftTube("SR-TUBE-125-PLAIN-2X1-47", "1/8 in.", 2, 1, 0.125, true)
            ])
        ],
        null,
        "pattern"
    )
]);

export const LAST_ANVIL_URL = "https://lastanvil.com/products/patterned-tube";

// https://lastanvil.com/products/patterned-tube: 7075, black anodized, with WCP's pattern (#10 holes every 1/2 in., on
// every side), and filleted corners which this leaves sharp
export const LAST_ANVIL = vendor(
    "Last Anvil",
    LAST_ANVIL_URL,
    BLACK,
    [
        size("2x1", [
            frcTube("Last Anvil", "1/16 in.", 2, 1, 0.0625, 0.0625, stock([inch(47), "240114", LAST_ANVIL_URL + "?variant=42303483773134"]))
        ])
    ],
    ALUMINUM_7075
);

// goBILDA's pattern, on each 48 mm face (from goBILDA's STEP files): a 14 mm bore every 24 mm starting 24 mm from the
// end; 4 mm holes on an 8 mm grid around them; 4 mm holes at 45 degrees on a 24 mm circle around each bore, and across
// each bore on a 16 mm diamond; and short slots between bores, where neighboring bores' diamonds meet.

/**
 * goBILDA's pattern on a 48 mm face (or a 32 mm one, which has neither the grid's outer columns nor the holes across
 * each bore), as rows which don't overlap: holes on the 24 mm circle overlap the grid holes next to them, so they share
 * their rows.
 */
export function gobildaRows(face = 48): string[] {
    const diagonal = 12 / Math.sqrt(2);
    const diamond = 8 * Math.sqrt(2);
    const lean = pyRound(diagonal - 8, 4);
    const bore = [shape(mm(0), { diameter: mm(14) })];
    if (face === 48) bore.push(shape(mm(pyRound(diamond, 4))), shape(mm(pyRound(-diamond, 4))));
    const rows = [
        // Bores, and the holes across them on the diamond
        row(mm(24), mm(24), bore),
        // Slots between bores, where neighboring bores' diamonds meet
        row(mm(12), mm(24), [shape(mm(0), { slot: mm(pyRound(24 - 2 * diamond, 4)) })])
    ];
    if (face === 48) {
        // The outer columns of the grid
        rows.push(row(mm(8), mm(8), [shape(mm(16)), shape(mm(-16))]));
    }
    // The inner columns of the grid, either side of each bore, with the holes on the circle beside them
    for (const [start, direction] of [
        [8, 1],
        [16, -1]
    ] as const) {
        const shapes: string[] = [];
        for (const side of [-1, 1]) {
            shapes.push(shape(mm(side * 8)), shape(mm(pyRound(side * diagonal, 4)), { along: mm(direction * lean) }));
        }
        rows.push(row(mm(start), mm(24), shapes));
    }
    return rows;
}

/**
 * Lengths of goBILDA structure named e.g. "u-channel" in its pages' urls, each with `holes` holes. Channel is 48 mm long
 * with 1 hole, and 24 mm longer for each hole after.
 */
export function gobildaStock(series: string, name: string, holes: number[], length = (n: number): number => 48 + 24 * (n - 1)): string {
    const pad = (value: number): string => String(value).padStart(4, "0");
    return stock(
        ...holes.map((n): StockEntry => [
            mm(length(n)),
            `${series}-${pad(n)}-${pad(length(n))}`,
            `https://www.gobilda.com/${series}-series-${name}-${n}-hole-${length(n)}mm-length/`
        ])
    );
}

const range = (start: number, stop: number): number[] => Array.from({ length: stop - start }, (_, i) => start + i);

export const GOBILDA_HOLES = [...range(1, 19), 21, 25, 29, 33, 37, 41, 45, 49];

// https://www.gobilda.com/structure/ (schematics and STEP files on each product page)
// TODO: goBILDA's appearance
export const GOBILDA = vendor("goBILDA", "https://www.gobilda.com/channel/", MEDIUM_GRAY, [
    only(
        "U-Channel",
        tube(
            "1120 Series",
            "U-Channel (goBILDA 1120 Series)",
            48,
            48,
            2.5,
            2.5,
            4,
            gobildaRows(),
            gobildaRows(),
            mm(24),
            mm(24),
            gobildaStock("1120", "u-channel", GOBILDA_HOLES),
            { unit: mm, open: true }
        )
    ),
    only(
        "Low-Side U-Channel",
        tube(
            "1121 Series",
            "Low-Side U-Channel (goBILDA 1121 Series)",
            48,
            12,
            2.5,
            2.5,
            4,
            // The sides have one row of holes, 8 mm from the base's outside
            [row(mm(8), mm(8), [shape(mm(2))])],
            gobildaRows(),
            mm(24),
            mm(24),
            gobildaStock("1121", "low-side-u-channel", GOBILDA_HOLES),
            { unit: mm, open: true }
        )
    ),
    only(
        "Mini Low-Side U-Channel",
        tube(
            "1143 Series",
            "Mini Low-Side U-Channel (goBILDA 1143 Series)",
            32,
            12,
            2.5,
            2.5,
            4,
            // As on the 1121's sides (1143-0003-0096's STEP file)
            [row(mm(8), mm(8), [shape(mm(2))])],
            gobildaRows(32),
            mm(24),
            mm(24),
            gobildaStock("1143", "mini-low-side-u-channel", range(1, 18)),
            { unit: mm, open: true }
        )
    ),
    only(
        "Square Beam",
        // Solid around a 4 mm bore, with 4 mm holes through each side every 8 mm, starting 4 mm from the end
        // (1106-0007-0056's STEP file)
        // TODO: its ends are tapped M4
        tube(
            "1106 Series",
            "Square Beam (goBILDA 1106 Series)",
            8,
            8,
            2,
            2,
            4,
            [row(mm(4), mm(8), [shape(mm(0))])],
            [row(mm(4), mm(8), [shape(mm(0))])],
            mm(4),
            mm(8),
            // 8 mm long for each hole
            gobildaStock("1106", "square-beam", [...range(2, 14), 15, 17, 19, 21, 23, 29, 33, 35, 41], (n) => 8 * n),
            { unit: mm, bore: 4 }
        )
    )
]);

export const SWYFT_CHANNEL_URL = "https://swyftrobotics.com/structure/swyft-channel";

/**
 * Swyft Channel's pattern on its 48 mm face (SR-CHANNEL-L48-17.step, and SR-CHANNEL-L48-2_Drawing.pdf), from its end: a
 * 14 mm bearing hole every 24 mm starting 20 mm from it, with 5 mm (10-32) holes 1/2 in. either side across it; 5 mm
 * slots between bearing holes, 1.4 mm long, whose ends are 1/2 in. from the bearing holes beside them; and goBILDA's
 * 4 mm holes on an 8 mm grid between bearing holes, each outer one with a 3 mm hole for REV beside it, on a 16 mm circle
 * around the nearest bearing hole. Those two make one keyhole, which this leaves as two overlapping holes (without the
 * vendor's lines joining them).
 */
export function swyftChannelRows(): string[] {
    const keyhole = pyRound(8 * Math.sqrt(3), 4);
    const holes: string[] = [];
    for (const side of [-1, 1]) {
        holes.push(shape(mm(side * 8)), shape(mm(side * 16)), shape(mm(side * keyhole), { diameter: mm(3) }));
    }
    return [
        row(mm(20), mm(24), [
            shape(mm(0), { diameter: mm(14) }),
            shape(inch(-0.5), { diameter: mm(5) }),
            shape(inch(0.5), { diameter: mm(5) })
        ]),
        row(mm(8), mm(24), [shape(mm(0), { diameter: mm(5), slot: mm(1.4) })]),
        row(mm(4), mm(24), holes),
        row(mm(12), mm(24), holes)
    ];
}

// https://swyftrobotics.com/structure/swyft-channel: 6061, black anodized, sold 424 mm long (17 bearing holes)
export const SWYFT_FTC = vendor("Swyft", SWYFT_CHANNEL_URL, BLACK, [
    only(
        "Channel",
        tube(
            "Channel",
            "Channel (Swyft)",
            48,
            12,
            2,
            2,
            4,
            // The sides have one row of 4 mm holes every 8 mm, starting 4 mm from the end, 8 mm from the base's
            // outside
            [row(mm(4), mm(8), [shape(mm(2))])],
            swyftChannelRows(),
            mm(20),
            mm(24),
            stock([mm(424), "SR-CHANNEL-L48-424", SWYFT_CHANNEL_URL]),
            { unit: mm, open: true }
        )
    )
]);

// https://andymark.com/products/pre-drilled-box-tube-extrusion (drawing: am-5001-4700): AndyMark's Robits FTC system
export const ROBITS = vendor("AndyMark", AM_URL, LIGHT_GRAY, [
    only(
        "1/2x1/2 (Robits)",
        tube(
            "1/16 in.",
            "1/2x1/2 Tube (AndyMark Robits)",
            0.5,
            0.5,
            0.063,
            0.063,
            0.201,
            [row(inch(0.25), inch(0.5), [shape(inch(0))])],
            [row(inch(0.25), inch(0.5), [shape(inch(0))])],
            inch(0.25),
            inch(0.5),
            stock([inch(47), "am-5001-4700", "https://andymark.com/am-5001-4700"])
        )
    )
]);

// https://www.revrobotics.com/15mm-extrusions/ (STEP files on the product page)
export const REV_FTC = vendor(
    "REV",
    REV_15MM_URL,
    // Each extrusion's own
    null,
    [
        size(
            "15mm Extrusion",
            [
                extrusion("Clear anodized", "15mm Extrusion (REV, clear)", 15, 15, "REV_15MM_EXTRUSION", MEDIUM_GRAY,
                    stock([mm(120), "REV-41-1568-PK2", REV_15MM_URL], [mm(225), "REV-41-1431-PK2", REV_15MM_URL],
                        [mm(420), "REV-41-1432-PK4", REV_15MM_URL], [mm(1000), "REV-41-1017", REV_15MM_URL]),
                    mm),
                extrusion("Black anodized", "15mm Extrusion (REV, black)", 15, 15, "REV_15MM_EXTRUSION", BLACK,
                    stock([mm(1000), "REV-41-1569", REV_15MM_URL]), mm)
            ],
            null,
            "finish"
        ),
        size(
            "15x30mm Extrusion",
            [
                extrusion("Clear anodized", "15x30mm Extrusion (REV, clear)", 30, 15, "REV_15X30MM_EXTRUSION", MEDIUM_GRAY,
                    stock([mm(420), "REV-41-1587-PK4", REV_15MM_URL], [mm(1000), "REV-41-1093", REV_15MM_URL]), mm),
                extrusion("Black anodized", "15x30mm Extrusion (REV, black)", 30, 15, "REV_15X30MM_EXTRUSION", BLACK,
                    stock([mm(1000), "REV-41-1586", REV_15MM_URL]), mm)
            ],
            null,
            "finish"
        )
    ]
);

// Custom frames: a profile and size, and how many rows of holes go on each face (or none), which
// robotFrame spaces and sizes as the feature says. X is up along an edge in a sketch, so `topRows` go through the walls
// facing X (which are `height` wide), and `sideRows` through those facing Y: a 2x1 stands on a 1 in. face. The Custom size takes its size and rows from the feature too (`customSize`).

export function customSize(name: string, width: number, height: number, rows: Node, angle = false): Value {
    return new Value(
        name,
        { width: inch(width), height: inch(height), angle: angle ? "true" : "false", customSize: "false" },
        rows
    );
}

/** A size the feature gives, with its rows of holes. */
export function anySize(angle = false): Value {
    return new Value("Custom", { angle: angle ? "true" : "false", customSize: "true" });
}

/** A choice of how many rows of holes go on a face, stored under `key`: 0 to `most`. */
export function faceRows(key: string, displayName: string, most: number, defaultCount: number, next: Node | null = null): Node {
    return new Node(
        key,
        range(0, most + 1).map((count) => new Value(String(count), { [key]: String(count) }, next)),
        { displayName, default: String(defaultCount) }
    );
}

/**
 * A size, with a choice of its top rows (on the faces facing X, `height` wide), then its side rows (facing Y): each
 * `(most, default)`. Either can be none; with none on both, it has no holes.
 */
export function sized(name: string, width: number, height: number, top: [number, number], side: [number, number], angle = false): Value {
    const sides = faceRows("sideRows", "Side rows", ...side);
    return customSize(name, width, height, faceRows("topRows", "Top rows", top[0], top[1], sides), angle);
}

export const CUSTOM_TUBE = new Node(
    "size",
    [sized("1x1", 1, 1, [2, 1], [2, 1]), sized("2x1", 2, 1, [2, 1], [3, 3]), sized("2x2", 2, 2, [3, 3], [3, 3]), anySize()],
    { default: DEFAULT_SIZE }
);

export const CUSTOM_ANGLE = new Node("size", [
    sized("1x1", 1, 1, [2, 1], [2, 1], true),
    sized("2x2", 2, 2, [3, 3], [3, 3], true),
    anySize(true)
]);

export const CUSTOM = new Node("profile", [new Value("Tube", {}, CUSTOM_TUBE), new Value("Angle", {}, CUSTOM_ANGLE)]);

export const CONTENTS = [
    new Import("core/sketchData.fs"),
    new Import("core/robotProperties.fs"),
    ...PROFILES,
    new Table("frcFrameTable", new Node("vendor", [WCP, REV, ANDYMARK, TTB, SWYFT, LAST_ANVIL])),
    new Table("customFrameTable", CUSTOM),
    new Table("ftcFrameTable", new Node("vendor", [GOBILDA, REV_FTC, SWYFT_FTC, ROBITS]))
];
