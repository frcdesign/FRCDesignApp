import { meshBounds } from "./posed-mesh.ts";
import type { Vec3 } from "./frames.ts";
import {
    categoryOf,
    isGuess,
    isSpringStrip,
    modificationOf
} from "./category.ts";
import { CHAIN_STOCK } from "./energy-chain-stock.ts";
import { isLaterPiece, isLink, isPiece, wholeMassOf } from "./energy-chains.ts";
import type { Units } from "./file.ts";
import { type Assembly, type Part, withoutPieces } from "./load.ts";
import { MM_IN } from "./shapes.ts";
import type { PartCategory } from "./scene.ts";
import type { Stock } from "./operations.ts";
import { PartsError } from "../library.ts";

const round = (value: number, places: number) =>
    Number(value.toFixed(places)) + 0;
const millimeters = (point: Vec3) =>
    point.map((value) => round(value, 3)) as Vec3;
const direction = (axis: Vec3) => axis.map((value) => round(value, 5)) as Vec3;

/** Where every part is and what it's got to mount on, in the assembly's own axes. */
export function describe(
    assembly: Assembly,
    pose: string,
    only?: string
): object {
    checkPose(assembly, pose);
    const frames = assembly.placed(pose);
    const parts = assembly.parts
        .map((part, i) => ({ part, at: frames[i] }))
        .filter(({ part }) => !assembly.isLeftOut(part, pose));
    const shown = only
        ? parts.filter(({ part }) => part.id === only || part.entry.id === only)
        : parts;
    if (!shown.length) throw new PartsError(`No part ${only ?? "in it"}`);
    const boundsOf = ({ part, at }: (typeof parts)[number]) => {
        const all = isPiece(part)
            ? parts.filter((each) => each.part.entry === part.entry)
            : [{ part, at }];
        const boxes = all.map((each) => meshBounds(each.part.model, each.at));
        const far = (corner: 0 | 1, pick: (...values: number[]) => number) =>
            [0, 1, 2].map((axis) =>
                pick(...boxes.map((box) => box[corner][axis]))
            ) as Vec3;
        return [far(0, Math.min), far(1, Math.max)];
    };
    return {
        name: assembly.file.name,
        units: assembly.file.units,
        pose,
        poses: assembly.poses,
        libraryVersion: assembly.libraryVersion,
        parts: shown
            .filter(({ part }) => !isLaterPiece(part))
            .map(({ part, part: { model }, at }) => ({
                id: isLink(part) ? part.entry.id : part.id,
                name: model.name,
                partNumber: model.partNumber,
                massGrams: massOfOne(part),
                atMm: millimeters(at.origin),
                xAxis: direction(at.x),
                zAxis: direction(at.z),
                boundsMm: boundsOf({ part, at }).map(millimeters),
                // Every part's would be too much to read at once
                ...(only && {
                    choices: model.choices,
                    // Its terminals are named for the connectors they're at
                    ...model.electrical,
                    connectors: [...model.connectors].map(([name, own]) => ({
                        name,
                        inPartMm: own.map((each) => ({
                            atMm: millimeters(each.origin),
                            zAxis: direction(each.z)
                        }))
                    })),
                    holesInPartMm: model.geometry.holes.map((hole) => ({
                        diameter: round(hole.radius * 2, 3),
                        from: millimeters(hole.start),
                        to: millimeters(hole.end)
                    }))
                })
            }))
    };
}

/** A part's mass, or a whole energy chain's or rope's. */
function massOfOne(part: Part): number | undefined {
    const grams = wholeMassOf(part);
    return grams && round(grams, 1);
}

export function checkPose({ poses }: Assembly, pose: string): void {
    if (poses.includes(pose)) return;
    throw new PartsError(`No pose ${pose}. There are: ${poses.join(", ")}`);
}

interface Line {
    count: number;
    name: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    modified?: string;
    /** For cut stock, in its file's units. */
    length?: number;
    massGramsEach?: number;
    parts: string[];
}

interface Bill {
    /** To order. */
    cots: Line[];
    /** Those of `cots` to change once they're here. */
    modify: Line[];
    /** Each kind of tube or shaft to order, and what to cut from it. */
    stock: {
        stock: string;
        vendor?: string;
        partNumber?: string;
        url?: string;
        /** How long each is as it's sold. */
        soldLength?: number;
        totalLength?: number;
        units: Units;
        cuts: Line[];
    }[];
    /** By the sheet each is cut from. */
    plate: { sheet: string; parts: Line[] }[];
    pocketed: Line[];
    print: Line[];
    billet: Line[];
    lathe: Line[];
    other: Line[];
    /** Still to be designed, so they can be neither bought nor made. */
    mockups: Line[];
}

/** What it takes to build: what to order, and what to make each way. */
export function billOfMaterials(assembly: Assembly): Bill {
    const { parts } = withoutPieces(assembly);
    const lines = new Map<string, { line: Line; part: Part }>();
    for (const part of parts) {
        if (isLaterPiece(part) || isSpringStrip(part)) continue;
        const { entry } = part;
        const { model } = part;
        const modified = modificationOf(part);
        const key = JSON.stringify([model.key, modified]);
        const found = lines.get(key);
        if (found) {
            found.line.count++;
            if (!found.line.parts.includes(entry.id)) {
                found.line.parts.push(entry.id);
            }
            continue;
        }
        const { entry: own } = entry;
        const isLong =
            "shape" in own &&
            (own.shape === "tube" ||
                own.shape === "shaft" ||
                own.shape === "nutStrip");
        lines.set(key, {
            part,
            line: {
                count: 1,
                name: model.name,
                vendor: model.vendor,
                partNumber: model.partNumber,
                url: model.url,
                material: model.material,
                modified,
                ...(isGuess(part) && { isGuess: true }),
                length: isLong ? own.length : undefined,
                massGramsEach: massOfOne(part),
                parts: [entry.id]
            }
        });
    }
    const all = [...lines.values()].map(({ part, line }) => ({
        part,
        line,
        category: categoryOf(part)
    }));
    const of = (category: PartCategory) =>
        all.filter((each) => each.category === category);
    const linesOf = (category: PartCategory) =>
        of(category).map(({ line }) => line);

    const stock = new Map<string, Bill["stock"][number]>();
    for (const { part, line } of of("stock")) {
        // Its name but for the length: `1 x 2 x 0.125 in aluminum tube`
        const name = line.name.replace(/, [^,]* long$/, "");
        const { units } = part.entry;
        const { vendor, partNumber, url, soldLengthMm } = part.model;
        const group = stock.get(name) ?? {
            stock: name,
            vendor,
            partNumber,
            url,
            soldLength: soldLengthMm && round(soldLengthMm / MM_IN[units], 2),
            units,
            cuts: []
        };
        stock.set(name, group);
        group.cuts.push(line);
        if (line.length !== undefined) {
            const total = (group.totalLength ?? 0) + line.length * line.count;
            group.totalLength = round(total, 3);
        }
    }
    const plate = new Map<string, Line[]>();
    for (const { line } of of("plate")) {
        const sheet = line.name.replace(/ plate$/, "");
        plate.set(sheet, [...(plate.get(sheet) ?? []), line]);
    }
    return {
        cots: linesOf("cots"),
        modify: linesOf("cots").filter(({ modified }) => modified),
        stock: [...stock.values()],
        plate: [...plate].map(([sheet, lines]) => ({ sheet, parts: lines })),
        pocketed: linesOf("pocketed"),
        print: linesOf("print"),
        billet: linesOf("billet"),
        lathe: linesOf("lathe"),
        other: linesOf("other"),
        mockups: linesOf("mockup")
    };
}

/** The energy chains every word describes. In inches, as the rest of `stock` is. */
function energyChainList(sought: readonly string[]): object[] {
    const inches = (mm: number) => round(mm / MM_IN.in, 4);
    return CHAIN_STOCK.filter(({ vendor, partNumber, name }) => {
        const text = `energy chain ${vendor} ${partNumber} ${name}`;
        return sought.every((word) => text.toLowerCase().includes(word));
    }).map((chain) => ({
        stock: chain.partNumber,
        shape: "energyChain",
        name: chain.name,
        vendor: chain.vendor,
        size: chain.size.map(inches),
        inside: chain.inside.map(inches),
        bend: inches(chain.bend),
        pitch: inches(chain.pitch),
        soldLinks: chain.soldLinks,
        brackets: chain.brackets,
        massGramsPerLink: chain.gramsPerLink && round(chain.gramsPerLink, 2)
    }));
}

/** The tube, shaft, nut strip and energy chain every word describes, to cut to length. Lengths are in inches, as they're sold. */
export function stockList(stock: readonly Stock[], words: string): object {
    const sought = words.toLowerCase().split(/\s+/).filter(Boolean);
    const found = stock.filter(({ kind, name, partNumber, material }) => {
        const text = `${kind} ${name} ${partNumber} ${material}`.toLowerCase();
        return sought.every((word) => text.includes(word));
    });
    return {
        units: "in",
        stock: [
            ...energyChainList(sought),
            ...found.map(
                ({ kind, name, partNumber, material, lengthMm, tube }) => ({
                    stock: partNumber,
                    shape: kind,
                    name,
                    material,
                    soldLength: round(lengthMm / MM_IN.in, 2),
                    ...(tube && {
                        size: tube.size.map((side) =>
                            round(side / MM_IN.in, 3)
                        ),
                        ...(tube.wall && {
                            wall: round(tube.wall / MM_IN.in, 4),
                            isPrepunched: tube.rows.length > 0
                        })
                    })
                })
            )
        ]
    };
}
