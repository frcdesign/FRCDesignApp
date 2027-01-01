/**
 * Loads fs's configuration from the repo's `fs.toml`.
 *
 * fs works with a few named Onshape documents (`[documents.<name>]`), each in one of three roles (see
 * `Role`), on cad.onshape.com or in an Enterprise, reached with its own keys (see
 * docs/featurescripts/fs-cli.md#documents).
 */

import { parse as parseToml } from "smol-toml";
import { Project } from "../lsp/project.ts";
import { InstancePath } from "../onshape-api/paths.ts";
import type { Files } from "../util/files.ts";
import { dirname, join } from "../util/path.ts";

export const CONFIG_FILE = "fs.toml";
export const STATE_FILE = ".fs-cache.json";
export const STUDIOS_FILE = "fs-studios.json";

export class ConfigError extends Error {}

/** What a document is for. */
export const Role = {
    /** The source of FeatureScripts and part sets, to try them out in. */
    BACKEND: "backend",
    /** User facing: numbered releases, made on the main branch, are what people use. */
    FRONTEND: "frontend"
} as const;
export type Role = (typeof Role)[keyof typeof Role];
const ROLES: Role[] = ["backend", "frontend"];

/** An Onshape document fs reads or writes: `[documents.<name>]`. */
export class Document {
    constructor(
        /** Its key in [documents], which config and commands (`--to`) name it by. */
        public name: string,
        public role: Role,
        /** The Onshape it's on: https://cad.onshape.com, or an Enterprise's own domain. */
        public baseUrl: string,
        public documentId: string,
        /** The workspace its url names; null to use its default workspace (looked up with a call). */
        public workspaceId: string | null = null,
        /** The prefix of `<keys>_API_ACCESS_KEY` and `<keys>_API_SECRET_KEY`; null for the usual keys. */
        public keys: string | null = null
    ) {}

    get url(): string {
        const url = `${this.baseUrl}/documents/${this.documentId}`;
        return this.workspaceId ? `${url}/w/${this.workspaceId}` : url;
    }

    /** Its workspace, when its url names one. */
    get instance(): InstancePath | null {
        return this.workspaceId ? new InstancePath(this.documentId, this.workspaceId) : null;
    }

    describe(): string {
        return `${this.name} (${this.url})`;
    }

    equals(other: Document | null | undefined): boolean {
        return (
            other != null &&
            other.name === this.name &&
            other.role === this.role &&
            other.baseUrl === this.baseUrl &&
            other.documentId === this.documentId &&
            other.workspaceId === this.workspaceId &&
            other.keys === this.keys
        );
    }
}

/**
 * A set of FeatureScript-backed parts, like FRCDesign's fasteners: Part Studios built from a
 * definition, whose FeatureScript only they use (see docs/featurescripts/parts.md).
 */
export class PartSet {
    constructor(
        /** Its key in [parts], which commands name it by, like `fasteners`. */
        public name: string,
        /** What its versions are named by, like `Fasteners` (`Fasteners - v1.2.0`). */
        public title: string,
        /** The folder in the code folder holding its FeatureScript and definition. */
        public folder: string,
        /** The document its releases go to; null until it has one. */
        public frontend: Document | null = null,
        /** The file in `folder` configuring its Part Studios, where the folder holds another set's too. */
        public definition: string | null = null,
        /** Raised to release it into new tabs, the old ones kept as they are (see `cutTabs`). */
        public edition = 1
    ) {}

    /** Whether the file at `path` (relative to the code folder) is the set's. */
    holds(path: string): boolean {
        return path.startsWith(this.folder + "/");
    }
}

export class Config {
    frontend: Document | null = null;
    parts: PartSet[] = [];
    /**
     * What mustn't be released to a frontend yet, by the name `fs release` takes (a FeatureScript's or a part set's),
     * with why (`[held]`): `fs release`, release files and `fs publish` hold it back.
     */
    held: Record<string, string> = {};
    /** The folders holding scripts the app sends Onshape to evaluate, each `.fs` file one lambda (`scripts`). */
    scriptDirs: string[] = [];
    /** FRCDesignApp's origins, by app (`[apps]`): where release records are posted. */
    apps: Record<string, string> = {};

    constructor(
        /** The repo root (the folder containing fs.toml). */
        public root: string,
        /** The folder Feature Studios in the backend document are mirrored to. */
        public codeDir: string,
        /** The folder holding a copy of the Onshape std library. */
        public stdDir: string,
        public documents: Document[],
        /** The backend synced with the code folder (`backend`). */
        public backendDocument: Document,
        /** The repo's GitHub url, which released FeatureScripts link to as their source. */
        public github: string | null = null,
        /** The git branch releases to frontends run on, once it's what origin has; null for any branch. */
        public mainBranch: string | null = null,
        /** The git branch soft releases are published on (`fs publish`); null for `mainBranch`. */
        public publishBranch: string | null = null,
        /** The `.svg` FRCDesignApp shows for a released feature with no icon of its own. */
        public defaultIcon: string | null = null
    ) {}

    /** The backend's workspace. */
    get backend(): InstancePath {
        return this.backendDocument.instance!;
    }

    /** The document of that name, which must be in one of `roles`. */
    findDocument(name: string, ...roles: Role[]): Document {
        const found = this.documents.find((document) => document.name === name);
        const listed = this.documents.filter((document) => roles.includes(document.role)).map((d) => d.name);
        const kinds = roles.map((role) => `${role} document`).join(" or ");
        if (found === undefined) {
            throw new ConfigError(`No document named ${name} in [documents] (its ${kinds}s: ${listed.join(", ") || "none"}).`);
        }
        if (!roles.includes(found.role)) {
            throw new ConfigError(`${name} is a ${found.role} document, not a ${kinds} (${listed.join(", ") || "none"}).`);
        }
        return found;
    }

    findPartSet(name: string): PartSet {
        const found = this.partSet(name);
        if (found === null) {
            const names = this.parts.map((partSet) => partSet.name).join(", ") || "none";
            throw new ConfigError(`No part set named ${name} in [parts] (there's ${names}).`);
        }
        return found;
    }

    partSet(name: string): PartSet | null {
        return this.parts.find((partSet) => partSet.name === name) ?? null;
    }

    /** The first part set holding a file (relative to the code folder); null for user-facing FeatureScript. */
    partSetFor(path: string): PartSet | null {
        return this.parts.find((partSet) => partSet.holds(path)) ?? null;
    }

    /** The local (untracked) record of when each Feature Studio was last synced. */
    get statePath(): string {
        return join(this.root, STATE_FILE);
    }

    /** The checked in map of element ids to files in the code folder. */
    get studiosPath(): string {
        return join(this.root, STUDIOS_FILE);
    }

    project(files: Files): Project {
        const partDirs = [...new Set(this.parts.map((partSet) => join(this.codeDir, partSet.folder)))];
        return new Project(files, this.root, this.codeDir, this.studiosPath, this.stdDir, this.scriptDirs, partDirs);
    }
}

/** The closest directory at or above start holding fs.toml. */
export function findRoot(files: Files, start: string): string {
    let directory = files.resolve(start);
    for (;;) {
        if (files.stat(join(directory, CONFIG_FILE))?.isFile) return directory;
        const parent = dirname(directory);
        if (parent === directory) break;
        directory = parent;
    }
    throw new ConfigError(`Could not find a ${CONFIG_FILE} in ${files.resolve(start)} or any of its parents.`);
}

export function loadConfig(files: Files, start: string): Config {
    const root = findRoot(files, start);
    return parseConfig(root, read(files, join(root, CONFIG_FILE)));
}

/** The project containing path, if it's inside a code folder or a scripts folder. */
export function findProject(files: Files, path: string): Project | null {
    let config: Config;
    try {
        config = loadConfig(files, files.stat(path)?.isDirectory ? path : dirname(path));
    } catch (error) {
        if (error instanceof ConfigError) return null;
        throw error;
    }
    const project = config.project(files);
    return project.contains(path) || project.isScript(path) ? project : null;
}

/** The project whose copy of std (`stdDir`) path is in, if any. */
export function findStdProject(files: Files, path: string): Project | null {
    let config: Config;
    try {
        config = loadConfig(files, files.stat(path)?.isDirectory ? path : dirname(path));
    } catch (error) {
        if (error instanceof ConfigError) return null;
        throw error;
    }
    const project = config.project(files);
    return project.inStd(path) ? project : null;
}

type Table = Record<string, unknown>;

function isTable(value: unknown): value is Table {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseConfig(root: string, data: Table): Config {
    const entries = data.documents ?? {};
    if (!isTable(entries) || !Object.values(entries).every(isTable)) {
        throw new ConfigError("[documents] must hold a table for each document.");
    }
    const documents = Object.entries(entries).map(([name, entry]) => parseDocument(name, entry as Table));
    const ids = new Map<string, string>();
    for (const document of documents) {
        const other = ids.get(document.documentId);
        if (other === undefined) ids.set(document.documentId, document.name);
        else if (other !== document.name) {
            throw new ConfigError(`[documents] ${other} and ${document.name} are the same document.`);
        }
    }
    const path = (data.path as string | undefined) ?? "featurescripts";
    const config = new Config(
        root,
        join(root, path),
        join(root, (data.std as string | undefined) ?? "std"),
        documents,
        parseBackend(data, documents),
        typeof data.github === "string" ? data.github.replace(/\/+$/, "") : null,
        (data.main_branch as string | undefined) ?? null,
        (data.publish_branch as string | undefined) ?? null,
        typeof data.default_icon === "string" ? join(root, path, data.default_icon) : null
    );
    config.held = parseHeld(data.held ?? {});
    config.scriptDirs = parseScripts(data.scripts ?? []).map((folder) => join(root, folder));
    config.apps = parseApps(data.apps ?? {});
    if ("frontend" in data) config.frontend = named(config, "frontend", data.frontend, Role.FRONTEND);
    const parts = data.parts ?? {};
    if (!isTable(parts)) throw new ConfigError("[parts] must hold a table for each part set.");
    config.parts = Object.entries(parts).map(([name, entry]) => parsePartSet(config, name, entry));
    return config;
}

function parseScripts(folders: unknown): string[] {
    if (!Array.isArray(folders) || !folders.every((folder) => typeof folder === "string" && folder)) {
        throw new ConfigError("scripts must list folders, like [\"src/backend\"].");
    }
    return folders as string[];
}

function parseApps(entries: unknown): Record<string, string> {
    const origin = /^https?:\/\/[^/]+$/;
    if (!isTable(entries) || !Object.values(entries).every((url) => typeof url === "string" && origin.test(url))) {
        throw new ConfigError('[apps] maps each app to its origin, like staging = "https://staging.frcdesign.org".');
    }
    return { ...(entries as Record<string, string>) };
}

function parseHeld(entries: unknown): Record<string, string> {
    if (!isTable(entries) || !Object.values(entries).every((why) => typeof why === "string" && why)) {
        throw new ConfigError("[held] maps each name held back from release to why, as a string.");
    }
    return { ...(entries as Record<string, string>) };
}

const URL_PATTERN =/^(https:\/\/[a-z0-9-]+\.onshape\.com)\/documents\/(\w+)(?:\/w\/(\w+))?\/?$/;

function parseDocument(name: string, entry: Table): Document {
    const where = `[documents.${name}]`;
    const unknown = Object.keys(entry).filter((key) => !["role", "url", "keys"].includes(key));
    if (unknown.length) {
        throw new ConfigError(`${where} has unknown keys: ${unknown.sort().join(", ")} (it takes role, url, and keys).`);
    }
    const role = entry.role;
    if (!ROLES.includes(role as Role)) throw new ConfigError(`${where} role must be ${ROLES.join(", ")}.`);
    const url = entry.url;
    const found = typeof url === "string" ? URL_PATTERN.exec(url) : null;
    if (found === null) {
        throw new ConfigError(
            `${where} url must be its url, like https://cad.onshape.com/documents/<id>/w/<id> (the workspace is ` +
                "optional, except for the backend)."
        );
    }
    const keys = entry.keys;
    if (keys !== undefined && (typeof keys !== "string" || !/^[A-Z][A-Z0-9_]*$/.test(keys))) {
        throw new ConfigError(`${where} keys must be the prefix of its keys' variables, like FRCDESIGN.`);
    }
    return new Document(name, role as Role, found[1]!, found[2]!, found[3] ?? null, (keys as string | undefined) ?? null);
}

function named(config: Config, where: string, name: unknown, role: Role): Document {
    if (typeof name !== "string" || name.includes("/")) {
        throw new ConfigError(`${where} must name a ${role} document in [documents].`);
    }
    try {
        return config.findDocument(name, role);
    } catch (error) {
        if (error instanceof ConfigError) throw new ConfigError(`${where}: ${error.message}`);
        throw error;
    }
}

function parseBackend(data: Table, documents: Document[]): Document {
    const backends = documents.filter((document) => document.role === Role.BACKEND);
    const name = data.backend;
    let found: Document | undefined;
    if (name === undefined) {
        if (backends.length !== 1) {
            throw new ConfigError(
                "backend must name the backend document (the one synced with the code folder) in [documents]."
            );
        }
        found = backends[0];
    } else {
        found = backends.find((document) => document.name === name);
        if (found === undefined) {
            const names = backends.map((document) => document.name).join(", ") || "none";
            throw new ConfigError(`backend must name a backend document in [documents] (${names}).`);
        }
    }
    if (found!.workspaceId === null) {
        throw new ConfigError(`[documents.${found!.name}] url must name its workspace (/w/<id>): it's the backend.`);
    }
    return found!;
}

function parsePartSet(config: Config, name: string, entry: unknown): PartSet {
    const where = `[parts.${name}]`;
    if (!isTable(entry)) throw new ConfigError(`${where} must be a table.`);
    const unknown = Object.keys(entry).filter((key) => !["title", "folder", "definition", "frontend", "edition"].includes(key));
    if (unknown.length) {
        throw new ConfigError(
            `${where} has unknown keys: ${unknown.sort().join(", ")} (it takes title, folder, definition, frontend, and edition).`
        );
    }
    const folder = entry.folder;
    if (typeof folder !== "string" || !folder.replace(/^\/+|\/+$/g, "")) {
        throw new ConfigError(`${where} folder must name the folder holding its FeatureScript.`);
    }
    const title = entry.title;
    if (typeof title !== "string" || !title) throw new ConfigError(`${where} title must name its versions, like Fasteners.`);
    const definition = entry.definition;
    if (
        definition !== undefined &&
        (typeof definition !== "string" || !definition.endsWith(".ts") || definition.includes("/"))
    ) {
        throw new ConfigError(`${where} definition must name a .ts file in its folder, like fastenerTables.ts.`);
    }
    const frontend = "frontend" in entry ? named(config, `${where} frontend`, entry.frontend, Role.FRONTEND) : null;
    if (frontend !== null && frontend.equals(config.frontend)) {
        throw new ConfigError(`${where} frontend is FeatureScripts' frontend; a part set's releases go to a document of their own.`);
    }
    const edition = entry.edition ?? 1;
    if (typeof edition !== "number" || !Number.isInteger(edition) || edition < 1) {
        throw new ConfigError(`${where} edition must be a whole number, from 1.`);
    }
    return new PartSet(name, title, folder.replace(/^\/+|\/+$/g, ""), frontend, (definition as string | undefined) ?? null, edition);
}

function read(files: Files, path: string): Table {
    try {
        return parseToml(files.readText(path)) as Table;
    } catch (error) {
        throw new ConfigError(`Failed to parse ${path}: ${(error as Error).message}`);
    }
}
