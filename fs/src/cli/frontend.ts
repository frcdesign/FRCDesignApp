/**
 * What a release reads of a feature for FRCDesignApp's FeatureScripts tab, and keeps beside its studio in the frontend
 * document.
 *
 * The app takes a feature from its release record (`featureEntry` and the icon), but for two things it takes from the
 * document's layout: its category (the folder its studio is in), and its example Part Studio (see `findExample`, which
 * is the app's rule too). A release creates an empty example if it has none.
 */

import type { Files } from "../util/files.ts";
import { extname, join } from "../util/path.ts";
import { escapeRegExp, strip } from "../util/text.ts";

/** A tab no release writes, which each release deletes: the app reads a feature from its record. */
export const MANIFEST_TAB = "featurescripts.json";

export const PART_STUDIO = "PARTSTUDIO";

/** A tab in the frontend document. */
export class FrontendTab {
    constructor(
        public elementId: string,
        public name: string,
        public elementType: string,
        /** The folders holding it, outermost first. */
        public folders: readonly string[] = [],
        /** Whether it's in the document's folder tree, so its place is known; Onshape leaves some tabs out. */
        public placed = true
    ) {}

    equals(other: FrontendTab | undefined): boolean {
        return (
            other !== undefined &&
            other.elementId === this.elementId &&
            other.name === this.name &&
            other.elementType === this.elementType &&
            other.placed === this.placed &&
            sameFolders(other.folders, this.folders)
        );
    }
}

function sameFolders(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((folder, index) => folder === b[index]);
}

interface ElementInfo {
    id: string;
    name: string;
    elementType: string;
}

/**
 * Every tab in tab-bar order with its folders, given the elements endpoint's tabs and the contents endpoint's folder
 * tree (undefined when it couldn't be read); tabs the tree leaves out come last, unplaced.
 */
export function tabsInOrder(elements: readonly ElementInfo[], root: unknown): FrontendTab[] {
    const byId = new Map(elements.map((element) => [element.id, element]));
    const ordered: FrontendTab[] = [];
    const walk = (group: Record<string, any>, folders: string[]): void => {
        for (const node of group.groups ?? []) {
            if (node === null || typeof node !== "object" || Array.isArray(node)) continue;
            const element = node.elementId ? byId.get(node.elementId) : undefined;
            if (element !== undefined) {
                byId.delete(node.elementId);
                ordered.push(new FrontendTab(element.id, element.name, element.elementType, folders));
            } else if ("groups" in node || "groupName" in node) {
                walk(node, [...folders, node.groupName || ""]);
            }
        }
    };
    if (root !== null && typeof root === "object" && !Array.isArray(root)) walk(root as Record<string, any>, []);
    const unplaced = [...byId.values()].map(
        (element) => new FrontendTab(element.id, element.name, element.elementType, [], false)
    );
    return [...ordered, ...unplaced];
}

export function isDeprecated(tab: FrontendTab): boolean {
    return [tab.name, ...tab.folders].some((name) => name.toLowerCase().includes("deprecated"));
}

/**
 * A feature's example: the Part Studio named for it (in any case), preferring one after its studio in the same folder;
 * else the first Part Studio after its studio in its folder, which features sharing an example sit before. Deprecated
 * tabs, and tabs in deprecated folders, are skipped. `tabs` are in tab-bar order.
 */
export function findExample(
    tabs: readonly FrontendTab[],
    studioElementId: string | null | undefined,
    featureName: string
): FrontendTab | undefined {
    const live = tabs.filter((tab) => !isDeprecated(tab));
    const studioIndex = live.findIndex((tab) => tab.elementId === studioElementId && tab.placed);
    let after: FrontendTab[] = [];
    if (studioIndex >= 0) {
        const folders = live[studioIndex]!.folders;
        after = live
            .slice(studioIndex + 1)
            .filter((tab) => tab.placed && sameFolders(tab.folders, folders) && tab.elementType === PART_STUDIO);
    }
    const wanted = strip(featureName).toLowerCase();
    const isNamed = (tab: FrontendTab): boolean =>
        tab.elementType === PART_STUDIO && strip(tab.name).toLowerCase() === wanted;
    return after.find(isNamed) ?? live.find(isNamed) ?? after[0];
}

/** Whether an image tab's bytes are an SVG, which is all the app shows as an icon. */
export function isSvg(data: Uint8Array): boolean {
    let head = "";
    for (const byte of data.subarray(0, 1024)) head += String.fromCharCode(byte);
    head = head.replace(/^[ \t\n\r\x0b\x0c]+/, "").toLowerCase();
    return head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"));
}

/** A feature's icon tab, which no release writes, and each release deletes. */
export function iconTabName(featureName: string): string {
    return `${featureName} icon.svg`;
}

const FEATURE_TYPE = /export\s+const\s+(\w+)\s*=\s*defineFeature\b/;
const STRING = String.raw`"((?:[^"\\]|\\.)*)"`;
const TYPE_NAME = new RegExp(String.raw`"Feature Type Name"\s*:\s*` + STRING);
const DESCRIPTION = new RegExp(String.raw`"Feature Type Description"\s*:\s*` + STRING);
const ICON = /"Icon"\s*:\s*(\w+)::BLOB_DATA/;
// What a feature supports, by our own annotation keys (Onshape ignores keys it doesn't know)
const AUTO_ASSEMBLY = /"Auto Assembly"\s*:\s*true\b/;
const SIMPLIFICATION = /"Simplification"\s*:\s*true\b/;

function unescape(literal: string): string {
    return literal.replace(/\\(.)/g, "$1");
}

/** The constant `defineFeature` is exported as, which documents store as the feature's type. */
export function featureType(code: string): string | undefined {
    return FEATURE_TYPE.exec(code)?.[1];
}

export function featureTypeName(code: string): string | undefined {
    const match = TYPE_NAME.exec(code);
    return match ? unescape(match[1]!) : undefined;
}

/** Whether the feature's annotation says it declares parts for FRCDesignApp's Auto Assembly. */
export function supportsAutoAssembly(code: string): boolean {
    return AUTO_ASSEMBLY.test(code);
}

/** Whether the feature's annotation says it follows the Part Studio's Simplified configuration parameter. */
export function supportsSimplification(code: string): boolean {
    return SIMPLIFICATION.test(code);
}

/** The `"Feature Type Description"` literal alone, so the `~ CREDIT` after it is cut, with each `<br>` a line break. */
export function featureDescription(code: string): string {
    const match = DESCRIPTION.exec(code);
    if (!match) return "";
    return strip(unescape(match[1]!).replace(/\s*<br\s*\/?>\s*/g, "\n"));
}

// A Feature Studio's import of another studio in the same document, by its element id or its path in the code folder
const STUDIO_IMPORT = /\bimport\(\s*path\s*:\s*"([0-9a-f]{24}|(?!onshape\/)[^"]+\.fs)"/g;

/**
 * What the feature's `"Icon"` namespace imports: an image tab's element id, or a path in the code folder. Found in
 * `code`, or in the studios it imports, and theirs, which can export it (as robotFeature.fs exports `RobotIcon`):
 * `studioCode` gives a studio's code by its element id or path, or undefined.
 */
export function iconImport(
    code: string,
    studioCode: (imported: string) => string | undefined = () => undefined
): string | undefined {
    const icon = ICON.exec(code);
    if (!icon) return undefined;
    const namespaceImport = new RegExp(String.raw`\b${escapeRegExp(icon[1]!)}::import\(\s*path\s*:\s*"([^"]+)"`);
    const seen = new Set<string>();
    const pending = [code];
    while (pending.length) {
        const each = pending.shift()!;
        const imported = namespaceImport.exec(each);
        if (imported) return imported[1];
        for (const match of each.matchAll(STUDIO_IMPORT)) {
            const imported = match[1]!;
            if (seen.has(imported)) continue;
            seen.add(imported);
            const found = studioCode(imported);
            if (found !== undefined) pending.push(found);
        }
    }
    return undefined;
}

/** `iconImport`'s `studioCode` from the code folder, given the synced studios' files by element id. */
export function localStudioCode(
    files: Files,
    codeDir: string,
    studioFiles: Readonly<Record<string, string>>
): (imported: string) => string | undefined {
    return (imported) => {
        const file = studioFiles[imported] ?? (imported.endsWith(".fs") ? imported : undefined);
        const path = file ? join(codeDir, file) : undefined;
        return path !== undefined && files.stat(path)?.isFile ? files.readText(path) : undefined;
    };
}

/** The local `.svg` a feature's `"Icon"` imports, given the synced images' and studios' files by element id. */
export function iconFile(
    files: Files,
    code: string,
    codeDir: string,
    imageFiles: Readonly<Record<string, string>>,
    studioFiles: Readonly<Record<string, string>>
): string | undefined {
    const imported = iconImport(code, localStudioCode(files, codeDir, studioFiles));
    if (imported === undefined) return undefined;
    const path = join(codeDir, imageFiles[imported] ?? imported);
    return extname(path).toLowerCase() === ".svg" && files.stat(path)?.isFile ? path : undefined;
}

/** What the app shows of a feature, from its code. */
export interface FeatureEntry {
    studioElementId: string;
    featureType: string;
    name: string;
    description: string;
    version: string;
    autoAssembly: boolean;
    simplification: boolean;
    sourceUrl?: string;
}

/** A feature's entry; undefined when its code exports no `defineFeature`, which the app can't add. */
export function featureEntry(options: {
    code: string;
    studioElementId: string;
    fallbackName: string;
    version: string;
    sourceUrl: string | null | undefined;
}): FeatureEntry | undefined {
    const { code } = options;
    const constant = featureType(code);
    if (constant === undefined) return undefined;
    const entry: FeatureEntry = {
        studioElementId: options.studioElementId,
        featureType: constant,
        name: featureTypeName(code) || options.fallbackName,
        description: featureDescription(code),
        version: options.version,
        autoAssembly: supportsAutoAssembly(code),
        simplification: supportsSimplification(code)
    };
    if (options.sourceUrl) entry.sourceUrl = options.sourceUrl;
    return entry;
}
