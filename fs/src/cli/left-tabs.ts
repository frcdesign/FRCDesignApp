/**
 * The tabs a part set's release leaves behind: of a studio its definition dropped, or in a document it moved out of.
 * FRCDesignApp would load one in a frontend as a part made by hand, as no release names it anymore.
 */

import {
    type Built,
    type ConfiguredStudio,
    type Location,
    LOCATIONS_SUFFIX,
    locationsPath,
    readBackendLocations,
    readEditions,
    readLocations
} from "./configured-studios.ts";
import type { Config, PartSet } from "./config.ts";
import { isDeprecated } from "./frontend.ts";
import { atVersion, deprecatedName, type Log } from "./release.ts";
import type { Remote } from "./remote.ts";
import type { InstancePath } from "../onshape-api/paths.ts";
import { RELIST_DELAYS, UsageError } from "./workspace.ts";
import { nodeFiles } from "../util/node-files.ts";
import { dirname } from "../util/path.ts";
import { removeSuffix } from "../util/text.ts";

/** The recorded tabs releasing `studios` to a document builds nothing in, by its id. */
export interface LeftTabs {
    /** In frontends, by document id. */
    frontends: Map<string, string[]>;
    backend: string[];
}

/** What the last release of a definition recorded that its next one, to `documentId`, leaves behind. No API calls. */
export function leftTabs(definition: string, studios: readonly ConfiguredStudio[], documentId: string): LeftTabs {
    const keys = new Set(studios.map((studio) => studio.name));
    const frontends = new Map<string, string[]>();
    for (const [key, location] of Object.entries(readLocations(nodeFiles, definition))) {
        if (location.documentId === documentId && keys.has(key)) continue;
        frontends.set(location.documentId, [...(frontends.get(location.documentId) ?? []), location.elementId]);
    }
    const backend = Object.entries(readBackendLocations(nodeFiles, definition))
        .filter(([key]) => !keys.has(key))
        .map(([, { elementId }]) => elementId);
    return { frontends, backend };
}

export const leavesTabs = ({ frontends, backend }: LeftTabs): boolean => frontends.size > 0 || backend.length > 0;

/** The definitions recording a release, which is where each one's tabs are. */
export function releasedDefinitions(config: Pick<Config, "codeDir">): string[] {
    return nodeFiles.walk(config.codeDir, LOCATIONS_SUFFIX).map((path) => removeSuffix(path, LOCATIONS_SUFFIX) + ".ts");
}

/** The tabs other definitions' releases are in, which one may have taken over. */
function tabsOfOthers(config: Pick<Config, "codeDir">, definition: string): Set<string> {
    const locations = releasedDefinitions(config)
        .filter((each) => locationsPath(each) !== locationsPath(definition))
        .flatMap((each): Location[] => [
            ...Object.values(readLocations(nodeFiles, each)),
            ...Object.values(readBackendLocations(nodeFiles, each))
        ]);
    return new Set(locations.map(({ elementId }) => elementId));
}

/** Of the tabs left, those neither this release nor another definition's builds in. */
export function unused(
    config: Pick<Config, "codeDir">,
    definition: string,
    left: readonly string[],
    built: Readonly<Record<string, Built>>
): string[] {
    const used = tabsOfOthers(config, definition);
    for (const { elementId } of Object.values(built)) used.add(elementId);
    return left.filter((elementId) => !used.has(elementId));
}

/** Whether another definition in the same folder, so of the same Feature Studio, is released in a document. */
export function sharesFeatureStudio(config: Pick<Config, "codeDir">, definition: string, documentId: string): boolean {
    return releasedDefinitions(config).some(
        (each) =>
            each !== definition &&
            dirname(each) === dirname(definition) &&
            Object.values(readLocations(nodeFiles, each)).some((location) => location.documentId === documentId)
    );
}

/**
 * Takes tabs out of a document's workspace: deletes one no version holds, and renames the rest DEPRECATED, as
 * documents using them would break when they update. With `always`, deletes both. Answers those renamed.
 */
export async function removeTabs(
    remote: Remote,
    workspace: InstancePath,
    isLeft: (tab: { elementId: string; name: string; elementType: string }) => boolean,
    label: string,
    log: Log,
    always = false
): Promise<string[]> {
    const tabs = (await remote.frontendTabs(workspace)).filter(isLeft);
    if (!tabs.length) return [];
    const versioned = new Set<string>();
    if (!always) {
        const latest = (await remote.versions(workspace)).at(-1);
        const held = latest === undefined ? [] : await remote.frontendTabs(atVersion(workspace, latest));
        for (const { elementId } of held) versioned.add(elementId);
    }
    const renamed: string[] = [];
    for (const tab of tabs) {
        if (!versioned.has(tab.elementId)) {
            log(`Deleting ${tab.name} in the ${label}, which nothing is released in now...`);
            await remote.delete(workspace, tab.elementId);
        } else if (!isDeprecated(tab)) {
            log(`Renaming ${tab.name} in the ${label} ${deprecatedName(tab.name)}, as its versions hold it...`);
            await remote.rename(workspace, tab.elementId, deprecatedName(tab.name));
            renamed.push(tab.name);
        }
    }
    return renamed;
}

/**
 * Whether a set's next release to `documentId` cuts a definition's studios to new tabs: its edition was raised since
 * they were released there.
 */
export function cutsTabs(definition: string, partSet: Pick<PartSet, "edition">, documentId: string): boolean {
    const released = Object.values(readLocations(nodeFiles, definition)).some((location) => location.documentId === documentId);
    return released && partSet.edition > readEditions(nodeFiles, definition).edition;
}

/**
 * Renames the tabs a cut leaves DEPRECATED: a definition's Part Studios, and the Feature Studio they're built from, which
 * keeps the code it had, so what people made with them doesn't change when they update. The Feature Studio goes first,
 * so a cut that stopped partway knows by the Part Studios whether the one of its name is the old one. Answers the
 * element ids of those renamed, once Onshape lists them by their new names: the release would build in them otherwise.
 */
export async function cutTabs(
    remote: Remote,
    workspace: InstancePath,
    definition: string,
    featureStudio: string,
    label: string,
    log: Log
): Promise<Set<string>> {
    const recorded = new Set(Object.values(readLocations(nodeFiles, definition)).map(({ elementId }) => elementId));
    const tabs = await remote.frontendTabs(workspace);
    const parts = tabs.filter((tab) => recorded.has(tab.elementId) && !isDeprecated(tab));
    if (!parts.length) return new Set();
    const studios = tabs.filter((tab) => tab.elementType === "FEATURESTUDIO" && tab.name === featureStudio);
    for (const tab of [...studios, ...parts]) {
        log(`Renaming ${tab.name} in the ${label} ${deprecatedName(tab.name)}, and leaving it as it is...`);
        await remote.rename(workspace, tab.elementId, deprecatedName(tab.name));
    }
    const renamed = new Set([...studios, ...parts].map(({ elementId }) => elementId));
    await untilListedDeprecated(remote, workspace, renamed, label);
    return renamed;
}

/** Waits for both of Onshape's listings to name `renamed` DEPRECATED, as each can lag behind a rename. */
async function untilListedDeprecated(
    remote: Remote,
    workspace: InstancePath,
    renamed: ReadonlySet<string>,
    label: string
): Promise<void> {
    for (const delay of [...RELIST_DELAYS, undefined]) {
        const listed = [...(await remote.listStudios(workspace)), ...(await remote.listPartStudios(workspace))];
        const lagging = listed.filter((tab) => renamed.has(tab.elementId) && tab.name !== deprecatedName(tab.name));
        if (!lagging.length) return;
        if (delay === undefined) {
            const names = lagging.map(({ name }) => name).join(", ");
            throw new UsageError(`Onshape still lists ${names} in the ${label} by the old name: release it again in a minute.`);
        }
        await new Promise((resolve) => setTimeout(resolve, delay * 1000));
    }
}

/** Each studio's tabs of earlier editions, once a cut leaves those recorded now. */
export function formerAfterCut(definition: string): Record<string, string[]> {
    const { former } = readEditions(nodeFiles, definition);
    const recorded = Object.entries(readLocations(nodeFiles, definition));
    return { ...former, ...Object.fromEntries(recorded.map(([key, { elementId }]) => [key, [...(former[key] ?? []), elementId]])) };
}

/** What's wrong with where the part sets' tabs are recorded: tabs no release to come would clean up. No API calls. */
export function strandedTabs(
    sets: readonly { partSet: PartSet; definitions: readonly (readonly [string, ConfiguredStudio[]])[] }[],
    released: readonly string[],
    pending: ReadonlySet<string>
): string[] {
    const problems: string[] = [];
    const known = new Set(sets.flatMap(({ definitions }) => definitions.map(([definition]) => definition)));
    for (const definition of released) {
        if (!known.has(definition)) problems.push(`${locationsPath(definition)} records tabs of a part set that's gone.`);
    }
    for (const { partSet, definitions } of sets) {
        const documentId = partSet.frontend?.documentId ?? "";
        if (pending.has(partSet.name)) continue;
        if (definitions.some(([definition]) => cutsTabs(definition, partSet, documentId))) {
            problems.push(`${partSet.name}'s edition was raised: ask for a release of it in releases/.`);
        }
        if (definitions.some(([definition, studios]) => leavesTabs(leftTabs(definition, studios, documentId)))) {
            problems.push(`${partSet.name} leaves tabs behind until it's released: ask for it in releases/.`);
        }
    }
    return problems;
}
