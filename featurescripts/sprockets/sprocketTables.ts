/**
 * WCP's sprockets, generated for FRCDesignApp: every #25 and #35 sprocket on WCP's #25, #35 and HXL plate sprocket
 * pages (`CATALOG`), each built from its family's dimensions (`STYLES`) and what `measure` reads from its STEP file.
 *
 * The studio asks Bore, Teeth and Chain, then Material and Type, each shown only where more than one is made with the
 * choices before it (`LookupTable`): WCP sells a few in steel and aluminum, and its #25 chain in tube sprockets beside
 * hub sprockets of the same size.
 *
 * WCP's STEP files (`stepUrl`) are 1 to 4 MB each, so they aren't kept: `vendor/wcp-sprockets.json` holds what's read
 * from them (each one's clocking, its engraving, and its plate's pockets). Download them into a folder, then refresh it
 * with `npx tsx featurescripts/sprockets/sprocketTables.ts measure <folder>`. WCP's drawings are in `vendor/`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Arc, FitSpline, Line, Point, Profile, type Entity } from "../../fs/src/cli/sketches.ts";
import { StepFile } from "../../fs/src/cli/step.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MEASUREMENTS = join(FOLDER, "vendor", "wcp-sprockets.json");
export const stepUrl = (sku: string): string => `https://wcproducts.info/files/frc/cad/${sku}.step`;

export const INCH = 0.0254;
const VENDOR_NAME = "West Coast Products";

// Configuration

export const SprocketBore = new Enum("SprocketBore", ["SPLINE_XS", "HEX_1_2", "HXL", "ROUNDED_HEX_1_2", "HEX_3_8", "KEY_8MM", "SPLINE_XL"], {
    SPLINE_XS: "SplineXS",
    HEX_1_2: "1/2 in hex",
    HXL: "HXL",
    ROUNDED_HEX_1_2: "1/2 in rounded hex",
    HEX_3_8: "3/8 in hex",
    KEY_8MM: "8 mm keyed",
    SPLINE_XL: "SplineXL"
});
export const SprocketChain = new Enum("SprocketChain", ["ANSI_25", "ANSI_35"], { ANSI_25: "#25", ANSI_35: "#35" });
export const SprocketMaterial = new Enum("SprocketMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });
export const SprocketDesign = new Enum("SprocketDesign", ["HUB", "CHAIN_IN_TUBE"], { HUB: "Hub", CHAIN_IN_TUBE: "Chain in tube" });

const CHAIN_NUMBERS: Record<string, string> = { ANSI_25: "25", ANSI_35: "35" };

/**
 * A family of sprockets' dimensions, in inches, centered on the plate (or between a chain in tube sprocket's two), its
 * hub along -Z where it has one hub. From WCP's STEP files: each family's are the same in every one.
 */
export interface Style {
    /** Each plate's center and thickness. */
    plates: [number, number][];
    /** The teeth's chamfer on each face of each plate: how far in from the face and down from the tip it reaches. */
    chamfer?: [number, number];
    /** Its hub: from `bottom` to `top`, its ends chamfered `endChamfer`, filleted `fillet` into the plates. */
    hub?: { bottom: number; top: number; endChamfer: number; fillet: number; fillets: "OUTSIDE" | "INSIDE" };
    /** A slot across the hub's top end, along +Y, marking it: its width and depth. */
    groove?: [number, number];
}

export const STYLES: Record<string, Style> = {
    // WCP-0558's STEP file: a 0.110 in plate, a hub each side out to 0.375 in wide, a 0.02 in chamfer on its ends and a
    // 1 mm fillet into the plate, and a 1/16 in by 1/32 in slot across its top; WCP-1019's, its teeth's chamfer
    HUB_25: { plates: [[0, 0.11]], chamfer: [0.03, 0.125], hub: { bottom: -0.1875, top: 0.1875, endChamfer: 0.02, fillet: 0.03937, fillets: "OUTSIDE" }, groove: [0.0625, 0.03125] },
    // WCP-0973's: a 0.169 in plate, 0.531 in wide
    HUB_35: { plates: [[0, 0.169]], chamfer: [0.0469, 0.1876], hub: { bottom: -0.2656, top: 0.2656, endChamfer: 0.02, fillet: 0.03937, fillets: "OUTSIDE" }, groove: [0.0625, 0.03125] },
    // 217-5833's: a 0.110 in plate, a 1 in hub 0.2512 in long on one side, with 0.5 mm chamfers and fillets
    VEX_HUB_25: { plates: [[0, 0.11]], chamfer: [0.0312, 0.125], hub: { bottom: -0.3062, top: 0, endChamfer: 0.01969, fillet: 0.01969, fillets: "OUTSIDE" } },
    // WCP-0087's: two 0.095 in plates 0.25 in apart, on a 20 mm hub 0.49 in long, filleted between them
    CHAIN_IN_TUBE_25: { plates: [[-0.1725, 0.095], [0.1725, 0.095]], chamfer: [0.0225, 0.125], hub: { bottom: -0.245, top: 0.245, endChamfer: 0, fillet: 0.03937, fillets: "INSIDE" } },
    // WCP-1990's: a 0.118 in (3 mm) plate, its teeth chamfered nearly to their roots
    PLATE_25: { plates: [[0, 0.11811]], chamfer: [0.0279, 0.2646] },
    // WCP-2001's: a 0.157 in (4 mm) plate
    PLATE_35: { plates: [[0, 0.15748]], chamfer: [0.0411, 0.1644] }
};
export const PLATE_STYLES = ["PLATE_25", "PLATE_35"];

/** A bore, as `cutBores` cuts it (see core/bore.fs), in inches; `angle` turns it, in degrees. */
export interface BoreSpec {
    shape: "HEX" | "ROUND" | "SPLINE" | "HXL";
    across: number;
    clearance?: number;
    spline?: "SPLINE_XS" | "SPLINE_XL";
    roundedDiameter?: number;
    angle?: number;
    /** A keyway along +Y: its width, and how far from the axis it reaches. */
    key?: [number, number];
}

// Each bore as WCP's STEP files have it, by bore and style: their hexes' flats and corners, and where they point
const BORES: Record<string, BoreSpec> = {
    // SplineXS at its close fit, which of std's fits is nearest WCP-1019's and WCP-1020's volumes
    SPLINE_XS: { shape: "SPLINE", spline: "SPLINE_XS", across: 0.31496 },
    // WCP-0558's: 0.502 in across its flats, a flat facing X
    HEX_1_2: { shape: "HEX", across: 0.5, clearance: 0.002, angle: 30 },
    // WCP-0087's: 0.504 in, a corner on X
    HEX_1_2_CHAIN_IN_TUBE: { shape: "HEX", across: 0.5, clearance: 0.004 },
    // WCP-0576's: 0.502 in, its corners rounded to 0.543 in
    ROUNDED_HEX_1_2: { shape: "HEX", across: 0.5, clearance: 0.002, roundedDiameter: 0.543, angle: 30 },
    // 217-5833's: 0.376 in, a flat facing X
    HEX_3_8: { shape: "HEX", across: 0.375, clearance: 0.001, angle: 30 },
    // WCP-1419's: 8 mm, with a 2 mm key 5 mm from the axis
    KEY_8MM: { shape: "ROUND", across: 0.31496, key: [0.07874, 0.19685] },
    SPLINE_XL: { shape: "SPLINE", spline: "SPLINE_XL", across: 1.375 },
    // WCP-1990's (core/bore.fs's `hxlBore`)
    HXL: { shape: "HXL", across: 1.1245 }
};

/** One of WCP's sprockets. */
export interface CatalogPart {
    sku: string;
    name: string;
    teeth: number;
    chain: string;
    bore: string;
    material: string;
    design: string;
    style: string;
    /** Its hub's diameter, in inches, where it has one. */
    hubDiameter?: number;
    /** Whether its hub is filleted into its plate: WCP leaves the smallest sprockets' unfilleted. */
    hubFillet?: boolean;
    /** Its weight, in pounds, as WCP lists it. */
    weight: number;
}

const part = (
    sku: string,
    teeth: number,
    chain: string,
    bore: string,
    material: string,
    style: string,
    name: string,
    weight: number,
    hub: { diameter?: number; fillet?: boolean; type?: string } = {}
): CatalogPart => ({
    sku,
    name,
    teeth,
    chain,
    bore,
    material,
    design: hub.type ?? "HUB",
    style,
    ...(hub.diameter === undefined ? {} : { hubDiameter: hub.diameter, hubFillet: hub.fillet ?? true }),
    weight
});

const hub25 = (sku: string, teeth: number, bore: string, material: string, boreName: string, weight: number, hub: { diameter?: number; fillet?: boolean } = {}) =>
    part(sku, teeth, "ANSI_25", bore, material, "HUB_25", `${teeth}t ${material === "STEEL" ? "Steel" : "Aluminum"} Double Hub Sprocket (#25 Chain, ${boreName} Bore)`, weight, { diameter: 0.75, ...hub });
const hub35 = (sku: string, teeth: number, bore: string, material: string, boreName: string, weight: number, hub: { diameter?: number; fillet?: boolean } = {}) =>
    part(sku, teeth, "ANSI_35", bore, material, "HUB_35", `${teeth}t ${material === "STEEL" ? "Steel" : "Aluminum"} Double Hub Sprocket (#35 Chain, ${boreName} Bore)`, weight, { diameter: 0.75, ...hub });
const plate = (sku: string, teeth: number, chain: string, bore: string, weight: number) =>
    part(sku, teeth, chain, bore, "ALUMINUM", chain === "ANSI_25" ? "PLATE_25" : "PLATE_35", `${teeth}t Aluminum Plate Sprocket (#${CHAIN_NUMBERS[chain]} Chain, ${bore === "HXL" ? "HXL" : "SplineXL"} Bore)`, weight);

/** Every sprocket on WCP's #25, #35 and HXL plate sprocket pages, with its name and weight as WCP lists them. */
export const CATALOG: CatalogPart[] = [
    // #25 Sprockets: motor pinions; the drawing "Web-SplineXS Sprockets.pdf", and "Web-#25 Double Hub Sprockets.pdf"
    hub25("WCP-1019", 10, "SPLINE_XS", "STEEL", '8mm SplineXS', 0.025, { diameter: 0.5625, fillet: false }),
    hub25("WCP-1020", 12, "SPLINE_XS", "STEEL", '8mm SplineXS', 0.032, { diameter: 0.5625 }),
    hub25("WCP-1419", 10, "KEY_8MM", "STEEL", "8mm Key", 0.024, { diameter: 0.5625, fillet: false }),
    hub25("WCP-0576", 12, "ROUNDED_HEX_1_2", "STEEL", '1/2" Rounded Hex', 0.026, { diameter: 0.6875, fillet: false }),
    hub25("WCP-0577", 14, "HEX_1_2", "STEEL", '1/2" Hex', 0.039),
    hub25("WCP-0578", 16, "HEX_1_2", "STEEL", '1/2" Hex', 0.048),
    hub25("WCP-0558", 16, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.017),
    hub25("WCP-0579", 17, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.019),
    hub25("WCP-0559", 18, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.021),
    hub25("WCP-0580", 20, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.025),
    hub25("WCP-0560", 22, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.029),
    hub25("WCP-0581", 24, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.035),
    hub25("WCP-2101", 26, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.04),
    hub25("WCP-2102", 28, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.045),
    hub25("WCP-2103", 30, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.052),
    hub25("WCP-2104", 32, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.058),
    hub25("WCP-2105", 34, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.066),
    hub25("WCP-2106", 36, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.073),
    // "Web-Chain in Tube Sprocket.PDF"
    ...([[16, "WCP-0087", 0.026], [17, "WCP-0088", 0.029], [18, "WCP-0089", 0.034]] as const).map(([teeth, sku, weight]) =>
        part(sku, teeth, "ANSI_25", "HEX_1_2", "ALUMINUM", "CHAIN_IN_TUBE_25", `${teeth}t Aluminum Hub Double Sprocket (#25 Chain, 1/2" Hex Bore)`, weight, {
            diameter: 0.7874,
            type: "CHAIN_IN_TUBE"
        })
    ),
    // VEX's part numbers, sold by WCP: "Web-#25 Hub Sprockets.pdf"
    ...([[16, "217-5833", 0.028], [18, "217-5834", 0.031], [22, "217-5835", 0.041]] as const).map(([teeth, sku, weight]) =>
        part(sku, teeth, "ANSI_25", "HEX_3_8", "ALUMINUM", "VEX_HUB_25", `${teeth}t Aluminum Hub Sprocket (#25 Chain, 3/8" Hex Bore)`, weight, { diameter: 1 })
    ),
    // "Web-#25 Plate Sprockets.pdf"
    plate("WCP-0964", 24, "ANSI_25", "SPLINE_XL", 0.02),
    plate("WCP-0965", 30, "ANSI_25", "SPLINE_XL", 0.037),
    plate("WCP-0969", 54, "ANSI_25", "SPLINE_XL", 0.151),
    plate("WCP-0971", 66, "ANSI_25", "SPLINE_XL", 0.186),
    plate("WCP-0972", 72, "ANSI_25", "SPLINE_XL", 0.209),
    // #35 Sprockets: "Web-#35 Double Hub Sprockets.pdf"
    hub35("WCP-0973", 12, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.031),
    hub35("WCP-0974", 15, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.046),
    hub35("WCP-0975", 18, "HEX_1_2", "ALUMINUM", '1/2" Hex', 0.064),
    hub35("WCP-0976", 9, "ROUNDED_HEX_1_2", "STEEL", '1/2" Rounded Hex', 0.045, { diameter: 0.6875, fillet: false }),
    hub35("WCP-0977", 12, "HEX_1_2", "STEEL", '1/2" Hex', 0.085),
    hub35("WCP-0978", 15, "HEX_1_2", "STEEL", '1/2" Hex', 0.127),
    hub35("WCP-0979", 18, "HEX_1_2", "STEEL", '1/2" Hex', 0.177),
    // "Web-#35 Plate Sprockets.pdf"
    plate("WCP-0980", 18, "ANSI_35", "SPLINE_XL", 0.041),
    plate("WCP-0984", 42, "ANSI_35", "SPLINE_XL", 0.246),
    plate("WCP-0985", 48, "ANSI_35", "SPLINE_XL", 0.299),
    plate("WCP-0986", 54, "ANSI_35", "SPLINE_XL", 0.348),
    plate("WCP-0987", 60, "ANSI_35", "SPLINE_XL", 0.396),
    plate("WCP-0988", 66, "ANSI_35", "SPLINE_XL", 0.456),
    plate("WCP-0989", 72, "ANSI_35", "SPLINE_XL", 0.508),
    plate("WCP-1377", 84, "ANSI_35", "SPLINE_XL", 0.517),
    // HXL Plate Sprockets: "Web-#25 Plate Sprockets (HXL Bore).pdf" and "Web-#35 Plate Sprockets (HXL Bore).pdf"
    ...([[24, 0.019], [30, 0.037], [36, 0.054], [42, 0.08], [48, 0.112], [54, 0.147], [60, 0.157], [66, 0.174], [72, 0.204], [84, 0.25]] as const).map(
        ([teeth, weight], index) => plate(`WCP-${1990 + index}`, teeth, "ANSI_25", "HXL", weight)
    ),
    ...([[18, 0.038], [24, 0.075], [30, 0.13], [36, 0.2], [42, 0.233], [48, 0.281], [54, 0.329], [60, 0.374], [66, 0.423], [72, 0.471], [84, 0.564]] as const).map(
        ([teeth, weight], index) => plate(`WCP-${2000 + index}`, teeth, "ANSI_35", "HXL", weight)
    )
];

// Measuring WCP's STEP files

/** A sketch entity as JSON, in inches: a line's ends, an arc's start, middle and end, or a spline's points. */
export type EntityJson = ["L", number, number, number, number] | ["A", number, number, number, number, number, number] | ["S", number[]];

export interface PartMeasurements {
    /** The angle of a roller's seat from X, in degrees, less whole teeth. */
    clocking: number;
    /** Its volume, in cubic inches, as OpenCascade reads its STEP file: what a test checks the part built against. */
    volume: number;
    /** Its engraving: the face it's on, the radii its letters lie between, and each letter at the angle of its center. */
    text?: { face: number; inner: number; outer: number; letters: [string, number][] };
    /** Its plate's pockets (every hole but its bore): each one's outline, by name, at each angle it's turned to. */
    pockets?: [string, number[]][];
}

export interface Measurements {
    /** Each letter's outline: as tall as 1, its bottom on y = 0, centered on x = 0. */
    glyphs: Record<string, EntityJson[]>;
    /** Each pocket's outline, its centroid on +X. */
    pockets: Record<string, EntityJson[]>;
    parts: Record<string, PartMeasurements>;
}

const round = (value: number, places = 6): number => {
    const rounded = Number(value.toFixed(places));
    return rounded === 0 ? 0 : rounded;
};

function entityPoints(entity: Entity): Point[] {
    if (entity instanceof Line) return [entity.start, entity.end];
    if (entity instanceof Arc) return [entity.start, entity.mid, entity.end];
    if (entity instanceof FitSpline) return [...entity.points];
    throw new Error("A letter or pocket has a full circle");
}

function mapped(entity: Entity, map: (point: Point) => Point): Entity {
    if (entity instanceof Line) return new Line(map(entity.start), map(entity.end));
    if (entity instanceof Arc) return new Arc(map(entity.start), map(entity.mid), map(entity.end));
    if (entity instanceof FitSpline) return new FitSpline(entity.points.map(map));
    throw new Error("A letter or pocket has a full circle");
}

function toJson(entity: Entity, places = 6): EntityJson {
    const flat = (points: Point[]): number[] => points.flatMap((point) => [round(point.x, places), round(point.y, places)]);
    if (entity instanceof Line) return ["L", ...(flat([entity.start, entity.end]) as [number, number, number, number])];
    if (entity instanceof Arc) return ["A", ...(flat([entity.start, entity.mid, entity.end]) as [number, number, number, number, number, number])];
    if (entity instanceof FitSpline) return ["S", flat([...entity.points])];
    throw new Error("A letter or pocket has a full circle");
}

export function fromJson(entity: EntityJson): Entity {
    const point = (values: number[], index: number): Point => new Point(values[index]!, values[index + 1]!);
    const values = entity.slice(1) as number[];
    if (entity[0] === "L") return new Line(point(values, 0), point(values, 2));
    if (entity[0] === "A") return new Arc(point(values, 0), point(values, 2), point(values, 4));
    const points = entity[1];
    return new FitSpline(points.filter((_, index) => index % 2 === 0).map((x, index) => new Point(x, points[2 * index + 1]!)));
}

const rotation = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
    return (point: Point): Point => new Point(point.x * cos - point.y * sin, point.x * sin + point.y * cos);
};
const angleOf = (point: Point): number => (Math.atan2(point.y, point.x) * 180) / Math.PI;
const wrapped = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
const centroid = (points: Point[]): Point => points.reduce((sum, point) => sum.add(point), new Point(0, 0)).mul(1 / points.length);

/** The planar faces perpendicular to Z, by height, with how many there are. */
function faceHeights(step: StepFile): Map<number, number> {
    const found = new Map<number, number>();
    for (const [, instances] of step.entities) {
        const face = instances[0]!;
        if (face.type !== "ADVANCED_FACE") continue;
        const plane = step.get(face.args[2]!);
        if (plane.type !== "PLANE") continue;
        const placement = step.get(plane.args[1]!);
        if (Math.abs(Math.abs(step.direction(placement.args[2]!)[2]) - 1) > 1e-9) continue;
        const z = round(step.point(placement.args[1]!)[2], 5);
        found.set(z, (found.get(z) ?? 0) + 1);
    }
    return found;
}

/** The angle of a roller's seat: a seating curve's center nearest the pitch circle, less whole teeth. */
function measureClocking(step: StepFile, sprocket: CatalogPart): number {
    const [pitch, roller] = sprocket.chain === "ANSI_25" ? [0.25, 0.13] : [0.375, 0.2];
    const pitchRadius = pitch / (2 * Math.sin(Math.PI / sprocket.teeth));
    const seat = (1.005 * roller + 0.003) / 2;
    const toothAngle = 360 / sprocket.teeth;
    let best: [number, number] | undefined;
    for (const [, instances] of step.entities) {
        const face = instances[0]!;
        if (face.type !== "ADVANCED_FACE") continue;
        const surface = step.get(face.args[2]!);
        if (surface.type !== "CYLINDRICAL_SURFACE") continue;
        if (Math.abs((surface.args[2] as number) * step.inchesPerUnit - seat) > 0.004) continue;
        const [x, y] = step.point(step.get(surface.args[1]!).args[1]!);
        const off = Math.abs(Math.hypot(x, y) - pitchRadius);
        if (off < 0.02 && (best === undefined || off < best[0])) best = [off, angleOf(new Point(x, y))];
    }
    if (best === undefined) throw new Error(`Found no seating curve in ${sprocket.sku}`);
    return round((((best[1] % toothAngle) + toothAngle) % toothAngle) % toothAngle, 3);
}

// How many holes each letter has, to check the letters are read in order
const LETTER_HOLES: Record<string, number> = { "0": 1, "1": 0, "2": 0, "3": 0, "4": 1, "5": 0, "6": 1, "7": 0, "8": 2, "9": 1, T: 0, "-": 0, "#": 1, W: 0, C: 0, P: 1 };

interface Letter {
    loops: Entity[][];
    angle: number;
}

/**
 * Which letter each engraved face is: in runs around the axis, each read clockwise, WCP's name last. A sprocket's teeth
 * and chain come first (`16T-#25`), WCP leaving the dash out where there's no room for it.
 */
function readLetters(sprocket: CatalogPart, letters: Letter[]): [string, Letter][] {
    const runs: Letter[][] = [];
    for (const letter of [...letters].sort((a, b) => b.angle - a.angle)) {
        const run = runs.at(-1);
        if (run && wrapped(run.at(-1)!.angle - letter.angle) < 40) run.push(letter);
        else runs.push([letter]);
    }
    if (runs.length > 1 && wrapped(runs.at(-1)!.at(-1)!.angle - runs[0]![0]!.angle) < 40) runs[0] = [...runs.pop()!, ...runs[0]!];
    const holes = (run: Letter[]): string => run.map((letter) => letter.loops.length - 1).join();
    const name = runs.findIndex((run) => run.length === 3 && holes(run) === "0,0,1");
    const first = name < 0 ? runs : [...runs.slice(name + 1), ...runs.slice(0, name)];
    const text = `${sprocket.teeth}T-#${CHAIN_NUMBERS[sprocket.chain]}`;
    const read = first.flat();
    const characters = read.length === text.length ? text : text.replace("-", "");
    if (read.length !== characters.length) throw new Error(`${sprocket.sku}'s engraving has ${read.length} letters, not ${text}'s`);
    const found: [string, Letter][] = [...characters].map((character, index) => [character, read[index]!]);
    if (name >= 0) found.push(...[..."WCP"].map((character, index): [string, Letter] => [character, runs[name]![index]!]));
    for (const [character, letter] of found) {
        if (LETTER_HOLES[character] !== letter.loops.length - 1) throw new Error(`${sprocket.sku}'s ${character} has ${letter.loops.length - 1} holes`);
    }
    return found;
}

/** What `measure` reads of one sprocket; `glyphs` and `pockets` gather each letter's and pocket's outline. */
function measurePart(step: StepFile, sprocket: CatalogPart, glyphs: Map<string, [number, Entity[]]>, pockets: Map<string, Entity[]>): Omit<PartMeasurements, "volume"> {
    const found: Omit<PartMeasurements, "volume"> = { clocking: measureClocking(step, sprocket) };
    // The engraving's floor: the height with the most faces, 0.001 in below another
    const heights = faceHeights(step);
    const [floor, count] = [...heights].sort((a, b) => b[1] - a[1])[0]!;
    if (count > 3 && [...heights.keys()].some((z) => Math.abs(z - floor - 0.001) < 2e-4)) {
        const letters = step.faces(floor, { within: 1e-5 }).map((face): Letter => {
            const points = face.outer.flatMap(entityPoints);
            const middle = angleOf(centroid(points));
            const spread = points.map((point) => wrapped(angleOf(point) - middle));
            return { loops: [face.outer, ...face.holes], angle: wrapped(middle + (Math.max(...spread) + Math.min(...spread)) / 2) };
        });
        const read = readLetters(sprocket, letters);
        const radii = read.flatMap(([, letter]) => letter.loops[0]!.flatMap(entityPoints).map((point) => Math.hypot(point.x, point.y)));
        const [inner, outer] = [Math.min(...radii), Math.max(...radii)];
        found.text = {
            face: round(floor + 0.001, 5),
            inner: round(inner),
            outer: round(outer),
            letters: read.map(([character, letter]) => [character, round(letter.angle, 4)])
        };
        // The tallest of each letter, turned upright: its bottom at the inner radius, centered on the Y axis
        const height = outer - inner;
        for (const [character, letter] of read) {
            if ((glyphs.get(character)?.[0] ?? 0) >= height) continue;
            const turn = rotation(90 - letter.angle);
            glyphs.set(character, [
                height,
                letter.loops.flat().map((entity) => mapped(entity, (point) => {
                    const upright = turn(point);
                    return new Point(upright.x / height, (upright.y - inner) / height);
                }))
            ]);
        }
    }
    if (PLATE_STYLES.includes(sprocket.style)) {
        // Every hole in the plate's bottom face, which isn't engraved, but its bore
        const bottom = Math.min(...heights.keys());
        const face = step.faces(bottom, { within: 1e-5 }).sort((a, b) => b.holes.length - a.holes.length)[0]!;
        const key = (loop: Entity[]): string => JSON.stringify(loop.map((entity) => toJson(entity, 3)).sort());
        const byName = new Map<string, number[]>();
        for (const loop of face.holes) {
            const points = loop.flatMap(entityPoints);
            // The bore is the hole around the axis
            if (Math.min(...points.map((point) => point.x)) < 0 && Math.max(...points.map((point) => point.x)) > 0 && Math.min(...points.map((point) => point.y)) < 0 && Math.max(...points.map((point) => point.y)) > 0) continue;
            const center = centroid(points);
            const angle = round(angleOf(center), 4);
            const canonical = loop.map((entity) => mapped(entity, rotation(-angle)));
            let name = [...pockets].find(([, outline]) => key(outline) === key(canonical))?.[0];
            if (name === undefined) {
                name = `P${pockets.size}`;
                pockets.set(name, canonical);
            }
            byName.set(name, [...(byName.get(name) ?? []), angle]);
        }
        found.pockets = [...byName];
    }
    return found;
}

/** Measures every sprocket's STEP file in `folder` (see the module's comment). */
async function measure(folder: string): Promise<void> {
    const { readFileSync, writeFileSync } = await import("node:fs");
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    const { occ, volumeProperties } = await import("../../fs/src/eval/geometry.ts");
    await loadGeometryKernel();
    const oc = occ();
    const glyphs = new Map<string, [number, Entity[]]>();
    const pockets = new Map<string, Entity[]>();
    const parts: Record<string, PartMeasurements> = {};
    for (const sprocket of CATALOG) {
        const path = join(folder, `${sprocket.sku}.step`);
        // OpenCascade reads a STEP file in millimeters
        oc.FS.writeFile("/read.step", readFileSync(path));
        const reader = new oc.STEPControl_Reader_1();
        reader.ReadFile("/read.step");
        reader.TransferRoots(new oc.Message_ProgressRange_1());
        const volume = round(volumeProperties(reader.OneShape()).volume / 25.4 ** 3, 5);
        reader.delete();
        oc.FS.unlink("/read.step");
        parts[sprocket.sku] = { volume, ...measurePart(new StepFile(readFileSync(path, "latin1")), sprocket, glyphs, pockets) };
    }
    const measurements: Measurements = {
        glyphs: Object.fromEntries([...glyphs].sort(([a], [b]) => a.localeCompare(b)).map(([character, [, outline]]) => [character, outline.map((entity) => toJson(entity))])),
        pockets: Object.fromEntries([...pockets].map(([name, outline]) => [name, outline.map((entity) => toJson(entity))])),
        parts
    };
    writeFileSync(MEASUREMENTS, jsonDumps(measurements) + "\n");
}

const script = scriptArguments(import.meta.url);
if (script?.[0] === "measure") {
    await measure(script[1]!);
    process.exit();
}

// Tables

const MEASURED = JSON.parse(definitionFiles().readText(MEASUREMENTS)) as Measurements;

export const SprocketTeeth = new Enum(
    "SprocketTeeth",
    [...new Set(CATALOG.map((sprocket) => sprocket.teeth))].sort((a, b) => a - b).map((teeth) => `T${teeth}`),
    Object.fromEntries(CATALOG.map((sprocket) => [`T${sprocket.teeth}`, String(sprocket.teeth)]))
);

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const sprocketKey = (sprocket: CatalogPart): Key => [sprocket.bore, `T${sprocket.teeth}`, sprocket.chain, sprocket.material, sprocket.design];

function sortKey(sprocket: CatalogPart): number[] {
    return [
        SprocketBore.values.indexOf(sprocket.bore),
        sprocket.teeth,
        SprocketChain.values.indexOf(sprocket.chain),
        SprocketMaterial.values.indexOf(sprocket.material),
        SprocketDesign.values.indexOf(sprocket.design)
    ];
}

/** Every sprocket, by (bore, teeth, chain, material, type). */
export const SPROCKETS = new KeyMap<Key, CatalogPart>(
    keyOf,
    [...CATALOG]
        .sort((a, b) => {
            const [x, y] = [sortKey(a), sortKey(b)];
            return x.map((value, index) => value - y[index]!).find((difference) => difference !== 0) ?? 0;
        })
        .map((sprocket): [Key, CatalogPart] => [sprocketKey(sprocket), sprocket])
);
if (SPROCKETS.size !== CATALOG.length) throw new Error("Two sprockets have the same configuration");

export const COLUMNS = ["bore", "teeth", "chain", "material", "design"];
export const ENUMS: Record<string, [string, Enum]> = {
    bore: ["Bore", SprocketBore],
    teeth: ["Teeth", SprocketTeeth],
    chain: ["Chain", SprocketChain],
    material: ["Material", SprocketMaterial],
    design: ["Type", SprocketDesign]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// WCP's 16 tooth aluminum #25 hub sprocket, on 1/2 in hex
export const DEFAULTS = ["HEX_1_2", "T16", "ANSI_25", "ALUMINUM", "HUB"];

export const TABLE = new LookupTable(COLUMNS, SPROCKETS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    sprocket: new ConfiguredStudio({
        name: "sprocket",
        feature: "librarySprocket",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Sprocket",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

const MATERIAL_NAMES: Record<string, string> = { ALUMINUM: "Aluminum - 7075", STEEL: "Steel" };

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly sprocket: CatalogPart
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.sprocket.name,
            vendor: VENDOR_NAME,
            partNumber: this.sprocket.sku,
            material: MATERIAL_NAMES[this.sprocket.material]
        };
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    sprocket: new KeyMap(
        keyOf,
        SPROCKETS.items().map(([key, sprocket]): [Key, Record_] => [key, new Record_(TABLE.shown(key), sprocket)])
    )
};

// Where the studio was last released: `fs release sprockets` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// Geometry, in inches

/** ANSI B29.1's outside diameter: its teeth's tips are on it. */
export function outsideDiameter(chain: string, teeth: number): number {
    const pitch = chain === "ANSI_25" ? 0.25 : 0.375;
    return pitch * (0.6 + 1 / Math.tan(Math.PI / teeth));
}

/**
 * A hub's fillet into a plate's face at `z`, the plate above it (`side` 1) or below it (-1): an arc from the hub's side
 * to the face.
 */
function fillet(radius: number, size: number, z: number, side: 1 | -1): Arc {
    const center = new Point(radius + size, z - side * size);
    const wall = new Point(radius, z - side * size);
    const face = new Point(radius + size, z);
    const mid = center.add(new Point(-size / Math.SQRT2, (side * size) / Math.SQRT2));
    return side === 1 ? new Arc(wall, mid, face) : new Arc(face, mid, wall);
}

/** A closed outline through `points`, each segment a line but where `arcs` has one, by the index of its start. */
function outline(points: Point[], arcs: Map<number, Entity> = new Map()): Entity[] {
    return points.map((point, index) => arcs.get(index) ?? new Line(point, points[(index + 1) % points.length]!));
}

/**
 * The hub's half section, revolved about the axis: in the XZ plane, X along the radius and Y along the axis. Inside a
 * plate it reaches out to its fillet's edge, so it joins the plate.
 */
export function hubSection(sprocket: CatalogPart): Entity[] | undefined {
    const style = STYLES[sprocket.style]!;
    const hub = style.hub;
    if (hub === undefined || sprocket.hubDiameter === undefined) return undefined;
    const r = sprocket.hubDiameter / 2;
    const c = hub.endChamfer;
    const f = sprocket.hubFillet ? hub.fillet : 0;
    if (hub.fillets === "INSIDE") {
        // Through two plates, filleted into their faces between them
        const [lower, upper] = [style.plates[0]!, style.plates[1]!];
        const inside = [lower[0] + lower[1] / 2, upper[0] - upper[1] / 2] as const;
        const within = [lower[0], upper[0]] as const;
        return outline(
            [
                new Point(0, hub.bottom),
                new Point(r, hub.bottom),
                new Point(r, within[0]),
                new Point(r + f, within[0]),
                new Point(r + f, inside[0]),
                new Point(r, inside[0] + f),
                new Point(r, inside[1] - f),
                new Point(r + f, inside[1]),
                new Point(r + f, within[1]),
                new Point(r, within[1]),
                new Point(r, hub.top),
                new Point(0, hub.top)
            ],
            new Map([
                [4, fillet(r, f, inside[0], -1)],
                [6, fillet(r, f, inside[1], 1)]
            ])
        );
    }
    const [center, thickness] = style.plates[0]!;
    const [bottomFace, topFace] = [center - thickness / 2, center + thickness / 2];
    const points = [new Point(0, hub.bottom), new Point(r - c, hub.bottom), new Point(r, hub.bottom + c)];
    const arcs = new Map<number, Entity>();
    if (f > 0) {
        points.push(new Point(r, bottomFace - f));
        arcs.set(points.length - 1, fillet(r, f, bottomFace, 1));
    }
    points.push(new Point(r + f, bottomFace));
    if (hub.top > topFace) {
        points.push(new Point(r + f, topFace));
        if (f > 0) {
            arcs.set(points.length - 1, fillet(r, f, topFace, -1));
            points.push(new Point(r, topFace + f));
        }
        points.push(new Point(r, hub.top - c), new Point(r - c, hub.top), new Point(0, hub.top));
    } else {
        points.push(new Point(r + f, hub.top), new Point(0, hub.top));
    }
    // A hub with no end chamfer or fillet has points on top of each other
    const distinct = points.filter((point, index) => index === 0 || point.sub(points[index - 1]!).length > 1e-9);
    return outline(distinct, f > 0 ? arcs : new Map());
}

/** The name of a sprocket's hub's section in `SPROCKET_HUBS`: sprockets of a style with the same hub share it. */
function hubName(sprocket: CatalogPart): string {
    return `${sprocket.style}_${String(sprocket.hubDiameter).replace(".", "_")}${sprocket.hubFillet ? "" : "_UNFILLETED"}`;
}

// FeatureScript

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function nested(table: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const pad = " ".repeat(indent);
    const entries = [...groups].map(
        ([first, rest]) =>
            `${pad}    ${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1] : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + entries.join(",\n") + `\n${pad}}`;
}

const degrees = (value: number): string => `${number(value)} * degree`;
const sketchData = (entities: Entity[], indent: number): string => new Profile(entities).render(indent);

function boreFields(sprocket: CatalogPart): string {
    const spec = BORES[sprocket.style === "CHAIN_IN_TUBE_25" ? "HEX_1_2_CHAIN_IN_TUBE" : sprocket.bore]!;
    const bore =
        spec.shape === "HXL"
            ? "hxlBore(undefined)"
            : fields({
                  shape: `BoreShape.${spec.shape}`,
                  across: inch(spec.across),
                  clearance: inch(spec.clearance ?? 0),
                  ...(spec.spline ? { splineType: `SplineType.${spec.spline}`, fit: spec.spline === "SPLINE_XS" ? "Fit.CLOSE" : "Fit.NONE" } : {}),
                  ...(spec.roundedDiameter ? { roundedDiameter: inch(spec.roundedDiameter) } : {}),
                  parameters: "[]",
                  chamferParameters: "[]"
              }) + " as Bore";
    return fields({
        shape: bore,
        angle: degrees(spec.angle ?? 0),
        ...(spec.key ? { key: fields({ width: inch(spec.key[0]), reach: inch(spec.key[1]) }) } : {})
    });
}

function sprocketFields(sprocket: CatalogPart): string {
    const style = STYLES[sprocket.style]!;
    const measured = MEASURED.parts[sprocket.sku];
    if (measured === undefined) throw new Error(`${sprocket.sku} isn't measured: run measure (see sprocketTables.ts)`);
    const faces = style.plates.flatMap(([center, thickness]) => [center - thickness / 2, center + thickness / 2]);
    const top = Math.max(...faces, style.hub?.top ?? -Infinity);
    const bottom = Math.min(...faces, style.hub?.bottom ?? Infinity);
    const text = measured.text;
    return fields({
        name: string(sprocket.name),
        vendor: string(VENDOR_NAME),
        partNumber: string(sprocket.sku),
        material: sprocket.material === "STEEL" ? "STEEL" : "ALUMINUM_7075",
        appearance: "BLACK",
        chainType: `ChainType.${sprocket.chain}`,
        teeth: String(sprocket.teeth),
        clocking: degrees(measured.clocking),
        plates: "[" + style.plates.map(([center, thickness]) => fields({ center: inch(center), thickness: inch(thickness) })).join(", ") + "]",
        ...(style.chamfer ? { chamfer: fields({ axial: inch(style.chamfer[0]), radial: inch(style.chamfer[1]) }) } : {}),
        ...(sprocket.hubDiameter !== undefined ? { hub: `SPROCKET_HUBS[${string(hubName(sprocket))}]` } : {}),
        ...(style.groove && sprocket.hubDiameter !== undefined && style.hub !== undefined
            ? {
                  groove: fields({
                      top: inch(style.hub.top),
                      width: inch(style.groove[0]),
                      depth: inch(style.groove[1]),
                      reach: inch(sprocket.hubDiameter / 2 + 0.05)
                  })
              }
            : {}),
        bore: boreFields(sprocket),
        ...(measured.pockets?.length
            ? {
                  pockets:
                      "[" +
                      measured.pockets
                          .map(([name, angles]) => fields({ outline: `SPROCKET_POCKETS[${string(name)}]`, angles: "[" + angles.map(degrees).join(", ") + "]" }))
                          .join(", ") +
                      "]"
              }
            : {}),
        ...(text
            ? {
                  text: fields({
                      face: inch(text.face),
                      inner: inch(text.inner),
                      height: inch(pyRound(text.outer - text.inner, 6)),
                      letters: "[" + text.letters.map(([character, angle]) => `[${string(character)}, ${degrees(angle)}]`).join(", ") + "]"
                  })
              }
            : {}),
        top: inch(pyRound(top, 6)),
        bottom: inch(pyRound(bottom, 6))
    });
}

function outlineMap(name: string, comment: string, outlines: Record<string, EntityJson[]>): Code {
    const entries = Object.entries(outlines).map(([key, entities]) => `    ${string(key)} : ${sketchData(entities.map(fromJson), 4)}`);
    return new Code(`/** ${comment} */\nexport const ${name} = {\n${entries.join(",\n")}\n};`);
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    new Import("core/sketchData.fs"),
    new Import("core/bore.fs"),
    new Import("chain/chainCommon.fs"),
    SprocketBore,
    SprocketTeeth,
    SprocketChain,
    SprocketMaterial,
    SprocketDesign,
    outlineMap(
        "SPROCKET_GLYPHS",
        "The letters WCP engraves, each 1 inch tall, its bottom on y = 0 and centered on x = 0 (from its STEP files).",
        MEASURED.glyphs
    ),
    outlineMap(
        "SPROCKET_HUBS",
        "Hubs' half sections, revolved about the axis: X along the radius and Y along the axis, through the plates.",
        Object.fromEntries(CATALOG.filter((sprocket) => sprocket.hubDiameter !== undefined).map((sprocket) => [hubName(sprocket), hubSection(sprocket)!.map((entity) => toJson(entity))]))
    ),
    outlineMap("SPROCKET_POCKETS", "WCP's plate sprockets' pockets, each with its centroid on +X (from its STEP files).", MEASURED.pockets),
    new Code(
        "/** What WCP makes, by bore, teeth, chain, material and type: each sprocket's geometry and properties (see" +
            " sprocketTables.ts). */\nexport const SPROCKETS = " +
            nested(
                SPROCKETS.items().map(([key, sprocket]): [Key, string] => [key, sprocketFields(sprocket)]),
                [SprocketBore, SprocketTeeth, SprocketChain, SprocketMaterial, SprocketDesign]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/sprockets/sprocketTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: RECORDS[name]!.values().map((record) => record.manifest())
                }
            ])
        ),
        sprockets: SPROCKETS.items().map(([[bore, teeth, chain, material, design], sprocket]) => ({
            bore,
            teeth,
            chain,
            material,
            design,
            toothCount: sprocket.teeth,
            outsideDiameter: pyRound(outsideDiameter(sprocket.chain, sprocket.teeth) * INCH, 9),
            partNumber: sprocket.sku
        }))
    };
}

export const EXPORTS = { "sprockets.gen.json": jsonDumps(manifest(), 2) + "\n" };
