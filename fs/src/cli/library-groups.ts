/**
 * The documents in fs.toml which part sets release into: every group of FRCDesignLib and ConfigLib, as FRCDesignApp's
 * public API lists them. `fs libraries` writes them between fs.toml's two markers, and calls no Onshape.
 */

import { API, CotsError, fetchSession, type Session } from "./cots.ts";
import type { Config } from "./config.ts";

export const START = "# Library groups: written by `fs libraries`, not by hand";
export const END = "# End of library groups";

/** Each library's id in the app, what its documents' names start with, and what people call it. */
const LIBRARIES = [
    { id: "frc-design-lib", prefix: "frcdesignlib", title: "FRCDesignLib" },
    { id: "config-lib", prefix: "configlib", title: "ConfigLib" }
];

export interface GroupDocument {
    /** Its name in [documents], like `frcdesignlib-gears`. */
    name: string;
    /** Its library and group, like `FRCDesignLib's Gears`. */
    title: string;
    documentId: string;
}

const slug = (text: string): string =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

/** Each group's document, in its library's order. One already in `names`, by document id, keeps its name. */
export async function libraryGroups(names: ReadonlyMap<string, string>, session: Session = fetchSession): Promise<GroupDocument[]> {
    const get = async (path: string, query: Record<string, string | number> = {}): Promise<any> => {
        const response = await session.get(API + path, query);
        if (response.status !== 200) {
            throw new CotsError(`FRCDesign returned ${response.status} for ${path}: ${response.text.slice(0, 200)}`);
        }
        return response.json();
    };
    const documents = new Map<string, GroupDocument>();
    const taken = new Set(names.values());
    for (const { id, prefix, title } of LIBRARIES) {
        const { version } = await get(`/library-version/library/${id}`);
        const { groupOrder, groups } = await get(`/library-data/library/${id}`, { v: version });
        if (!groupOrder.length) throw new CotsError(`FRCDesign listed no groups in ${title}.`);
        for (const groupId of groupOrder as string[]) {
            const { name: group, documentId } = groups[groupId] as { name: string; documentId: string };
            if (documents.has(documentId)) continue;
            // "Sprockets & Chain Accessories" is sprockets, unless another group is
            const short = `${prefix}-${slug(group.split(/[&,]/, 1)[0]!)}`;
            const name = names.get(documentId) ?? (taken.has(short) ? `${prefix}-${slug(group)}` : short);
            taken.add(name);
            documents.set(documentId, { name, title: `${title}'s ${group.trim()}`, documentId });
        }
    }
    return [...documents.values()];
}

/** fs.toml with `groups` between its markers. */
export function withGroups(toml: string, groups: readonly GroupDocument[]): string {
    const start = toml.indexOf(START);
    const end = toml.indexOf(END);
    if (start < 0 || end < start) throw new CotsError(`fs.toml has no "${START}" line, with "${END}" after it.`);
    const tables = groups.map(
        ({ name, title, documentId }) =>
            `[documents.${name}]   # ${title}\nrole = "frontend"\nurl = "https://cad.onshape.com/documents/${documentId}"\n`
    );
    return `${toml.slice(0, start)}${START}\n${tables.join("\n")}${toml.slice(end)}`;
}

/** The part sets released into a document that's no longer a group's, which rewriting fs.toml would leave with none. */
export function setsWithoutGroup(config: Config, groups: readonly GroupDocument[]): string[] {
    const ids = new Set(groups.map(({ documentId }) => documentId));
    return config.parts
        .filter(({ frontend }) => frontend !== null && !ids.has(frontend.documentId))
        .map(({ name, frontend }) => `${name} (${frontend!.name})`);
}
