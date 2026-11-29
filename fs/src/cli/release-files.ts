/**
 * Releases asked for by files in the repo, which run once their branch is merged into the main branch.
 *
 * A branch asks for a release by adding a file to `releases/` (see docs/featurescripts/fs-cli.md#release-files),
 * reviewed with its code:
 *
 *     # releases/frame-hubs.toml
 *     name = "robotFrame"         # a FeatureScript or a part set, as `fs release NAME` takes it
 *     bump = "minor"              # major, minor, or patch
 *     description = "Adds hubs"   # internal, as `--description`
 *
 * `fs releases --run`, on the main branch once it's what origin has, runs each (to its frontend document), deletes its
 * file, and commits what the releases recorded. Each is a soft release: its frontend isn't versioned until
 * `fs publish`. Without a publish branch, `hard = true` makes one hard, but never a FeatureScript's first.
 */

import { parse as parseToml } from "smol-toml";
import type { Config } from "./config.ts";
import { addedIn } from "./git.ts";
import { loadReleased, loadStudioFiles } from "./state.ts";
import { VersionType } from "./versions.ts";
import type { Files } from "../util/files.ts";
import { basename, join, relativeTo, stem } from "../util/path.ts";
import { repr } from "../util/py-json.ts";

export const RELEASES_FOLDER = "releases";
const KEYS = ["name", "bump", "description", "hard"];

export class ReleaseFileError extends Error {}

export class ReleaseFile {
    constructor(
        public path: string,
        /** What it releases: a FeatureScript or a part set, as `fs release NAME` takes it. */
        public name: string,
        public bump: VersionType | undefined,
        public description: string,
        /** A hard release, which versions the frontend too; soft otherwise. */
        public hard = false,
        /** The commit that added it, so a file of the same name asking for a later release isn't taken for this one. */
        public added: string | undefined = undefined
    ) {}

    /** Ends the description of what it releases, so a release Onshape already has is found again. */
    get marker(): string {
        const added = this.added ? ` ${this.added.slice(0, 12)}` : "";
        return `[${RELEASES_FOLDER}/${basename(this.path)}${added}]`;
    }

    get described(): string {
        return `${this.description} ${this.marker}`.trim();
    }
}

export function folder(config: Config): string {
    return join(config.root, RELEASES_FOLDER);
}

/** Every release file, in name order, which is the order they run in. */
export function pending(files: Files, config: Config): ReleaseFile[] {
    if (!files.stat(folder(config))?.isDirectory) return [];
    const root = files.resolve(folder(config));
    return files
        .walk(folder(config), ".toml")
        .filter((path) => !relativeTo(path, root).includes("/"))
        .sort()
        .map((path) => load(files, config, path));
}

/**
 * Whether `script` (a FeatureScript, by its name or file, as `fs release` takes it) has never been released, by
 * fs-studios.json's released tabs (no API calls). A script it doesn't know isn't, here: releasing it says why.
 */
export function isFirstRelease(config: Config, script: string): boolean {
    const released = loadReleased(config.studiosPath);
    const matches = [...loadStudioFiles(config.studiosPath)]
        .filter(([, file]) => stem(file) === script || script.replace(/\\/g, "/").endsWith(file))
        .map(([elementId]) => elementId);
    return matches.length > 0 && !matches.some((elementId) => released.has(elementId));
}

export function load(files: Files, config: Config, path: string): ReleaseFile {
    const where = relativeTo(path, config.root);
    let data: Record<string, unknown>;
    try {
        data = parseToml(files.readText(path)) as Record<string, unknown>;
    } catch (error) {
        throw new ReleaseFileError(`${where} isn't valid TOML: ${(error as Error).message}`);
    }
    const unknown = Object.keys(data).filter((key) => !KEYS.includes(key));
    if (unknown.length) {
        throw new ReleaseFileError(
            `${where} has unknown keys: ${unknown.sort().join(", ")} (it takes ${[...KEYS].sort().join(", ")}).`
        );
    }
    const name = data.name;
    if (typeof name !== "string" || !name) {
        throw new ReleaseFileError(
            `${where} must name what it releases: a FeatureScript or a part set (name = "robotFrame").`
        );
    }
    const bump = data.bump;
    const bumps = Object.values(VersionType) as unknown[];
    if (bump !== undefined && !bumps.includes(bump)) {
        throw new ReleaseFileError(`${where}: bump is major, minor, or patch, not ${repr(bump)}.`);
    }
    const held = config.held[name] || config.held[stem(name)];
    if (held) throw new ReleaseFileError(`${where}: ${name} is held back from release ([held] in fs.toml): ${held}`);
    const partSet = config.partSet(name);
    const hard = data.hard ?? false;
    if (typeof hard !== "boolean") throw new ReleaseFileError(`${where}: hard is true or false.`);
    if (hard && config.publishBranch !== null && config.publishBranch !== config.mainBranch) {
        throw new ReleaseFileError(
            `${where}: releases on ${config.mainBranch} are soft, and ${config.publishBranch} makes them hard: leave out hard.`
        );
    }
    if (partSet !== null) {
        if (partSet.frontend === null) {
            throw new ReleaseFileError(`${where}: the ${name} part set has no frontend document ([parts.${name}] frontend).`);
        }
    } else if (hard && isFirstRelease(config, name)) {
        throw new ReleaseFileError(
            `${where}: ${name} has never been released, so its first release is soft: leave out hard, and \`fs publish\` ` +
                "versions the frontend for it once its examples are ready."
        );
    }
    const added = addedIn(config.root, path);
    return new ReleaseFile(
        path,
        name,
        bump as VersionType | undefined,
        data.description === undefined ? "" : String(data.description),
        hard,
        added ?? undefined
    );
}
