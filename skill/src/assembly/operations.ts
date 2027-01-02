import { geometryModel } from "../../../fs/src/eval/geometry.ts";
import {
    type Evaluator,
    FSError,
    toPython
} from "../../../fs/src/eval/index.ts";
import type { Solids } from "../../../fs/src/eval/solids.ts";
import { PartsError } from "../library.ts";
import { norm, sub, unit, type Vec3 } from "./frames.ts";
import { across, type RopeLay, startOf } from "./rope-path.ts";

/** The FeatureScript these call, from the repo root. */
export const OPERATIONS = "featurescripts/operations/robotOperations.fs";

export type Point = [number, number];

export type WireKind = "power" | "battery" | "can" | "ethernet";

/** A cable, in millimeters: each conductor's colors as RGB, side by side `spacing` apart. */
export interface Wire {
    name: string;
    gauge?: string;
    conductor: number;
    spacing: number;
    bend: number;
    gramsPerMm: number;
    colors: [number, number, number][];
}

type Vec = [number, number, number];

/** Where a wire is, and which way it goes. */
export interface Pose {
    at: Vec;
    along: Vec;
}

export interface RouteMount {
    at: Vec;
    /** Either way along it. */
    run: Vec;
    halfWidth: number;
}

export interface WireRoute {
    length: number;
    legs: Vec[][];
    /** Each leg that doesn't fit, by its index: 0 from the start to the first mount. */
    problems: { leg: number; reason: "OVERLAP" | "LOOPS" | "UNSOLVED" }[];
}

export type BeltSize =
    | "2mm GT2"
    | "3mm GT2"
    | "3mm HTD"
    | "5mm HTD"
    | "RT25"
    | "#25"
    | "#35";

const BELT_TYPES: Partial<Record<BeltSize, string>> = {
    "2mm GT2": "_2_MM_GT2",
    "3mm GT2": "_3_MM_GT2",
    "3mm HTD": "_3_MM_HTD",
    "5mm HTD": "_5_MM_HTD",
    RT25: "RT25"
};
/** Chain's pitch and half its plates' height, in millimeters. */
const CHAINS: Partial<Record<BeltSize, { pitch: number; half: number }>> = {
    "#25": { pitch: 6.35, half: 3 },
    "#35": { pitch: 9.525, half: 4.5 }
};

/** In millimeters. */
export interface Band {
    pitch: number;
    inside: number;
    outside: number;
}

export interface Pulley {
    center: Point;
    radius: number;
    /** How far above the run's plane a cable's end is there. */
    height?: number;
}

export interface Gear {
    moduleMm: number;
    teeth: number;
    pressureAngle: number;
    thicknessMm: number;
    /** How far its teeth slant, in degrees: up counterclockwise when positive. */
    helix?: number;
    bore?: { isHex: boolean; acrossMm: number };
    holes: { center: Point; diameterMm: number }[];
    adapter?: string;
}

type GearTeeth = Pick<
    Gear,
    "moduleMm" | "teeth" | "pressureAngle" | "thicknessMm" | "helix"
>;

/** A pulley to print, which Robot pulley builds. */
export interface PrintedPulley {
    belt: string;
    /** In millimeters. An RT25 belt has only one. */
    beltWidthMm?: number;
    teeth: number;
    /** Without, it has none. */
    flanges?: "small" | "medium" | "large";
    bore?: { isHex: boolean; acrossMm: number };
    adapter?: string;
}

/** One layer of a printed hub: a pulley, a gear or a plain round, all in millimeters. */
export type HubLayer =
    | Pick<PrintedPulley, "belt" | "beltWidthMm" | "teeth" | "flanges">
    | GearTeeth
    | { acrossMm: number; lengthMm: number };

/** Layers printed as one part, from the bottom up. */
export interface Hub {
    layers: HubLayer[];
    bore?: { isHex: boolean; acrossMm: number };
    /** For a bearing in each end. */
    seats?: { acrossMm: number; depthMm: number };
}

/** A metal insert for prints, which Robot print adapter cuts pockets for. */
export interface PrintAdapter {
    vendor: string;
    partNumber: string;
    url?: string;
    /** How far into a print it goes, in millimeters. */
    pocket: number;
}

/** Tube, shaft or nut strip sold by the length, which Robot frame, Robot shaft or Robot nut strip builds. */
export interface Stock {
    kind: "tube" | "shaft" | "nutStrip";
    name: string;
    vendor: string;
    partNumber: string;
    url: string;
    /** How long it's sold, in millimeters. */
    lengthMm: number;
    material: string;
    color: string;
    /** The choices naming it in its feature's table. */
    path: Record<string, string>;
    tube?: TubeStock;
    /** What its holes are tapped for: `#10-32`. */
    thread?: string;
}

/** Tube's and nut strip's own, in millimeters: the size across Y and Z, as an assembly's tubes are. */
interface TubeStock {
    size: Point;
    /** Without, it's solid. */
    wall?: number;
    holeDiameter: number;
    /** From where it's cut to its first hole, as it's sold. */
    firstHole: number;
    /** Each row of holes along it, by how far across its face they are. */
    rows: { face: "y" | "z"; across: number; start: number; pitch: number }[];
}

/** Those of a feature's lookup table an assembly uses, in millimeters. */
interface Sold {
    threadName?: string;
    partName: string;
    vendor: string;
    material?: { name: string };
    appearance: { red: number; green: number; blue: number };
    stock: { length: number; partNumber: string; url: string }[];
    factoryHole?: unknown;
    width: number;
    height: number;
    wallX?: number;
    open?: boolean;
    angle?: boolean;
    holeDiameter: number;
    tieStart: number;
    xRows?: SoldRow[];
    yRows?: SoldRow[];
}

interface SoldRow {
    start: number;
    pitch: number;
    shapes: {
        along: number;
        offset: number;
        diameter?: number;
        slot?: number;
        maxSpline?: boolean;
    }[];
}

/** Where a chain is pinned to each end of an inline tensioner, in millimeters. */
export interface ChainJoint {
    from: Point;
    to: Point;
    /** A pin's radius. */
    pin: number;
    /** How thick the tab on it is. */
    tab: number;
}

/** What cuts a plate, all in millimeters. */
export interface Lightening {
    /** The outline counterclockwise, then each cutout clockwise. */
    loops: Point[][];
    holes: { center: Point; radius: number }[];
    wall: number;
    rib: number;
    spacing: number;
    corner: number;
}

/** How loosely a part goes in a hole, as FeatureScript's Fit names it. */
export type HoleFit = "FREE" | "CLOSE" | "NONE";

/** A length of belt a vendor sells. */
export interface SoldBelt {
    vendor: string;
    /** As `5mm HTD`. */
    size: string;
    /** As `9 mm`. */
    width: string;
    teeth: number;
}

/** What the features build, by plain numbers. */
export class Operations {
    private stocks?: Stock[];
    private soldBelts?: SoldBelt[];

    constructor(private readonly evaluator: Evaluator) {}

    /** Every tube, shaft and nut strip that can be cut to length. */
    stock(): readonly Stock[] {
        this.stocks ??= [
            ...this.soldIn("tube", "frcFrameTable"),
            ...this.soldIn("shaft", "frcShaftTable"),
            ...this.soldIn("nutStrip", "frcNutStripTable")
        ];
        return this.stocks;
    }

    /** Every belt Robot belt lists as sold. */
    belts(): readonly SoldBelt[] {
        if (this.soldBelts) return this.soldBelts;
        const found: SoldBelt[] = [];
        const walk = (node: unknown, path: Record<string, string>) => {
            const { name, entries, beltTeeth } = node as {
                name?: string;
                entries?: Record<string, unknown>;
                beltTeeth?: number;
            };
            if (name && entries) {
                for (const [option, next] of Object.entries(entries)) {
                    walk(next, { ...path, [name]: option });
                }
            } else if (beltTeeth) {
                const { supplier, beltType, width } = path;
                found.push({
                    vendor: supplier,
                    size: beltType,
                    width,
                    teeth: beltTeeth
                });
            }
        };
        walk(toPython(this.eval("frcBeltTable"), "millimeter"), {});
        this.soldBelts = found;
        return found;
    }

    /** A length of it: a tube or nut strip along X from 0, or a shaft up from the XY plane. */
    cut(stock: Stock, lengthMm: number, firstHoleMm?: number): Made {
        const { kind, path } = stock;
        const choices = Object.entries(path).map(
            ([name, value]) =>
                `${JSON.stringify(name)} : ${JSON.stringify(value)}`
        );
        const table = `{ ${choices.join(", ")} } as LookupTablePath`;
        const alongX = `"location" : coordSystem(vector(0, 0, 0) * meter, vector(0, 0, 1), vector(1, 0, 0)), "length" : ${mm(lengthMm)}`;
        switch (kind) {
            case "tube":
                return this.build(
                    `opRobotFrame(context, makeId("tube"), { ${alongX}, "frame" : ${table}${firstHoleMm ? `, "holeStart" : ${mm(firstHoleMm)}` : ""} })`
                );
            case "nutStrip":
                return this.build(
                    `opRobotNutStrip(context, makeId("nutStrip"), { ${alongX}, "nutStrip" : ${table} })`
                );
            case "shaft":
                return this.build(
                    `opRobotShaft(context, makeId("shaft"), { "plane" : XY_PLANE, "shaft" : ${table}, "length" : ${mm(lengthMm)} })`
                );
        }
    }

    private soldIn(kind: Stock["kind"], table: string): Stock[] {
        const found: Stock[] = [];
        const walk = (node: unknown, path: Record<string, string>) => {
            const { name, entries } = node as {
                name?: string;
                entries?: Record<string, unknown>;
            };
            if (name && entries) {
                for (const [option, next] of Object.entries(entries)) {
                    walk(next, { ...path, [name]: option });
                }
                return;
            }
            const choices = JSON.stringify(path);
            const sold =
                kind === "nutStrip"
                    ? (toPython(
                          this.eval(
                              `nutStripStock(getLookupTable(${table}, ${choices} as LookupTablePath))`
                          ),
                          "millimeter"
                      ) as Sold)
                    : (node as Sold);
            // Bought at its length, with holes the feature needs Onshape for
            if (sold.factoryHole) return;
            const { red, green, blue } = sold.appearance;
            for (const { length, partNumber, url } of sold.stock) {
                found.push({
                    kind,
                    name: sold.partName,
                    vendor: sold.vendor,
                    partNumber,
                    url,
                    lengthMm: length,
                    material: (sold.material?.name ?? "Aluminum").split(
                        " - "
                    )[0],
                    color: `#${[red, green, blue].map(hexOf).join("")}`,
                    path,
                    tube: kind === "shaft" ? undefined : tubeOf(sold),
                    thread:
                        kind === "nutStrip"
                            ? (node as Sold).threadName
                            : undefined
                });
            }
        };
        walk(toPython(this.eval(table), "millimeter"), {});
        return found;
    }

    /** How much bigger a hole is than what goes in it, both in millimeters. */
    fitClearance(fit: HoleFit, acrossMm: number): number {
        return this.millimeters(
            `standardFitClearance(Fit.${fit}, 0 * meter, ${mm(acrossMm)})`
        );
    }

    /** The hole for a screw, named as Onshape's hole tables do, in millimeters. */
    screwHole(screw: string, fit: HoleFit): number {
        return this.millimeters(
            `fastenerHoleDiameter({ "fit" : Fit.${fit} }, ${JSON.stringify(screw)})`
        );
    }

    /** How a belt's or chain's band sits on its pitch line. */
    band(size: BeltSize): Band {
        const chain = CHAINS[size];
        if (chain) {
            const { pitch, half } = chain;
            return { pitch, inside: half, outside: half };
        }
        const band = this.eval(`beltBand(BeltType.${BELT_TYPES[size]})`);
        return toPython(band, "millimeter") as Band;
    }

    /** The length of a belt's pitch line, pulled tight around its pulleys. */
    beltLength(pulleys: readonly Pulley[]): number {
        const length = this.eval(`beltLength(${pulleysOf(pulleys)})`);
        return toPython(length, "millimeter") as number;
    }

    /** A belt in the XY plane, half its width either side. A chain stops at each joint's two pins. */
    belt(
        pulleys: readonly Pulley[],
        band: Band,
        widthMm: number,
        joints: readonly ChainJoint[] = []
    ): Made {
        return this.build(
            `opRobotBelt(context, makeId("belt"), { "plane" : XY_PLANE, "pulleys" : ${pulleysOf(pulleys)},
                "inside" : ${mm(band.inside)}, "outside" : ${mm(band.outside)}, "width" : ${mm(widthMm)} })`,
            ...joints.map(
                (joint, i) =>
                    `opRobotChainEnds(context, makeId("ends${i || ""}"), { "chain" : qCreatedBy(makeId("belt"), EntityType.BODY), "plane" : XY_PLANE,
                "pins" : [${vector(joint.from)}, ${vector(joint.to)}], "pinRadius" : ${mm(joint.pin)}, "width" : ${mm(widthMm)},
                "thickness" : ${mm(band.inside + band.outside)}, "slotWidth" : ${mm(joint.tab + 2 * TAB_ROOM)}, "slotRadius" : ${mm(band.pitch / 2 + TAB_ROOM)} })`
            )
        );
    }

    /** A round cable around pulleys, its middle in the XY plane. */
    cable(pulleys: readonly Pulley[], diameterMm: number): Made {
        const half = mm(diameterMm / 2);
        return this.build(
            `opRobotBelt(context, makeId("cable"), { "plane" : XY_PLANE, "pulleys" : ${pulleysOf(pulleys)},
                "inside" : ${half}, "outside" : ${half}, "width" : ${mm(diameterMm)} })`,
            // All the way to round leaves a face with no width
            `opFillet(context, makeId("round"), { "entities" : qAllNonMeshSolidBodies()->qOwnedByBody(EntityType.EDGE), "radius" : ${mm(diameterMm * 0.49)} })`
        );
    }

    /** A millimeter of rope along X from the origin, to stretch to each piece's length. */
    ropePiece(diameterMm: number): Made {
        return this.build(
            `fCylinder(context, makeId("rope"), { "bottomCenter" : vector(0, 0, 0) * millimeter,
                "topCenter" : vector(1, 0, 0) * millimeter, "radius" : ${mm(diameterMm / 2)} })`
        );
    }

    /** A whole rope as it lies: each straight part, and each bend. With a `widthMm`, it's a flat belt that thick. */
    rope(
        { bends, strands }: RopeLay,
        diameterMm: number,
        widthMm?: number
    ): Made {
        const profile = (id: string, from: Vec3, along: Vec3, axis: Vec3) => {
            const { y } = across(along, axis);
            const half = [diameterMm / 2, (widthMm ?? 0) / 2];
            return `const profile = newSketchOnPlane(context, makeId("${id}"), { "sketchPlane" : plane(${point(from)}, ${direction(along)}, ${direction(y)}) });
                    ${
                        widthMm === undefined
                            ? `skCircle(profile, "rope", { "center" : vector(0, 0) * millimeter, "radius" : ${mm(half[0])} });`
                            : `skRectangle(profile, "belt", { "firstCorner" : vector(${-half[0]}, ${-half[1]}) * millimeter, "secondCorner" : vector(${half[0]}, ${half[1]}) * millimeter });`
                    }
                    skSolve(profile);`;
        };
        const straight = strands
            .map(([from, to], i) => ({
                from,
                to,
                size: norm(sub(to, from)),
                axis: bends[i].at.z
            }))
            .filter(({ size }) => size > 0.01)
            .map(({ from, to, size, axis }, i) => {
                const along = unit(sub(to, from));
                const id = `straight${i}`;
                return `(function()
                {
                    ${profile(id, from, along, axis)}
                    opExtrude(context, makeId("strand${i}"), { "entities" : qSketchRegion(makeId("${id}")),
                        "direction" : ${direction(along)}, "endBound" : BoundingType.BLIND, "endDepth" : ${mm(size)} });
                    opDeleteBodies(context, makeId("cut${i}"), { "entities" : qCreatedBy(makeId("${id}"), EntityType.BODY) });
                })()`;
            });
        const bent = bends
            .filter(({ turn }) => Math.abs(turn) > 1e-3)
            .map((bend, i) => {
                const { from, along, axis } = startOf(bend);
                const id = `sketch${i}`;
                return `(function()
                {
                    ${profile(id, from, along, axis)}
                    opRevolve(context, makeId("bend${i}"), { "entities" : qSketchRegion(makeId("${id}")),
                        "axis" : line(${point(bend.at.origin)}, ${direction(axis)}), "angleForward" : ${Math.abs(bend.turn)} * radian });
                    opDeleteBodies(context, makeId("done${i}"), { "entities" : qCreatedBy(makeId("${id}"), EntityType.BODY) });
                })()`;
            });
        return this.build(...straight, ...bent);
    }

    /** A flat strip along X from the origin, half its width either side of the XY plane. */
    strip(lengthMm: number, widthMm: number, thicknessMm: number): Made {
        return this.build(
            `fCuboid(context, makeId("strip"), { "corner1" : vector(0, ${-thicknessMm / 2}, ${-widthMm / 2}) * millimeter,
                "corner2" : vector(${lengthMm}, ${thicknessMm / 2}, ${widthMm / 2}) * millimeter })`
        );
    }

    /** A gear up from the XY plane. */
    gear(gear: Gear): Made {
        const { bore } = gear;
        const holes = gear.holes.map(
            ({ center, diameterMm }) =>
                `{ "center" : ${vector(center)}, "diameter" : ${mm(diameterMm)} }`
        );
        return this.build(
            `opRobotGear(context, makeId("gear"), { "plane" : XY_PLANE, ${teethOf(gear)},
                ${bore ? `"boreDiameter" : ${mm(bore.acrossMm)}, "hexBore" : ${bore.isHex},` : ""} "holes" : [${holes.join(", ")}] })`,
            ...pocketFor("gear", gear.adapter)
        );
    }

    /** A pulley centered on the XY plane. */
    pulley(pulley: PrintedPulley): Made {
        const { bore, adapter } = pulley;
        return this.build(
            `opRobotPulley(context, makeId("pulley"), { "plane" : XY_PLANE, ${beltOf(pulley)}
                ${bore ? `, "boreDiameter" : ${mm(bore.acrossMm)}, "hexBore" : ${bore.isHex}` : ""} })`,
            ...pocketFor("pulley", adapter)
        );
    }

    /** A hub up from the XY plane. */
    hub({ layers, bore, seats }: Hub): Made {
        return this.build(
            `opRobotHub(context, makeId("hub"), { "plane" : XY_PLANE, "layers" : ${layersOf(layers)}
                ${bore ? `, "boreDiameter" : ${mm(bore.acrossMm)}, "hexBore" : ${bore.isHex}` : ""}
                ${seats ? `, "seatDiameter" : ${mm(seats.acrossMm)}, "seatDepth" : ${mm(seats.depthMm)}` : ""} })`
        );
    }

    /** How long each of its layers is, in millimeters. */
    hubLengths(layers: readonly HubLayer[]): number[] {
        const lengths = this.eval(`hubLayerLengths(${layersOf(layers)})`);
        return toPython(lengths, "millimeter") as number[];
    }

    adapterSold(partNumber: string): PrintAdapter {
        const info = toPython(
            this.eval(`printAdapterInfo(${JSON.stringify(partNumber)})`),
            "millimeter"
        ) as PrintAdapter;
        return { ...info, url: info.url ?? undefined };
    }

    /** A 3D print adapter up from the XY plane. */
    printAdapter(partNumber: string): Made {
        return this.build(
            `opRobotPrintAdapter(context, makeId("printAdapter"), { "plane" : XY_PLANE, "partNumber" : ${JSON.stringify(partNumber)} })`
        );
    }

    /** The corners of each pocket that lightens a plate. */
    pockets(plate: Lightening): Point[][] {
        const points = (loop: readonly Point[]) =>
            `[${loop.map(([x, y]) => `vector(${x}, ${y})`).join(", ")}]`;
        const holes = plate.holes.map(
            ({ center: [x, y], radius }) =>
                `{ "center" : vector(${x}, ${y}), "radius" : ${radius} }`
        );
        return toPython(
            this.eval(
                `lightenPockets({ "loops" : [${plate.loops.map(points).join(", ")}], "holes" : [${holes.join(", ")}],
                    "wall" : ${plate.wall}, "rib" : ${plate.rib}, "spacing" : ${plate.spacing}, "corner" : ${plate.corner} })`
            )
        ) as Point[][];
    }

    /** A cable of a type, at an AWG gauge or its own. */
    wire(type: WireKind, gauge?: number): Wire {
        const awg = gauge === undefined ? "DEFAULT" : `AWG${gauge}`;
        const found = toPython(
            this.eval(`(function() {
                if (WireGauge["${awg}"] == undefined)
                    throw "No ${gauge} AWG wire";
                const spec = wireSpec(WireType.${type.toUpperCase()}, WireGauge["${awg}"]);
                return {
                    "name" : spec.name, "gauge" : spec.gauge,
                    "conductor" : spec.conductorDiameter / millimeter, "spacing" : conductorSpacing(spec) / millimeter,
                    "bend" : spec.bendRadius / millimeter, "gramsPerMm" : spec.linearDensity / (gram / millimeter),
                    "colors" : mapArray(spec.colors, c => [c.red, c.green, c.blue])
                };
            })()`)
        ) as Wire;
        return found;
    }

    /**
     * A route from `start` to `end`, through each mount in order, in millimeters: the way out of `start`, and
     * into `end`. Each leg's points, a point every few degrees of its bends.
     */
    wireRoute(
        start: Pose,
        mounts: readonly RouteMount[],
        end: Pose,
        bend: number
    ): WireRoute {
        const vector = (v: readonly number[]) => `vector(${v.join(", ")})`;
        const pose = ({ at, along }: Pose) =>
            `wirePose(${vector(at)} * millimeter, ${vector(along)})`;
        const through = mounts.map(
            ({ at, run, halfWidth }) =>
                `routeMount(${vector(at)} * millimeter, ${vector(run)}, ${halfWidth} * millimeter)`
        );
        return toPython(
            this.eval(`(function() {
                const route = wireRoute(${pose(start)}, 0 * meter, [${through.join(", ")}], ${pose(end)}, 0 * meter, ${bend} * millimeter);
                return {
                    "length" : route.length / millimeter,
                    "legs" : mapArray(route.legs, leg => mapArray(routePoints(leg.pieces, 10 * degree), p => p / millimeter)),
                    "problems" : mapArray(route.problems, p => { "leg" : p.leg, "reason" : toString(p.reason) })
                };
            })()`)
        ) as WireRoute;
    }

    private build(...calls: string[]): Made {
        const context = this.evaluator.eval("newContextWithDefaults()");
        const model = geometryModel(context)!;
        try {
            for (const call of calls) this.eval(call, { context });
            return {
                solids: model.solids,
                handles: model.parts().map((body) => body.shape!.solid!)
            };
        } catch (error) {
            model.solids.dispose();
            throw error;
        }
    }

    private millimeters(expression: string): number {
        return toPython(this.eval(expression), "millimeter") as number;
    }

    private eval(expression: string, variables: Record<string, unknown> = {}) {
        try {
            return this.evaluator.eval(expression, `/${OPERATIONS}`, variables);
        } catch (error) {
            if (error instanceof FSError) throw new PartsError(error.message);
            throw error;
        }
    }
}

function hexOf(part: number): string {
    return Math.round(part * 255)
        .toString(16)
        .padStart(2, "0");
}

/** The feature's X is up, and its Y is an assembly's -Y. */
function tubeOf(sold: Sold): TubeStock {
    const isClosed = !sold.open && !sold.angle;
    const rows = (face: "y" | "z", from: SoldRow[] = [], sign: 1 | -1) =>
        from.flatMap(({ start, pitch, shapes }) =>
            shapes
                .filter(
                    ({ diameter, slot, maxSpline }) =>
                        !diameter && !slot && !maxSpline
                )
                .map(({ along, offset }) => ({
                    face,
                    across: sign * offset,
                    start: start + along,
                    pitch
                }))
        );
    return {
        size: [sold.height, sold.width],
        wall: sold.wallX,
        holeDiameter: sold.holeDiameter,
        firstHole: sold.tieStart,
        rows: isClosed
            ? [...rows("z", sold.xRows, -1), ...rows("y", sold.yRows, 1)].sort(
                  (a, b) => a.across - b.across
              )
            : []
    };
}

/** The caller's to dispose of. */
export interface Made {
    solids: Solids;
    handles: number[];
}

function layersOf(layers: readonly HubLayer[]): string {
    const each = layers.map((layer) => {
        if ("belt" in layer) return `{ ${beltOf(layer)} }`;
        if ("moduleMm" in layer) return `{ ${teethOf(layer)} }`;
        return `{ "across" : ${mm(layer.acrossMm)}, "length" : ${mm(layer.lengthMm)} }`;
    });
    return `[${each.join(", ")}]`;
}

function beltOf({
    belt,
    beltWidthMm,
    teeth,
    flanges
}: Pick<PrintedPulley, "belt" | "beltWidthMm" | "teeth" | "flanges">): string {
    return [
        `"belt" : ${JSON.stringify(belt)}, "teeth" : ${teeth}`,
        ...(beltWidthMm ? [`"beltWidth" : ${mm(beltWidthMm)}`] : []),
        ...(flanges
            ? [`"flangeSize" : FlangeSize.${flanges.toUpperCase()}`]
            : [])
    ].join(", ");
}

function teethOf(gear: GearTeeth): string {
    return `"module" : ${mm(gear.moduleMm)}, "teeth" : ${gear.teeth}, "pressureAngle" : ${gear.pressureAngle} * degree, "thickness" : ${mm(gear.thicknessMm)}, "helix" : ${gear.helix ?? 0} * degree`;
}

/** How far a chain's end clears the tab it's pinned to, in millimeters. */
const TAB_ROOM = 0.15;

/** What cuts an adapter's pocket into the top of what was made as `id`. */
function pocketFor(id: string, partNumber?: string): string[] {
    if (!partNumber) return [];
    return [
        `opRobotPrintAdapterPocket(context, makeId("pocket"), { "plane" : XY_PLANE, "partNumber" : ${JSON.stringify(partNumber)},
            "body" : qCreatedBy(makeId(${JSON.stringify(id)}), EntityType.BODY)->qBodyType(BodyType.SOLID) })`
    ];
}

const mm = (value: number) => `${value} * millimeter`;
const point = (at: Vec3) => `vector(${at.join(", ")}) * millimeter`;
const direction = (way: Vec3) => `vector(${way.join(", ")})`;
const vector = ([x, y]: Point) => `vector(${x}, ${y}) * millimeter`;
const pulleysOf = (pulleys: readonly Pulley[]) =>
    `[${pulleys.map(({ center, radius, height = 0 }) => `{ "center" : ${vector(center)}, "radius" : ${mm(radius)}, "height" : ${mm(height)} }`).join(", ")}]`;
