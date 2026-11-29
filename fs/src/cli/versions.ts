/**
 * Names and numbering of released FeatureScript versions.
 *
 * Versions are named "<Feature name> - v<semver>", e.g. "Robot frame - v1.2.3", and are created in the backend
 * document whenever a FeatureScript is released. A major release is a major event, typically major changes to
 * documentation or significant changes to functionality; a minor release introduces minor new features; a patch
 * fixes bugs.
 */

import semver from "semver";
import type { Version } from "./remote.ts";
import { capitalize, removeSuffix } from "../util/text.ts";

export type SemVersion = semver.SemVer;

export const START_VERSION: SemVersion = new semver.SemVer("0.0.0");

export const VersionType = { MAJOR: "major", MINOR: "minor", PATCH: "patch" } as const;
export type VersionType = (typeof VersionType)[keyof typeof VersionType];
export const VERSION_TYPES: VersionType[] = ["major", "minor", "patch"];

/** Converts a camel case studio name to the feature's display name, e.g. robotFrame.fs -> Robot frame. */
export function featureNameFor(studioName: string): string {
    const words = removeSuffix(studioName, ".fs").match(/[a-zA-Z][^A-Z]*/g);
    if (!words) return studioName;
    return [capitalize(words[0]!), ...words.slice(1).map((word) => word.toLowerCase())].join(" ");
}

/** A version as Python's semver prints it, with its build metadata. */
export function formatVersion(version: SemVersion): string {
    return version.version + (version.build.length ? "+" + version.build.join(".") : "");
}

export function parseSemVersion(text: string): SemVersion {
    return new semver.SemVer(text);
}

export function versionName(featureName: string, version: SemVersion): string {
    return `${featureName} - v${formatVersion(version)}`;
}

export class ReleasedVersion {
    constructor(
        public featureName: string,
        public version: SemVersion
    ) {}

    get name(): string {
        return versionName(this.featureName, this.version);
    }
}

const NUMBER = "(?:0|[1-9]\\d*)";
const IDENTIFIER = "(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)";
const SEMVER = `(${NUMBER}\\.${NUMBER}\\.${NUMBER}(?:-${IDENTIFIER}(?:\\.${IDENTIFIER})*)?)`;
const VERSION_NAME = new RegExp(`^(.+) - v${SEMVER}$`);

export function parseVersionName(name: string): ReleasedVersion | null {
    const match = VERSION_NAME.exec(name);
    if (match === null) return null;
    return new ReleasedVersion(match[1]!, new semver.SemVer(match[2]!));
}

/** The most recent release of a feature, given a document's versions (oldest first). */
export function latestRelease(featureName: string, versions: Version[]): ReleasedVersion | null {
    for (const version of [...versions].reverse()) {
        const released = parseVersionName(version.name);
        if (released && released.featureName === featureName) return released;
    }
    return null;
}

/** The version of the next release. */
export function nextVersion(previous: ReleasedVersion | null, bump: VersionType | null): SemVersion {
    if (bump === null) throw new Error("Pass --major, --minor, or --patch.");
    const version = previous ? previous.version : START_VERSION;
    return new semver.SemVer(semver.inc(version.version, bump)!);
}
