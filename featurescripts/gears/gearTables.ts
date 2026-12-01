/**
 * FRCDesign's library gears, generated for FRCDesignApp: WCP's 20 DP spur gears, as each of its STEP files has it.
 *
 * `CATALOG` is every gear on WCP's SplineXS, 3/8 in. hex, 1/2 in. hex (plain and pocketed) and HXL gear pages, as each lists it. Each gear's
 * shape is measured from its STEP file (`https://wcproducts.info/files/frc/cad/<part number>.step`) into
 * `vendor/wcp-gears.json`: `npx tsx featurescripts/gears/gearTables.ts measure <folder of STEP files>` measures them
 * again. WCP's drawings, for the numbers they give, are in `vendor/`.
 *
 * The studio asks Vendor, Bore and Teeth, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names a gear's material and variant too: `40T Steel (Pocketed)`, `14T Aluminum (16T CD)`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Arc, type Entity, FitSpline, Line, Point, Profile, SketchMap } from "../../fs/src/cli/sketches.ts";
import { type Instance, type Ref, StepFile } from "../../fs/src/cli/step.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MEASUREMENTS = join(FOLDER, "vendor", "wcp-gears.json");

export const INCH = 0.0254;
export const DIAMETRAL_PITCH = 20;
export const PRESSURE_ANGLE = 14.5;
const VENDOR_NAME = "West Coast Products";

/** Every gear on WCP's pages, as each lists it. Its title says its teeth, material, bore and variant. */
export const CATALOG: [string, string][] = [
    // https://wcproducts.com/products/splinexs-bore-gears
    ["WCP-1006", '8t Steel Spur Gear (20 DP, 10t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1007", '9t Steel Spur Gear (20 DP, 10t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1008", '10t Steel Spur Gear (20 DP, 12t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1009", '11t Steel Spur Gear (20 DP, 12t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1010", '12t Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1011", '12t Steel Spur Gear (20 DP, 14t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1012", '13t Steel Spur Gear (20 DP, 14t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1013", '14t Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1014", '14t Steel Spur Gear (20 DP, 16t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1015", '15t Steel Spur Gear (20 DP, 16t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1016", '16t Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1345", '8t x 1/2" Wide Steel Spur Gear (20 DP, 10t CD, 8mm SplineXS Bore)'],
    ["WCP-1346", '9t x 1/2" Wide Steel Spur Gear (20 DP, 10t CD, 8mm SplineXS Bore)'],
    ["WCP-1347", '10t x 1/2" Wide Steel Spur Gear (20 DP, 12t CD, 8mm SplineXS Bore)'],
    ["WCP-1348", '11t x 1/2" Wide Steel Spur Gear (20 DP, 12t CD, 8mm SplineXS Bore)'],
    ["WCP-1349", '12t x 1/2" Wide Steel Spur Gear (20 DP, 14t CD, 8mm SplineXS Bore)'],
    ["WCP-1350", '12t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1351", '13t x 1/2" Wide Steel Spur Gear (20 DP, 14t CD, 8mm SplineXS Bore)'],
    ["WCP-1352", '14t x 1/2" Wide Steel Spur Gear (20 DP, 16t CD, 8mm SplineXS Bore)'],
    ["WCP-1353", '14t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1382", '15t x 1/2" Wide Steel Spur Gear (20 DP, 16t CD, 8mm SplineXS Bore)'],
    ["WCP-1383", '16t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1384", '18t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1385", '20t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1386", '22t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1387", '24t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    // https://wcproducts.com/products/aluminum-3-8-hex-bore-gears
    ["WCP-0680", '14t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1718", '14t Aluminum Spur Gear (20 DP, 16t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0681", '16t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1720", '16t Aluminum Spur Gear (20 DP, 18t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0682", '18t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0683", '20t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0684", '22t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0685", '24t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0686", '26t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0687", '28t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0688", '30t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0689", '32t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0690", '34t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0691", '36t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0692", '38t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0693", '40t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0694", '42t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0695", '44t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0696", '46t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0114", '48t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0698", '50t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0699", '52t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    // https://wcproducts.com/products/aluminum-hex-bore-gears
    ...[18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74,
        76, 78, 80, 82, 84].map((teeth, i): [string, string] => [
        ["WCP-0700", "WCP-0701", "WCP-0702", "WCP-0703", "WCP-0704", "WCP-0705", "WCP-0706", "WCP-0707", "WCP-0708",
            "WCP-0709", "WCP-0710", "WCP-0711", "WCP-0712", "WCP-0713", "WCP-0714", "WCP-0188", "WCP-0715", "WCP-0716",
            "WCP-0717", "WCP-0718", "WCP-0719", "WCP-0720", "WCP-0721", "WCP-0722", "WCP-0171", "WCP-0723", "WCP-0172",
            "WCP-0724", "WCP-0725", "WCP-0726", "WCP-0727", "WCP-0728", "WCP-0729", "WCP-0730"][i]!,
        `${teeth}t Aluminum Spur Gear (20 DP, 1/2" Hex Bore)`
    ]),
    // https://wcproducts.com/products/aluminum-hex-bore-pocketed-gears: the part numbers are Web-Pocketed Gears.PDF's, and
    // the titles follow WCP's steel pocketed gears'
    ...(
        [
            [40, "WCP-0116"], [42, "WCP-0117"], [44, "WCP-0118"], [46, "WCP-0136"], [48, "WCP-0137"], [50, "WCP-0119"],
            [52, "WCP-0138"], [54, "WCP-0120"], [56, "WCP-0139"], [58, "WCP-0140"], [60, "WCP-0121"], [62, "WCP-0141"],
            [64, "WCP-0122"], [66, "WCP-0142"], [68, "WCP-0143"], [70, "WCP-0144"], [72, "WCP-0123"], [74, "WCP-0145"],
            [76, "WCP-0146"], [78, "WCP-0147"], [80, "WCP-0148"], [82, "WCP-0149"], [84, "WCP-0124"]
        ] as const
    ).map(([teeth, part]): [string, string] => [part, `${teeth}t Pocketed Aluminum Spur Gear (20 DP, 1/2" Hex Bore)`]),
    // https://wcproducts.com/products/steel-3-8-hex-bore-gears
    ["WCP-0731", '14t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1717", '14t Steel Spur Gear (20 DP, 16t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0732", '16t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1719", '16t Steel Spur Gear (20 DP, 18t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0432", '18t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0433", '20t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0434", '22t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0538", '24t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0539", '26t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0546", '28t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0547", '30t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0540", '32t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0548", '34t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0549", '36t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0550", '38t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0551", '40t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0541", '42t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    // https://wcproducts.com/products/steel-hex-bore-gears
    ["WCP-2705", '14t Steel Spur Gear (20 DP, 16t Center Distance, 1/2" Rounded Hex Bore)'],
    ["WCP-2706", '15t Steel Spur Gear (20 DP, 16t Center Distance, 1/2" Rounded Hex Bore)'],
    ["WCP-0290", '16t Steel Spur Gear (20 DP, 1/2" Rounded Hex Bore)'],
    ["WCP-0733", '18t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0734", '20t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0735", '22t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0736", '24t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0737", '26t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0738", '28t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0175", '36t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0176", '38t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ...(
        [
            [30, "WCP-0553"], [32, "WCP-0554"], [34, "WCP-0542"], [36, "WCP-0555"], [38, "WCP-0556"], [40, "WCP-0177"],
            [42, "WCP-0178"], [44, "WCP-0179"], [46, "WCP-0180"], [48, "WCP-0181"], [50, "WCP-0182"], [52, "WCP-0183"],
            [58, "WCP-0186"]
        ] as const
    ).map(([teeth, part]): [string, string] => [part, `${teeth}t Pocketed Steel Spur Gear (20 DP, 1/2" Hex Bore)`]),
    ...(
        [
            [52, "WCP-1143"], [54, "WCP-1144"], [56, "WCP-1145"], [58, "WCP-1146"], [60, "WCP-1147"], [62, "WCP-1148"],
            [64, "WCP-1149"], [66, "WCP-1430"], [68, "WCP-1431"], [70, "WCP-1432"], [72, "WCP-1433"], [74, "WCP-1434"],
            [76, "WCP-1435"], [78, "WCP-1436"], [80, "WCP-1437"], [82, "WCP-1438"], [84, "WCP-1439"]
        ] as const
    ).map(([teeth, part]): [string, string] => [
        part,
        `${teeth}t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2" Hex Bore)`
    ]),
    // https://wcproducts.com/collections/hxl/products/aluminum-hxl-bore-gears and .../steel-hxl-bore-gears: WCP-1936 to
    // WCP-1962, and WCP-1963 to WCP-1989, from 32T to 84T. Steel ones are pocketed from 46T and have MotionX holes from
    // 52T (Web-Steel HXL Bore Gears.pdf), though their titles don't say so
    ...(["Aluminum", "Steel"] as const).flatMap((material, set) =>
        Array.from({ length: 27 }, (_, i): [string, string] => [
            `WCP-${1936 + 27 * set + i}`,
            `${32 + 2 * i}t ${material} Spur Gear (20 DP, HXL Bore)`
        ])
    )
];

export const GearVendor = new Enum("GearVendor", ["WCP"], { WCP: "WCP" });
export const GearBore = new Enum("GearBore", ["SPLINE_XS", "HEX_3_8", "HEX_1_2", "HXL"], {
    SPLINE_XS: "SplineXS",
    HEX_3_8: "3/8 in hex",
    HEX_1_2: "1/2 in hex",
    HXL: "HXL"
});
export const GearMaterial = new Enum("GearMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });

/** What a catalog title says of a gear. */
export interface Listing {
    partNumber: string;
    title: string;
    teeth: number;
    bore: string;
    material: string;
    // The teeth of the gear whose center distance it meshes at
    centerDistance?: number;
    pocketed: boolean;
    motionX: boolean;
    rounded: boolean;
    wide: boolean;
}

export function readListing(partNumber: string, title: string): Listing {
    const teeth = /^(\d+)t /.exec(title);
    const material = /\b(Aluminum|Steel)\b/.exec(title);
    if (teeth === null || material === null) throw new Error(`Can't read ${title}`);
    const centerDistance = /(\d+)t (?:Center Distance|CD)/.exec(title);
    return {
        partNumber,
        title,
        teeth: Number(teeth[1]),
        bore: title.includes("SplineXS")
            ? "SPLINE_XS"
            : title.includes("HXL")
              ? "HXL"
              : title.includes('3/8" Hex')
                ? "HEX_3_8"
                : "HEX_1_2",
        material: material[1]!.toUpperCase(),
        ...(centerDistance ? { centerDistance: Number(centerDistance[1]) } : {}),
        pocketed: title.includes("Pocketed"),
        motionX: title.includes("MotionX"),
        rounded: title.includes("Rounded Hex"),
        wide: title.includes('1/2" Wide')
    };
}

export const LISTINGS = CATALOG.map(([partNumber, title]) => readListing(partNumber, title));

/** A listing's Teeth option: its teeth, material and variant, as `T14_STEEL_CD16_ROUNDED` and `14T Steel (16T CD, Rounded Hex)`. */
export function teethOption(listing: Listing): [string, string] {
    const variants: [string, string][] = [];
    if (listing.centerDistance !== undefined) variants.push([`CD${listing.centerDistance}`, `${listing.centerDistance}T CD`]);
    if (listing.pocketed) variants.push(["POCKETED", "Pocketed"]);
    if (listing.motionX) variants.push(["MOTION_X", "MotionX"]);
    if (listing.rounded) variants.push(["ROUNDED", "Rounded Hex"]);
    if (listing.wide) variants.push(["WIDE", "1/2 in Wide"]);
    const id = [`T${listing.teeth}`, listing.material, ...variants.map(([id]) => id)].join("_");
    const name = `${listing.teeth}T ${GearMaterial.names![listing.material]}` + (variants.length ? ` (${variants.map(([, name]) => name).join(", ")})` : "");
    return [id, name];
}

const teethOptions = new Map<string, [string, string, number, string]>();
for (const listing of LISTINGS) {
    const [id, name] = teethOption(listing);
    teethOptions.set(id, [id, name, listing.teeth, listing.material]);
}
const sortedTeeth = [...teethOptions.values()].sort(
    (a, b) => a[2] - b[2] || a[3].localeCompare(b[3]) || a[0].length - b[0].length || a[0].localeCompare(b[0])
);
export const GearTeeth = new Enum(
    "GearTeeth",
    sortedTeeth.map(([id]) => id),
    Object.fromEntries(sortedTeeth.map(([id, name]) => [id, name]))
);

// Measuring

/** A gear's shape, in inches and degrees, as its STEP file has it, centered on the origin along Z. */
export interface Measured {
    teeth: number;
    tipRadius: number;
    rootRadius: number;
    // How far its flanks are offset along their normals from a standard tooth's (half the circular pitch thick on the
    // pitch circle): less backlash, and more for a gear thickened to mesh at a wider center distance
    flankOffset: number;
    // A tooth's center, in [0, 360 / teeth)
    toothAngle: number;
    faceWidth: number;
    hubDiameter?: number;
    hubLength?: number;
    bore: { shape: "hex" | "splineXs"; across?: number; roundedDiameter?: number; angle?: number };
    // A slot from the axis out to `outerRadius`, `depth` into the top or bottom end: the hub's, or a face's
    notch?: { angle: number; top: boolean; depth: number; outerRadius: number };
    // Between its walls; a one-sided pocket opens up or down, its web on the other end
    pocket?: { sides: 1 | 2; web: number; opensUp?: boolean; innerDiameter: number; outerDiameter: number; fillet: number };
    // MotionX holes, each a loop of entities: [x, y] points of a line, arc (start, middle, end) or spline
    holes?: { line?: number[][]; arc?: number[][]; spline?: number[][] }[][];
    // Engraved text: where each run of letters is, on which face
    // `logo` where it's WCP's spaced out logo, split by the gap after its W
    text: { angle: number; radius: number; height: number; letters: number; z: number; logo?: boolean }[];
}

const round4 = (value: number): number => pyRound(value, 4);
const round2 = (value: number): number => pyRound(value, 2);
const degrees = (radians: number): number => (((radians * 180) / Math.PI) % 360 + 360) % 360;

interface Face {
    id: number;
    instance: Instance;
    type: string;
    normal: number[];
    origin: number[];
    radius: number;
    minor: number;
    vertices: number[][];
}

/** A STEP file's gear of `teeth`, measured (see `Measured`). */
export function measure(step: StepFile, teeth: number): Measured {
    // `StepFile`'s loop and edge readers
    const reader = step as unknown as {
        outerLoop(id: number, face: Instance): Instance;
        edge(ref: Ref, tolerance: number): Entity;
    };
    const faces: Face[] = [];
    for (const [id, instances] of step.entities) {
        const instance = instances[0]!;
        if (instance.type !== "ADVANCED_FACE") continue;
        const surface = step.get(instance.args[2]!);
        const face: Face = { id, instance, type: surface.type, normal: [], origin: [], radius: 0, minor: 0, vertices: [] };
        if (["PLANE", "CYLINDRICAL_SURFACE", "TOROIDAL_SURFACE"].includes(surface.type)) {
            const placement = step.get(surface.args[1]!);
            face.normal = step.direction(placement.args[2]!);
            face.origin = step.point(placement.args[1]!);
            if (surface.type !== "PLANE") face.radius = (surface.args[2] as number) * step.inchesPerUnit;
            if (surface.type === "TOROIDAL_SURFACE") face.minor = (surface.args[3] as number) * step.inchesPerUnit;
        }
        for (const bound of instance.args[1] as Ref[]) {
            const loop = step.get(step.get(bound).args[1]!);
            if (loop.type !== "EDGE_LOOP") continue;
            for (const oriented of loop.args[1] as Ref[]) {
                const edge = step.get(step.get(oriented).args[3]!);
                face.vertices.push(step.point(edge.args[1]!), step.point(edge.args[2]!));
            }
        }
        faces.push(face);
    }
    const radial = (v: readonly number[]): number => Math.hypot(v[0]!, v[1]!);
    const reach = (face: Face): number => Math.max(...face.vertices.map(radial));
    const alongZ = (face: Face): boolean => face.normal.length > 0 && Math.abs(Math.abs(face.normal[2]!) - 1) < 1e-6;
    const onAxis = (face: Face): boolean => alongZ(face) && radial(face.origin) < 1e-4;
    const planes = faces.filter((face) => face.type === "PLANE" && alongZ(face));
    const sides = faces.filter((face) => face.type === "PLANE" && Math.abs(face.normal[2]!) < 1e-6);
    const cylinders = faces.filter((face) => face.type === "CYLINDRICAL_SURFACE" && onAxis(face));
    const z = (face: Face): number => face.origin[2]!;
    const distance = (face: Face): number => Math.abs(face.normal[0]! * face.origin[0]! + face.normal[1]! * face.origin[1]!);

    // Teeth: their faces are the planes reaching furthest out
    const outmost = Math.max(...planes.map(reach));
    const toothFaces = planes.filter((face) => reach(face) > outmost - 0.05);
    const half = Math.max(...toothFaces.map((face) => Math.abs(z(face))));
    const top = Math.max(...planes.map((face) => Math.abs(z(face))));
    const length = (point: Point): number => Math.hypot(point.x, point.y);
    // The teeth's outline: the end whose outer loop keeps furthest from the axis, as a notch can join an end's to its bore
    const outlines = toothFaces
        .filter((face) => Math.abs(Math.abs(z(face)) - half) < 1e-4)
        .map((face) => {
            const outline: [Point, Point][] = [];
            for (const ref of reader.outerLoop(face.id, face.instance).args[1] as Ref[]) {
                const points = densePoints(reader.edge(ref, 1e-5));
                for (let i = 0; i + 1 < points.length; i++) outline.push([points[i]!, points[i + 1]!]);
            }
            return outline;
        });
    const nearest = (outline: [Point, Point][]): number => Math.min(...outline.map(([point]) => length(point)));
    const segments = outlines.reduce((a, b) => (nearest(b) > nearest(a) ? b : a));
    const tipRadius = Math.max(...segments.map(([point]) => length(point)));
    const rootRadius = Math.min(...segments.map(([point]) => length(point)));
    const pitchRadius = teeth / DIAMETRAL_PITCH / 2;
    const tips = segments.filter(([point]) => length(point) > tipRadius - 0.001).map(([point]) => Math.atan2(point.y, point.x));
    const crossings: number[] = [];
    for (const [a, b] of segments) {
        const [ra, rb] = [length(a), length(b)];
        if ((ra - pitchRadius) * (rb - pitchRadius) < 0) {
            const t = (pitchRadius - ra) / (rb - ra);
            crossings.push(Math.atan2(a.y + t * (b.y - a.y), a.x + t * (b.x - a.x)));
        }
    }
    crossings.sort((a, b) => a - b);
    const spans: [number, number][] = [];
    crossings.forEach((start, i) => {
        const stop = i + 1 < crossings.length ? crossings[i + 1]! : crossings[0]! + 2 * Math.PI;
        const holdsTip = tips.some((tip) => {
            while (tip < start) tip += 2 * Math.PI;
            return tip < stop;
        });
        if (holdsTip) spans.push([start, stop]);
    });
    const thickness = spans.reduce((sum, [a, b]) => sum + (b - a) * pitchRadius, 0) / spans.length;
    // A normal offset turns an involute about its base circle, thickening the tooth twice it over cos α on the pitch circle
    const flankOffset = ((thickness - Math.PI / (2 * DIAMETRAL_PITCH)) / 2) * Math.cos((PRESSURE_ANGLE * Math.PI) / 180);
    const centers = spans.map(([a, b]) => degrees((a + b) / 2) % (360 / teeth)).sort((a, b) => a - b);

    // Hub: the largest cylinder reaching its ends
    const hubFaces = cylinders.filter((face) => face.vertices.some((v) => Math.abs(Math.abs(v[2]!) - top) < 2e-3));
    const hubRadius = hubFaces.length ? Math.max(...hubFaces.map((face) => face.radius)) : undefined;
    const hasHub = hubRadius !== undefined && top > half + 0.005;

    // Bore: a hex's flats run most of the way through (a notch in a face cuts one short), six at one distance, the nearest
    // such (MotionX slots' sides are planes through it too, further out)
    const throughPlanes = new Map<number, Map<string, Face>>();
    for (const face of sides) {
        const zs = face.vertices.map((v) => v[2]!);
        if (Math.max(...zs) - Math.min(...zs) <= top || distance(face) < 0.1 || distance(face) > rootRadius - 0.05) continue;
        const at = round2(distance(face));
        if (!throughPlanes.has(at)) throughPlanes.set(at, new Map());
        throughPlanes.get(at)!.set(face.normal.map((n) => n.toFixed(3)).join(), face);
    }
    const flats = [...[...throughPlanes].sort(([a], [b]) => a - b).find(([, byNormal]) => byNormal.size === 6)?.[1].values() ?? []];
    let bore: Measured["bore"] = { shape: "splineXs" };
    if (flats.length === 6) {
        const across = (2 * flats.reduce((sum, face) => sum + distance(face), 0)) / 6;
        const flat = degrees(Math.atan2(flats[0]!.normal[1]!, flats[0]!.normal[0]!)) % 60;
        const rounded = cylinders.find((face) => face.radius > across / 2 + 0.005 && face.radius < across / Math.sqrt(3) - 0.002);
        bore = {
            shape: "hex",
            across: round4(across),
            ...(rounded ? { roundedDiameter: round4(2 * rounded.radius) } : {}),
            // A corner's angle: 30 degrees from a flat's normal
            angle: round2((flat + 30) % 60)
        };
    }

    // Notch: a slot 1/16 in. wide, out from the bore, a little way into an end (letters' sides are far shallower)
    const notchFaces = sides.filter((face) => {
        const zs = face.vertices.map((v) => v[2]!);
        return Math.abs(distance(face) - 0.03125) < 0.001 && Math.max(...zs) - Math.min(...zs) > 0.01 && Math.max(...zs.map(Math.abs)) > top - 1e-3;
    });
    let notch: Measured["notch"];
    if (notchFaces.length) {
        const vertices = notchFaces.flatMap((face) => face.vertices);
        const x = vertices.reduce((sum, v) => sum + v[0]!, 0);
        const y = vertices.reduce((sum, v) => sum + v[1]!, 0);
        const zs = vertices.map((v) => Math.abs(v[2]!));
        notch = {
            angle: round2(degrees(Math.atan2(y, x))),
            top: vertices.some((v) => v[2]! > 0 && Math.abs(v[2]! - top) < 1e-3),
            depth: round4(Math.max(...zs) - Math.min(...zs)),
            outerRadius: round4(Math.max(...vertices.map(radial)))
        };
    }

    // Pocket: filleted all round, so its fillets are tori, between its walls
    const tori = faces.filter((face) => face.type === "TOROIDAL_SURFACE");
    let pocket: Measured["pocket"];
    if (tori.length) {
        // The web's faces reach past the fillets' centers, where a notch's floor doesn't
        const centers = Math.min(...tori.map((face) => face.radius));
        const webs = [...new Set(planes.filter((face) => reach(face) > centers).map((face) => round4(z(face))))].filter(
            (level) => Math.abs(level) < half - 0.01
        );
        const fillet = tori[0]!.minor;
        const twoSided = webs.length === 2 && Math.abs(webs[0]! + webs[1]!) < 1e-3;
        // A one-sided pocket's web is on the end it doesn't open from
        const web = webs.reduce((a, b) => (Math.abs(a) > Math.abs(b) ? a : b));
        pocket = {
            sides: twoSided ? 2 : 1,
            web: round4(twoSided ? 2 * Math.abs(webs[0]!) : half - Math.abs(web)),
            ...(twoSided ? {} : { opensUp: web < 0 }),
            innerDiameter: round4(2 * (Math.min(...tori.map((face) => face.radius)) - fillet)),
            outerDiameter: round4(2 * (Math.max(...tori.map((face) => face.radius)) + fillet)),
            fillet: round4(fillet)
        };
    }

    // MotionX: holes through the web, off the axis, seen in whichever end the web's on
    let holes: Measured["holes"];
    if (faces.some((face) => face.type === "CYLINDRICAL_SURFACE" && alongZ(face) && radial(face.origin) > 0.5 && face.radius > 0.07)) {
        const ends = planes.filter((face) => Math.abs(Math.abs(z(face)) - half) < 1e-4).sort((a, b) => reach(b) - reach(a));
        for (const face of ends) {
            const outer = reader.outerLoop(face.id, face.instance);
            const found: NonNullable<Measured["holes"]> = [];
            for (const bound of face.instance.args[1] as Ref[]) {
                const loop = step.get(step.get(bound).args[1]!);
                if (loop === outer || loop.type !== "EDGE_LOOP") continue;
                const entities = (loop.args[1] as Ref[]).map((ref) => reader.edge(ref, 1e-4));
                // Not the bore's (a notch can join it to the face), out past its corners
                const boreReach = bore.across === undefined ? 0.2 : bore.across / Math.sqrt(3);
                if (Math.min(...entities.flatMap((entity) => densePoints(entity).map(length))) < boreReach + 0.02) continue;
                // A #10 hole's round (0.098 in.), where the bore's corners and the engraved letters' curves are smaller
                if (!entities.some((entity) => entity instanceof Arc && arcRadius(entity) > 0.09 && arcRadius(entity) < 0.2)) continue;
                const xy = (point: Point): number[] => [round4(point.x), round4(point.y)];
                found.push(
                    entities.map((entity) =>
                        entity instanceof Line
                            ? { line: [xy(entity.start), xy(entity.end)] }
                            : entity instanceof Arc
                              ? { arc: [xy(entity.start), xy(entity.mid), xy(entity.end)] }
                              : { spline: (entity as FitSpline).points.map(xy) }
                    )
                );
            }
            if (found.length > (holes?.length ?? 0)) holes = found;
        }
    }

    // Text: letters engraved a little into an end, each a face; a run of them is split where they're far apart
    const letters = planes.filter((face) =>
        [half, -half, top, -top].some((level) => Math.abs(z(face) - level) < 0.004 && Math.abs(z(face) - level) > 1e-5)
    );
    const text: Measured["text"] = [];
    const logos = new Set<unknown>();
    for (const level of new Set(letters.map((face) => round4(z(face))))) {
        const each = letters
            .filter((face) => round4(z(face)) === level)
            .map((face) => {
                const x = face.vertices.reduce((sum, v) => sum + v[0]!, 0) / face.vertices.length;
                const y = face.vertices.reduce((sum, v) => sum + v[1]!, 0) / face.vertices.length;
                const radii = face.vertices.map(radial);
                return { angle: Math.atan2(y, x), radius: Math.hypot(x, y), inner: Math.min(...radii), outer: Math.max(...radii) };
            })
            .sort((a, b) => a.angle - b.angle);
        const gapBefore = (i: number): number =>
            ((each[i]!.angle - each[(i + each.length - 1) % each.length]!.angle + 4 * Math.PI) % (2 * Math.PI) || 2 * Math.PI) *
            each[i]!.radius;
        let start = 0;
        each.forEach((_, i) => {
            if (gapBefore(i) > gapBefore(start)) start = i;
        });
        const runs: (typeof each)[] = [[]];
        for (let k = 0; k < each.length; k++) {
            const i = (start + k) % each.length;
            const run = runs[runs.length - 1]!;
            const height = run.length ? Math.max(...run.map((l) => l.outer)) - Math.min(...run.map((l) => l.inner)) : 0;
            if (run.length && gapBefore(i) > 1.6 * height) runs.push([]);
            runs[runs.length - 1]!.push(each[i]!);
        }
        // WCP's W is wide, so the gap after it splits its logo: join a letter and two beside it back up
        for (let i = 0; i + 1 < runs.length; i++) {
            const [a, b] = [runs[i]!, runs[i + 1]!];
            const apart = ((b[0]!.angle - a[a.length - 1]!.angle + 4 * Math.PI) % (2 * Math.PI)) * a[0]!.radius;
            if (a.length + b.length === 3 && Math.min(a.length, b.length) === 1 && apart < 0.2 + 3 * (a[0]!.outer - a[0]!.inner)) {
                runs.splice(i, 2, [...a, ...b]);
                logos.add(runs[i]!);
            }
        }
        for (const run of runs) {
            const sin = run.reduce((sum, letter) => sum + Math.sin(letter.angle), 0);
            const cos = run.reduce((sum, letter) => sum + Math.cos(letter.angle), 0);
            const inner = Math.min(...run.map((letter) => letter.inner));
            const outer = Math.max(...run.map((letter) => letter.outer));
            // A letter's height, across the circle: the run's is more, as it curves round
            const heights = run.map((letter) => letter.outer - letter.inner).sort((a, b) => a - b);
            text.push({
                angle: round2(degrees(Math.atan2(sin, cos))),
                radius: round4((inner + outer) / 2),
                height: round4(heights[Math.floor(heights.length / 2)]!),
                letters: run.length,
                z: round4(level),
                ...(logos.has(run) ? { logo: true } : {})
            });
        }
    }
    text.sort((a, b) => a.z - b.z || a.angle - b.angle);

    return {
        teeth,
        tipRadius: round4(tipRadius),
        rootRadius: round4(rootRadius),
        flankOffset: round4(flankOffset),
        toothAngle: round2(centers[Math.floor(centers.length / 2)]!),
        faceWidth: round4(2 * half),
        ...(hasHub ? { hubDiameter: round4(2 * hubRadius), hubLength: round4(2 * top) } : {}),
        bore,
        ...(notch ? { notch } : {}),
        ...(pocket ? { pocket } : {}),
        ...(holes ? { holes } : {}),
        text
    };
}

/** The center of the circle through an arc's points. */
function arcCenter({ start: a, mid: b, end: c }: Arc): Point {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    const square = (p: Point): number => p.x * p.x + p.y * p.y;
    return new Point(
        (square(a) * (b.y - c.y) + square(b) * (c.y - a.y) + square(c) * (a.y - b.y)) / d,
        (square(a) * (c.x - b.x) + square(b) * (a.x - c.x) + square(c) * (b.x - a.x)) / d
    );
}

function arcRadius(arc: Arc): number {
    const center = arcCenter(arc);
    return Math.hypot(arc.start.x - center.x, arc.start.y - center.y);
}

/** Points along an edge, close enough to measure it by. */
function densePoints(entity: Entity): Point[] {
    if (entity instanceof Line) return [entity.start, entity.end];
    if (entity instanceof FitSpline) return [...entity.points];
    if (!(entity instanceof Arc)) return [];
    const { start: a, mid: b, end: c } = entity;
    const center = arcCenter(entity);
    const radius = arcRadius(entity);
    const angle = (p: Point): number => Math.atan2(p.y - center.y, p.x - center.x);
    const from = angle(a);
    const turn = (p: Point): number => (((angle(p) - from) % (2 * Math.PI)) + 4 * Math.PI) % (2 * Math.PI);
    let sweep = turn(c);
    if (turn(b) > sweep) sweep -= 2 * Math.PI;
    return Array.from({ length: 41 }, (_, i) => {
        const t = from + (sweep * i) / 40;
        return new Point(center.x + radius * Math.cos(t), center.y + radius * Math.sin(t));
    });
}

const command = scriptArguments(import.meta.url);
if (command?.[0] === "measure") {
    const files = definitionFiles();
    const measured: Record<string, Measured> = {};
    for (const listing of LISTINGS) {
        const partNumber = listing.partNumber;
        measured[partNumber] = measure(StepFile.read(files, join(command[1]!, `${partNumber}.step`)), listing.teeth);
        console.log(partNumber);
    }
    const { writeFileSync } = await import("node:fs");
    writeFileSync(MEASUREMENTS, jsonDumps(measured, 1) + "\n");
    process.exit();
}

export const MEASURED = JSON.parse(definitionFiles().readText(MEASUREMENTS)) as Record<string, Measured>;

// What WCP engraves

/**
 * The text of each run of letters WCP engraves on a gear, told apart by how many letters it has: its teeth (`14T`), the
 * center distance it meshes at (`16T-CD`: a standard gear's is its own), its pitch alone (`20DP`) or with its teeth
 * (`24T - 20DP`), and WCP's logo, which is on the back of a gear with its teeth on the front, or beside its teeth and
 * pitch. Where the logo and the teeth are both on one face, the teeth are beside the pitch.
 */
export function engravingText(listing: Listing, run: Measured["text"][number], runs: Measured["text"]): string {
    const apart = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);
    switch (run.letters) {
        case 3: {
            if (run.logo || run.z < 0 || runs.some((other) => other.letters === 8)) return "WCP";
            const pitch = runs.find((other) => other.letters === 4 && other.z === run.z);
            const rival = runs.find((other) => other !== run && other.letters === 3 && other.z === run.z && !other.logo);
            if (pitch && rival && apart(rival.angle, pitch.angle) < apart(run.angle, pitch.angle)) return "WCP";
            return `${listing.teeth}T`;
        }
        case 4:
            return "20DP";
        case 6:
            return `${listing.centerDistance ?? listing.teeth}T-CD`;
        case 8:
            return listing.rounded ? `${listing.teeth}T-20DP` : `${listing.teeth}T - 20DP`;
    }
    throw new Error(`Can't tell what ${listing.partNumber}'s ${run.letters} letters at ${run.angle} degrees say`);
}

// The table

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A gear: what WCP lists, and what its STEP file measures. */
export class Gear {
    constructor(
        readonly listing: Listing,
        readonly measured: Measured
    ) {}

    get key(): Key {
        return ["WCP", this.listing.bore, teethOption(this.listing)[0]];
    }

    get name(): string {
        return this.listing.title;
    }

    get material(): string {
        return this.listing.material === "ALUMINUM" ? "Aluminum - 7075" : "Steel";
    }

    get pitchDiameter(): number {
        return this.listing.teeth / DIAMETRAL_PITCH;
    }
}

export const GEAR_LIST = LISTINGS.map((listing) => {
    const measured = MEASURED[listing.partNumber];
    if (measured === undefined) throw new Error(`${listing.partNumber} isn't measured: run gearTables.ts measure`);
    return new Gear(listing, measured);
});

export const GEARS = new KeyMap<Key, Gear>(keyOf, GEAR_LIST.map((gear): [Key, Gear] => [gear.key, gear]));
if (GEARS.size !== GEAR_LIST.length) throw new Error("Two gears have the same options");

/** The MotionX holes each gear has, one profile for those cut alike, named for the first gear with it. */
export const MOTION_X = new Map<string, { name: string; holes: NonNullable<Measured["holes"]> }>();
for (const gear of GEAR_LIST) {
    const holes = gear.measured.holes;
    if (holes === undefined) continue;
    const text = JSON.stringify(holes);
    if (!MOTION_X.has(text)) MOTION_X.set(text, { name: gear.listing.partNumber, holes });
}

function motionXName(gear: Gear): string | undefined {
    return gear.measured.holes && MOTION_X.get(JSON.stringify(gear.measured.holes))!.name;
}

function holeEntities(holes: NonNullable<Measured["holes"]>): Entity[] {
    const point = ([x, y]: number[]): Point => new Point(x!, y!);
    return holes.flat().map((entity) =>
        entity.line
            ? new Line(point(entity.line[0]!), point(entity.line[1]!))
            : entity.arc
              ? new Arc(point(entity.arc[0]!), point(entity.arc[1]!), point(entity.arc[2]!))
              : new FitSpline(entity.spline!.map(point))
    );
}

/** One configuration of the studio: its inputs' options, and the gear it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly gear: Gear
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.gear.name,
            vendor: VENDOR_NAME,
            partNumber: this.gear.listing.partNumber,
            material: this.gear.material
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "bore", "teeth"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", GearVendor],
    bore: ["Bore", GearBore],
    teeth: ["Teeth", GearTeeth]
};
// The most used: WCP's 20T steel gear on 1/2 in. hex (WCP-0734)
export const DEFAULTS = ["WCP", "HEX_1_2", "T20_STEEL"];

export const TABLE = new LookupTable(COLUMNS, GEARS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    gear: new ConfiguredStudio({
        name: "gear",
        feature: "libraryGear",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Gear",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    gear: new KeyMap(
        keyOf,
        GEARS.items().map(([key, gear]): [Key, Record_] => [key, new Record_(TABLE.shown(key), gear)])
    )
};

// Where the studio was last released: `fs release gears` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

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

const angle = (value: number): string => `${number(value)} * degree`;

/** A gear's sizes and properties, as gears.fs reads them. */
export function gearFields(gear: Gear): string {
    const m = gear.measured;
    const bore: Record<string, string> = { angle: angle(m.bore.angle ?? 0) };
    if (m.bore.across !== undefined) bore.across = inch(m.bore.across);
    if (m.bore.roundedDiameter !== undefined) bore.roundedDiameter = inch(m.bore.roundedDiameter);
    const text = m.text.map((run) =>
        fields({
            text: string(engravingText(gear.listing, run, m.text)),
            angle: angle(run.angle),
            radius: inch(run.radius),
            height: inch(run.height),
            z: inch(run.z),
            top: String(run.z > 0)
        })
    );
    const motionX = motionXName(gear);
    return fields({
        name: string(gear.name),
        vendor: string(VENDOR_NAME),
        partNumber: string(gear.listing.partNumber),
        material: GearMaterial.get(gear.listing.material),
        teeth: number(m.teeth),
        tipRadius: inch(m.tipRadius),
        rootRadius: inch(m.rootRadius),
        flankOffset: inch(m.flankOffset),
        toothAngle: angle(m.toothAngle),
        faceWidth: inch(m.faceWidth),
        ...(m.hubLength !== undefined ? { hubDiameter: inch(m.hubDiameter!), hubLength: inch(m.hubLength) } : {}),
        bore: fields(bore),
        ...(m.notch
            ? {
                  notch: fields({
                      angle: angle(m.notch.angle),
                      top: String(m.notch.top),
                      depth: inch(m.notch.depth),
                      outerRadius: inch(m.notch.outerRadius)
                  })
              }
            : {}),
        ...(m.pocket
            ? {
                  pocket: fields({
                      sides: number(m.pocket.sides),
                      ...(m.pocket.opensUp !== undefined ? { opensUp: String(m.pocket.opensUp) } : {}),
                      innerDiameter: inch(m.pocket.innerDiameter),
                      web: inch(m.pocket.web),
                      outerDiameter: inch(m.pocket.outerDiameter),
                      fillet: inch(m.pocket.fillet)
                  })
              }
            : {}),
        ...(motionX ? { motionX: string(motionX) } : {}),
        text: text.length ? `[${text.join(", ")}]` : "[]"
    });
}

export const CONTENTS = [
    new Import("core/sketchData.fs"),
    GearVendor,
    GearBore,
    GearTeeth,
    GearMaterial,
    new SketchMap(
        "MOTION_X_HOLES",
        [...MOTION_X.values()].map(({ name, holes }): [string, Profile] => [string(name), new Profile(holeEntities(holes))])
    ),
    new Code(
        "/** What WCP makes, by vendor, bore and teeth: each gear's sizes and properties, from its STEP file (see" +
            " gearTables.ts). */\nexport const GEARS = " +
            nested(
                GEARS.items().map(([key, gear]): [Key, string] => [key, gearFields(gear)]),
                [GearVendor, GearBore, GearTeeth]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/gears/gearTables.ts",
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
        vendors: GearVendor.values.map((id) => ({ id, name: GearVendor.names![id] })),
        gears: GEAR_LIST.map((gear) => ({
            vendor: "WCP",
            bore: gear.listing.bore,
            teeth: teethOption(gear.listing)[0],
            material: gear.listing.material,
            toothCount: gear.listing.teeth,
            diametralPitch: DIAMETRAL_PITCH,
            pitchDiameter: pyRound(gear.pitchDiameter * INCH, 9),
            ...(gear.listing.centerDistance !== undefined ? { centerDistanceTeeth: gear.listing.centerDistance } : {}),
            width: pyRound(Math.max(gear.measured.faceWidth, gear.measured.hubLength ?? 0) * INCH, 9),
            partNumber: gear.listing.partNumber
        }))
    };
}

export const EXPORTS = { "gears.gen.json": jsonDumps(manifest(), 2) + "\n" };
