/** Writes an assembly as one STEP file, which Onshape and other CAD programs open as an assembly. */
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { PartsError } from "../library.ts";
import { type Frame, inverse, norm, within, WORLD } from "./frames.ts";
import { isLaterPiece } from "./energy-chains.ts";
import { type Assembly, isGamePiece, type Model, type Part } from "./load.ts";
import { framesOf, type Held } from "./motion.ts";
import type { RunPart } from "./runs.ts";
import { StepFile, StepWriter, type WrittenProduct } from "./step-file.ts";

interface Exported {
    file: string;
    pose: string;
    /** How many parts there are, every copy counted. */
    parts: number;
    /** How many of those are different. */
    distinct: number;
    /** Springs that stretch, which are only as long as they're drawn at. */
    notToLength?: string[];
}

export function exportStep(
    assembly: Assembly,
    path: string,
    { pose, out }: { pose: string; out: string }
): Exported {
    if (!assembly.poses.includes(pose)) {
        throw new PartsError(
            `No pose ${pose}. There are: ${assembly.poses.join(", ")}`
        );
    }
    const { text, parts, distinct, stretched } = stepOf(assembly, pose);
    const folder = resolve(out);
    const name = basename(path, ".assembly.json");
    const file = join(
        folder,
        `${name}${pose === "start" ? "" : `-${pose}`}.step`
    );
    mkdirSync(folder, { recursive: true });
    writeFileSync(file, text);
    return {
        file,
        pose,
        parts,
        distinct,
        ...(stretched.length && { notToLength: stretched })
    };
}

/** What an assembly holds, each where it is on the robot. */
interface Child {
    name: string;
    at: Frame;
    part?: Part;
    /** The assembly's own id, if it's one. */
    folder?: string;
}

/** An assembly's text, with each different part and assembly in it once. */
export function stepOf(assembly: Assembly, pose: string) {
    const { file, assemblies, parts } = assembly;
    const inside = new Map<string, Child[]>([["", []]]);
    for (const { id } of assemblies) inside.set(`${id}/`, []);
    const nameIn = (id: string, folder: string) => id.slice(folder.length);
    assembly.placedAssemblies(pose).forEach((at, i) => {
        const { id, folder } = assemblies[i];
        const name = nameIn(id, folder);
        inside.get(folder)!.push({ name, at, folder: `${id}/` });
    });
    const stretched = new Set<string>();
    let count = 0;
    assembly.placed(pose).forEach((at, i) => {
        const part = parts[i];
        if (isGamePiece(part)) return;
        const { folder, id } = part.entry;
        if ("rope" in part && part.rope) {
            if (isLaterPiece(part)) return;
            const { rope } = part as RunPart;
            const { rope: held } = assembly.places[i] as { rope: Held[] };
            const wheels = held.map(
                (each) => framesOf(each, assembly.positionIn(pose))[0]
            );
            const whole = { ...part, model: rope!.shapeAt(wheels) };
            const name = nameIn(part.id, folder);
            inside.get(folder)!.push({ name, at: WORLD, part: whole });
            count++;
            return;
        }
        if (Math.abs(norm(at.x) - 1) > 1e-6) stretched.add(id);
        inside.get(folder)!.push({ name: nameIn(part.id, folder), at, part });
        count++;
    });

    const writer = new StepWriter(file.name);
    const models = new Map<string, WrittenProduct>();
    const products = new Map<string, WrittenProduct>();
    const partOf = ({ model, entry }: Part): WrittenProduct => {
        const known = models.get(model.key);
        if (known) return known;
        const isLibrary = model.part !== undefined;
        const name = isLibrary ? model.name : nameIn(entry.id, entry.folder);
        const made = writePart(writer, model, name);
        models.set(model.key, made);
        return made;
    };
    const assemblyOf = (
        name: string,
        folder: string,
        origin: Frame
    ): WrittenProduct | undefined => {
        const back = inverse(origin);
        const children = inside.get(folder)!.flatMap((child) => {
            const at = within(back, child.at);
            const product = child.part
                ? partOf(child.part)
                : assemblyOf(
                      assemblies.find(({ id }) => `${id}/` === child.folder)!
                          .name,
                      child.folder!,
                      child.at
                  );
            return product ? [{ ...child, at, product }] : [];
        });
        // One with only game pieces in it
        if (!children.length) return undefined;
        const key = JSON.stringify([
            name,
            children.map((child) => [
                child.name,
                child.product.definition,
                Object.values(child.at)
                    .flat()
                    .map((value: number) => Math.round(value * 1e5) + 0)
            ])
        ]);
        const known = products.get(key);
        if (known) return known;
        const made = writer.product(name, []);
        for (const child of children) {
            writer.place(made, child.product, child.name, child.at);
        }
        products.set(key, made);
        return made;
    };
    if (!assemblyOf(file.name, "", WORLD)) {
        throw new PartsError(`${file.name} has no parts to export`);
    }
    return {
        text: writer.toString(),
        parts: count,
        distinct: models.size,
        stretched: [...stretched]
    };
}

function writePart(
    writer: StepWriter,
    model: Model,
    name: string
): WrittenProduct {
    if (!model.exact) throw new Error(`${model.key} has no exact surfaces`);
    const { solids, color } = model.exact;
    const written = solids.flatMap((text) => {
        const file = new StepFile(text);
        const [product] = file.roots();
        const now = writer.copy(
            file,
            [...product.solids, ...file.styles()],
            new Map([[product.context!, writer.context]])
        );
        return product.solids.map((solid) => now.get(solid)!);
    });
    if (color) writer.paint(written.map((item) => ({ item, color })));
    const bought = [model.vendor, model.partNumber].filter(Boolean).join(" ");
    return writer.product(name, written, { description: bought });
}
