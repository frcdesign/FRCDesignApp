import { actsAs } from "./acts.ts";
import type { AssemblyFile } from "./file.ts";
import type { Assembly, Part } from "./load.ts";

/** An assembly's file, then each inside it, with what its names start with here. */
export function eachFile({
    file,
    assemblies
}: Pick<Assembly, "file" | "assemblies">): {
    file: AssemblyFile;
    folder: string;
}[] {
    return [
        { file, folder: "" },
        ...assemblies.map(({ id, file }) => ({ file, folder: `${id}/` }))
    ];
}

/** An entry's parts, or the one copy named with `#`. */
export function partsNamed(
    { parts }: Pick<Assembly, "parts">,
    name: string
): Part[] {
    return parts.filter(({ id, entry }) => id === name || entry.id === name);
}

/** What a belt or chain goes around: a part, or one layer of a printed hub. */
export interface Around {
    part: Part;
    layer?: string;
}

/** What a run names: a part, or `Hub.name` for one of a hub's layers or a part's connectors. */
export function aroundNamed(
    assembly: Pick<Assembly, "parts">,
    name: string
): Around[] {
    const whole = partsNamed(assembly, name);
    if (whole.length) return whole.map((part) => ({ part }));
    const [, hub, layer] = /^(.+)\.([^.]+)$/.exec(name) ?? [];
    if (!hub) return [];
    return partsNamed(assembly, hub)
        .filter(
            ({ entry, model }) =>
                layersOf(entry.entry).some((each) => each.name === layer) ||
                model.connectors.has(layer)
        )
        .map((part) => ({ part, layer }));
}

/** The layers of a printed hub; none for anything else. */
export function layersOf(entry: Part["entry"]["entry"]) {
    return "layers" in entry ? entry.layers : [];
}

/** Whether a part is a wheel, from the library or bought. */
export function isWheel(part: Part): boolean {
    const {
        entry: { entry },
        model
    } = part;
    const bought = "buy" in entry ? entry.buy?.name : undefined;
    return (
        (model.part ?? "").startsWith("wheels/") ||
        actsAs(part, "wheel") !== undefined ||
        /wheel/i.test(bought ?? "")
    );
}

/** What starts the names of parts in bumpers: nothing, for a file of only bumpers. */
export function bumperFolders(assembly: Assembly): string[] {
    return eachFile(assembly)
        .filter(({ file }) => file.kind === "bumpers")
        .map(({ folder }) => folder);
}

/** A gear's teeth, how many it's spaced as, its pitch, and how far they slant, from its name: `60t Aluminum Spur Gear (20 DP, ...)`. */
export function gearOf(
    part: Part
): { teeth: number; spaced: number; pitch: number; helix: number } | undefined {
    const {
        model,
        entry: { entry }
    } = part;
    const acts = actsAs(part, "gear");
    if (acts) {
        const { teeth, pitch } = acts;
        return { teeth, spaced: teeth, pitch, helix: 0 };
    }
    if ("shape" in entry && entry.shape === "gear") {
        return {
            teeth: entry.teeth,
            spaced: entry.teeth,
            pitch: entry.pitch,
            helix: entry.helix ?? 0
        };
    }
    for (const layer of layersOf(entry)) {
        if (!("pitch" in layer)) continue;
        return {
            teeth: layer.teeth,
            spaced: layer.teeth,
            pitch: layer.pitch,
            helix: layer.helix ?? 0
        };
    }
    if (model.part !== "gears/gear") return undefined;
    const [, teeth, pitch] = /^(\d+)t .*\((\d+) DP/.exec(model.name) ?? [];
    if (!pitch) return undefined;
    const [, spaced] = /(\d+)t Center Distance/.exec(model.name) ?? [];
    return {
        teeth: Number(teeth),
        spaced: Number(spaced ?? teeth),
        pitch: Number(pitch),
        helix: 0
    };
}
