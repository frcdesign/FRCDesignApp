import { meshBounds } from "./posed-mesh.ts";
import type { Vec3 } from "./frames.ts";
import type { Assembly } from "./load.ts";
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
    const parts = assembly.parts.map((part, i) => ({ part, at: frames[i] }));
    const shown = only
        ? parts.filter(({ part }) => part.id === only || part.entry.id === only)
        : parts;
    if (!shown.length) throw new PartsError(`No part ${only ?? "in it"}`);
    return {
        name: assembly.file.name,
        units: assembly.file.units,
        pose,
        poses: assembly.poses,
        libraryVersion: assembly.libraryVersion,
        parts: shown.map(({ part: { id, model }, at }) => ({
            id,
            name: model.name,
            partNumber: model.partNumber,
            massGrams: model.massGrams && round(model.massGrams, 1),
            atMm: millimeters(at.origin),
            xAxis: direction(at.x),
            zAxis: direction(at.z),
            boundsMm: meshBounds(model, at).map(millimeters),
            // Every part's would be too much to read at once
            ...(only && {
                choices: model.choices,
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
    massGramsEach?: number;
    parts: string[];
}

/** What it takes to build: what to buy, and what to make. */
export function billOfMaterials({ parts }: Assembly): {
    buy: Line[];
    make: Line[];
} {
    const lines = new Map<string, { line: Line; isBought: boolean }>();
    for (const { entry, model } of parts) {
        const found = lines.get(model.key);
        if (found) {
            found.line.count++;
            if (!found.line.parts.includes(entry.id)) {
                found.line.parts.push(entry.id);
            }
            continue;
        }
        lines.set(model.key, {
            isBought: model.part !== undefined,
            line: {
                count: 1,
                name: model.name,
                vendor: model.vendor,
                partNumber: model.partNumber,
                url: model.url,
                massGramsEach: model.massGrams && round(model.massGrams, 1),
                parts: [entry.id]
            }
        });
    }
    const all = [...lines.values()];
    return {
        buy: all.filter((each) => each.isBought).map(({ line }) => line),
        make: all.filter((each) => !each.isBought).map(({ line }) => line)
    };
}
