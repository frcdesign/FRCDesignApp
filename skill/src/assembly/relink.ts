/** Keeps what's said about parts pointing at them once they're renamed. A leaf: the app's server reads it too. */
import type { NewComment, ReplyExtras } from "./comment.ts";
import type { AssemblyScene, ScenePart } from "./scene.ts";

/** What some parts and assemblies of one assembly are called now. */
export interface Rename {
    /** The assembly, as its robot's documents name it. */
    file: string;
    /** What its file is called now, where that changed too. */
    toFile?: string;
    /** Each new name, by the old one. */
    parts: Record<string, string>;
    /** Whether each is still the same shape, so that a place on it is still there. */
    isSameShape?: boolean;
}

type About = Pick<NewComment, "parts" | "drawnOn" | "tagged" | "moved" | "pin">;

/** A name can be a part's, one of its copies' (`Plate#2`), or an assembly's, which starts those of all in it. */
function renamer({ parts }: Rename): (name: string) => string {
    const longestFirst = Object.entries(parts).sort(
        ([a], [b]) => b.length - a.length
    );
    return (name) => {
        const found = longestFirst.find(
            ([old]) =>
                name === old ||
                name.startsWith(`${old}#`) ||
                name.startsWith(`${old}/`)
        );
        return found ? found[1] + name.slice(found[0].length) : name;
    };
}

/** The same comment under its parts' new names; undefined where none of them is in it. */
export function relinkAbout<T extends About>(
    about: T,
    rename: Rename
): T | undefined {
    const named = renamer(rename);
    const { parts, drawnOn, tagged, moved, pin } = about;
    const next = {
        ...about,
        parts: unique(parts.map(named)),
        ...(drawnOn && { drawnOn: unique(drawnOn.map(named)) }),
        ...(tagged && {
            tagged: tagged.map(({ part, name, ...each }) => ({
                ...each,
                part: named(part),
                // A tie's starts with its part's, and a path's with its assembly's
                ...(name && {
                    name: name.startsWith(`${part}.`)
                        ? named(part) + name.slice(part.length)
                        : named(name)
                })
            }))
        }),
        ...(moved && {
            moved: Object.fromEntries(
                Object.entries(moved).map(([id, by]) => [named(id), by])
            )
        })
    };
    if (JSON.stringify(next) === JSON.stringify(about)) return undefined;
    const isElsewhere = parts.length > 0 && named(parts[0]) !== parts[0];
    if (pin && isElsewhere && !rename.isSameShape) delete next.pin;
    return next;
}

/** As {@link relinkAbout}, for what a message holds. */
export function relinkExtras<T extends ReplyExtras>(
    extras: T,
    rename: Rename
): T | undefined {
    if (!extras.parts) return undefined;
    const parts = unique(extras.parts.map(renamer(rename)));
    return parts.join() === extras.parts.join()
        ? undefined
        : { ...extras, parts };
}

/** What takes some renames back, the last of them first. */
export function undoRenames(renames: readonly Rename[]): Rename[] {
    return renames.toReversed().map(({ file, toFile, parts, isSameShape }) => ({
        file: toFile ?? file,
        toFile: toFile && file,
        parts: Object.fromEntries(
            Object.entries(parts).map(([old, now]) => [now, old])
        ),
        isSameShape
    }));
}

export interface NamedDocument {
    file: string;
    name: string;
    scene: AssemblyScene;
}

/** What was renamed between two versions, as far as it's plain: only what's the same thing under another name. */
export function findRenames(
    before: readonly NamedDocument[],
    after: readonly NamedDocument[]
): Rename[] {
    const fresh = after.filter(({ file }) => !fileIn(before, file));
    return before.flatMap(({ file, name, scene }) => {
        const same = fileIn(after, file);
        const alike = fresh.filter((each) => each.name === name);
        const now = same ?? (alike.length === 1 ? alike[0] : undefined);
        if (!now) return [];
        const parts = renamedParts(scene, now.scene);
        if (same && !Object.keys(parts).length) return [];
        const toFile = same ? undefined : now.file;
        return [{ file, toFile, parts, isSameShape: true }];
    });
}

function fileIn(documents: readonly NamedDocument[], file: string) {
    return documents.find((each) => each.file === file);
}

function renamedParts(
    before: AssemblyScene,
    after: AssemblyScene
): Record<string, string> {
    const [was, now] = [byEntry(before), byEntry(after)];
    const gone = [...was].filter(([entry]) => !now.has(entry));
    const fresh = [...now].filter(([entry]) => !was.has(entry));
    const renamed: Record<string, string> = {};
    // Where it is says which it is, and its shape alone only when nothing else has it
    for (const key of [placeKey, shapeKey]) {
        for (const [entry, parts] of gone) {
            if (entry in renamed) continue;
            const look = key(before, parts);
            if (look === undefined) continue;
            const taken = new Set(Object.values(renamed));
            const to = fresh.filter(
                ([other, each]) =>
                    !taken.has(other) && key(after, each) === look
            );
            const from = gone.filter(
                ([other, each]) =>
                    !(other in renamed) && key(before, each) === look
            );
            if (to.length === 1 && from.length === 1) renamed[entry] = to[0][0];
        }
    }
    return { ...renamed, ...renamedAssemblies(before, after, renamed) };
}

/** An assembly whose every part is now in one new one is that one. */
function renamedAssemblies(
    before: AssemblyScene,
    after: AssemblyScene,
    parts: Record<string, string>
): Record<string, string> {
    const idsOf = ({ assemblies }: AssemblyScene) =>
        assemblies.map(({ id }) => id);
    const [was, now] = [idsOf(before), idsOf(after)];
    const fresh = now.filter((id) => !was.includes(id));
    const depth = (id: string) => id.split("/").length;
    return Object.fromEntries(
        was.flatMap((id) => {
            if (now.includes(id)) return [];
            const inside = Object.entries(parts).filter(([entry]) =>
                entry.startsWith(`${id}/`)
            );
            const to = fresh.find(
                (each) =>
                    depth(each) === depth(id) &&
                    inside.every(([, now]) => now.startsWith(`${each}/`))
            );
            return inside.length && to ? [[id, to] as const] : [];
        })
    );
}

function byEntry({ parts }: AssemblyScene): Map<string, ScenePart[]> {
    return Map.groupBy(parts, ({ entry }) => entry);
}

/** Undefined for one published before its shape was said. */
function shapeKey(
    { models }: AssemblyScene,
    parts: readonly ScenePart[]
): string | undefined {
    const { shape } = models[parts[0].model];
    return shape && `${shape} ${parts.length}`;
}

/** In meters. */
const SAME_PLACE = 1e-4;

function placeKey(
    scene: AssemblyScene,
    parts: readonly ScenePart[]
): string | undefined {
    const shape = shapeKey(scene, parts);
    const places = parts.map(({ placed }) =>
        placed[scene.poses[0]]
            ?.slice(9)
            .map((value) => Math.round(value / SAME_PLACE) + 0)
            .join()
    );
    return shape && `${shape} ${places.join(" ")}`;
}

/** The names a comment has that nothing in its assembly has now. */
export function goneNames(
    { parts }: Pick<AssemblyScene, "parts">,
    names: readonly string[]
): string[] {
    return names.filter(
        (name) =>
            !parts.some(
                ({ id, entry }) =>
                    id === name ||
                    entry === name ||
                    entry.startsWith(`${name}/`)
            )
    );
}

function unique(names: string[]): string[] {
    return [...new Set(names)];
}
