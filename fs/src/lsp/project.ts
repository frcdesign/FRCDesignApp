/**
 * Cross-file analysis of the FeatureScripts in a repo.
 *
 * Feature Studios import each other by path in the code folder (`import(path : "core/utils.fs", ...)`).
 * Code copied from Onshape imports by element id, which fs-studios.json (checked in) maps to files.
 * Either resolves to a file: for Go to Definition and Find References across files, and for
 * diagnostics about names which aren't defined anywhere and imports which aren't used.
 *
 * Files are re-read when they change, and open editors can overlay their unsaved contents.
 */

import { diagnostics as syntaxDiagnostics } from "./diagnostics.ts";
import {
    COMMON_STD,
    Import,
    Module,
    STD_PREFIX,
    TOP_LEVEL_KINDS
} from "./module.ts";
import type { AstNode } from "./parser.ts";
import { KEYWORDS, Token } from "./scanner.ts";
import { ImportedNames } from "./semantic.ts";
import { parseSignature } from "./signatures.ts";
import { builtInType, stdlib } from "./stdlib.ts";
import {
    type Declaration,
    FUNCTION_NODE_TYPES,
    type NodeTypes,
    bisectLeft,
    pushTo
} from "./symbol-index.ts";
import { wordingProblems } from "./wording.ts";
import { getCloseMatches } from "../util/difflib.ts";
import type { Files } from "../util/files.ts";
import { basename, comparePaths, isInside, join, relativeTo } from "../util/path.ts";
import { escapeRegExp, removePrefix, sorted } from "../util/text.ts";

export { COMMON_STD, Import, Module, STD_PREFIX } from "./module.ts";

const FEATURE_TYPES: NodeTypes = new Set(["FeatureDeclaration"]);

// Identifiers FeatureScript treats specially which aren't declared anywhere
const IMPLICIT_NAMES = new Set(["silent"]);
// Kinds of top-level declarations which can't share a name with anything else; functions,
// predicates, and operators can be overloaded
const UNIQUE_KINDS = new Set(["variable", "feature", "enum", "type"]);
const STD_UNIQUE_KINDS = new Set(["constant", "enum", "type", "unit"]);
// Annotation keys whose values name a function (in the file, or one it imports) by its name
const FUNCTION_ANNOTATION_KEYS = new Set(["Manipulator Change Function", "Editing Logic Function"]);
// Kinds of declarations which may share names, as overloads with different parameter types
const CALLABLE_KINDS = new Set(["function", "predicate"]);
// The arguments Onshape passes editing logic, in order
export const EDITING_LOGIC_ARGUMENTS = [
    "context",
    "id",
    "oldDefinition",
    "definition",
    "isCreating",
    "specifiedParameters",
    "hiddenBodies",
    "clickedButton"
];
const ASSIGNMENT_OPERATORS = new Set(["=", "+=", "-=", "*=", "/=", "~=", "||=", "&&="]);
// Annotation keys whose values (or values in an array) name a member of a std enum, e.g. `"UIHint" : ["SHOW_LABEL"]`
const ENUM_ANNOTATION_KEYS: Record<string, string> = { UIHint: "UIHint" };

// The annotation keys Onshape knows: std's, and a few std doesn't use. Others are ignored, so a
// misspelled one (like "Driving query" for "Driven query") silently does nothing.
export const ANNOTATION_KEYS = new Set([
    "Abbreviation", "AdditionalBoxSelectFilter", "Collapsed By Default", "Column Name", "ComputedConfigurationInputs",
    "Default", "Deprecated", "Description", "Description Image", "Driven query", "Driving Parameter",
    "Editing Logic Function", "Feature Name Template", "Feature Type Description", "Feature Type Name", "Filter",
    "Filter Selector", "Group Name", "Hidden", "Icon", "Item label template", "Item name", "Library Definition",
    "Lookup Table", "Lookup Table Path", "Manipulator Change Function", "MaxLength", "MaxNumberOfPicks", "Message",
    "MinLength", "Name", "Parameter Library Purpose Id", "Property Function Name", "Show labels only",
    "Table Type Name", "Tolerance Type Name", "Tooltip Template", "UIHint", "message", "showDefaultAlignmentPoints",
    // Ours, which Onshape ignores: the function editing logic sets a hidden parameter from (see `setByProblems`)
    "Set By",
    // Ours, which Onshape ignores: what a feature supports, for FRCDesignApp (see `supportAnnotationProblems`)
    "Auto Assembly", "Simplification"
]);
// Our feature annotation keys saying what a feature supports, and what it must do for each
const SUPPORT_ANNOTATION_KEYS: Record<string, [string, string]> = {
    "Auto Assembly": [
        "declares no parts (it never calls declarePart, from core/autoAssembly.fs)",
        "declares parts"
    ],
    Simplification: [
        "doesn't allow simplification (its precondition never calls simplificationPredicate, from core/simplify.fs)",
        "allows simplification"
    ]
};
const DECLARE_PART = "declarePart";
// The std predicates which declare parameters, and the types of the parameters they declare
export const PARAMETER_PREDICATES: Record<string, string> = {
    isLength: "length",
    isAngle: "angle",
    isInteger: "integer",
    isReal: "number",
    isAnything: "anything",
    isButton: "button"
};

export type Severity = "error" | "warning" | "info";

export class Problem {
    constructor(
        public start: number,
        public end: number,
        public severity: Severity,
        public message: string,
        public code: string,
        public unnecessary = false
    ) {}
}

/** A parameter a feature's precondition declares. */
export interface FeatureParameter {
    name: string;
    /** Its type (`Program`, `LookupTablePath`), or for isLength and the like, "length" and so on */
    type: string | null;
    /** Its annotation's literal "Name" */
    label: string | null;
    /** "horizontal", "hidden", or "shown" (see `declaredParameters`) */
    kind: string;
    /** Where it's declared: the feature's file, or a predicate's */
    module: Module;
    /** Its name, where it's declared */
    token: Token;
    /** How it's declared, on `definition`: `definition.x is Program` or `isLength(definition.x, ...)` */
    declaration: string;
    /** Its annotation's "Set By" string, naming the function editing logic sets it from */
    setBy: Token | null;
}

/** How a top-level declaration is used across the project. */
export class Usage {
    constructor(
        public module: Module,
        public declaration: Declaration,
        public exported: boolean,
        public localUses: number,
        public otherFiles: Module[],
        public namedInStrings: boolean
    ) {}

    get unused(): boolean {
        return !(this.localUses || this.otherFiles.length || this.namedInStrings);
    }
}

/** A declaration visible in a module through one of its imports. */
export interface Provider {
    /** The import in the module which makes it visible */
    via: Import;
    module: Module;
    declaration: Declaration;
}

export type Providers = Map<string, Provider[]>;
export type Found = [Module, Declaration];
type Write = [key: string, isSuffix: boolean, module: Module, token: Token, fn: string];

export class RenameError extends Error {}

function key(...parts: (string | number | null | undefined)[]): string {
    return parts.join("\u0000");
}

// Modules parsed from files (not overlays), by resolved path, with the file's stat key when parsed:
// shared by every Project with the same Files, as parsing std takes seconds, and the fs CLI (and its
// tests) make a Project per command
const fileModules = new WeakMap<Files, Map<string, [string, Module]>>();

/** The FeatureScripts in a repo's code folder (see fs.toml). */
export class Project {
    overlays = new Map<string, string>();
    private moduleCache = new Map<string, [string, Module]>();
    private elementIdCache: [string, Map<string, string>] | null = null;
    private preconditionPredicateCache: [Module[], Set<string>] | null = null;
    // The functions each feature's definition reaches, by (path, feature start), for the modules as they were
    private reachCache: [Module[], Map<string, [Module, AstNode, string][]>] | null = null;
    // The keys each feature's definition can have (see `featureKeys`), by (path, feature start), as reachCache
    private featureKeyCache = new Map<string, Set<string>>();
    // Whether each std predicate declares parameters which can be toleranced (see stdTolerant)
    private stdTolerantCache = new Map<string, boolean>();
    // While a snapshot is taken (see `snapshot`): how deep, and its files, resolved paths, and modules
    private snapshotDepth = 0;
    private snapshotFiles: string[] | null = null;
    private snapshotPaths = new Map<string, string>();
    private snapshotModules = new Map<string, Module | null>();
    private snapshotProviders = new Map<Module, [Providers, boolean]>();

    constructor(
        public files: Files,
        public root: string,
        public codeDir: string,
        public studiosPath: string,
        /** A copy of the std library's source (see `fs pull-std`), if there is one */
        public stdDir: string | null = null,
        /** The folders holding scripts Onshape evaluates (see `Module.script`) */
        public scriptDirs: string[] = [],
        /** The folders holding part sets' FeatureScript (see `isPart`) */
        public partDirs: string[] = []
    ) {}

    /** Whether path is in the project's copy of std. */
    inStd(path: string): boolean {
        if (this.stdDir === null) return false;
        return isInside(this.resolvePath(this.stdDir), this.resolvePath(path));
    }

    /**
     * Treats the files as unchanged while it's taken, so they're listed, resolved, and checked for
     * changes once (rather than by every lookup, which made checking a file take seconds). Take one
     * around each batch of work, like a request or publishing diagnostics.
     */
    snapshot<T>(work: () => T): T {
        this.snapshotDepth++;
        try {
            return work();
        } finally {
            this.snapshotDepth--;
            if (this.snapshotDepth === 0) {
                this.snapshotFiles = null;
                this.snapshotPaths.clear();
                this.snapshotModules.clear();
                this.snapshotProviders.clear();
            }
        }
    }

    resolvePath(path: string): string {
        if (!this.snapshotDepth) return this.files.resolve(path);
        let resolved = this.snapshotPaths.get(path);
        if (resolved === undefined) {
            resolved = this.files.resolve(path);
            this.snapshotPaths.set(path, resolved);
        }
        return resolved;
    }

    contains(path: string): boolean {
        const codeDir = this.resolvePath(this.codeDir);
        const resolved = this.resolvePath(path);
        return resolved === codeDir || isInside(codeDir, resolved);
    }

    /**
     * Whether path is a part set's, whose messages aren't checked or listed: its configuration is meant to offer only
     * what builds, so that nobody sees one.
     */
    isPart(path: string): boolean {
        const resolved = this.resolvePath(path);
        return this.partDirs.some((folder) => isInside(this.resolvePath(folder), resolved));
    }

    /** Whether path is a script Onshape evaluates: a `.fs` file in a scripts folder. */
    isScript(path: string): boolean {
        if (!path.endsWith(".fs")) return false;
        const resolved = this.resolvePath(path);
        return this.scriptDirs.some((folder) => isInside(this.resolvePath(folder), resolved));
    }

    // Files

    /** The scripts Onshape evaluates, which nothing imports and `fs` never pushes. */
    scriptFiles(): string[] {
        const paths = new Set<string>();
        for (const folder of this.scriptDirs) {
            if (!this.files.stat(folder)?.isDirectory) continue;
            for (const path of this.files.walk(folder, ".fs")) paths.add(this.files.resolve(path));
        }
        for (const path of this.overlays.keys()) if (this.isScript(path)) paths.add(path);
        return [...paths].sort(comparePaths);
    }

    scriptModules(): Module[] {
        return this.scriptFiles().flatMap((path) => this.module(path) ?? []);
    }

    listFiles(): string[] {
        if (this.snapshotFiles !== null) return this.snapshotFiles;
        if (!this.files.stat(this.codeDir)?.isDirectory) return [];
        const paths = new Set(this.files.walk(this.codeDir, ".fs").map((path) => this.files.resolve(path)));
        for (const path of this.overlays.keys()) if (this.contains(path)) paths.add(path);
        const files = [...paths].sort(comparePaths);
        if (this.snapshotDepth) this.snapshotFiles = files;
        return files;
    }

    modules(): Module[] {
        const modules: Module[] = [];
        for (const path of this.listFiles()) {
            const module = this.module(path);
            if (module) modules.push(module);
        }
        return modules;
    }

    module(path: string): Module | null {
        if (this.snapshotDepth && this.snapshotModules.has(path)) return this.snapshotModules.get(path)!;
        const module = this.loadModule(path);
        if (this.snapshotDepth) this.snapshotModules.set(path, module);
        return module;
    }

    private loadModule(path: string): Module | null {
        path = this.resolvePath(path);
        let source: string | null = null;
        let cacheKey: string;
        const overlay = this.overlays.get(path);
        if (overlay !== undefined) {
            source = overlay;
            cacheKey = "overlay\u0000" + overlay;
        } else {
            const stat = this.files.stat(path);
            if (stat === null || !stat.isFile) return null;
            cacheKey = stat.key;
        }
        const cached = this.moduleCache.get(path);
        if (cached && cached[0] === cacheKey) return cached[1];
        const script = this.isScript(path);
        const relative = this.inStd(path)
            ? // As std's files import each other
              STD_PREFIX + relativeTo(path, this.resolvePath(this.stdDir!))
            : relativeTo(path, this.resolvePath(script ? this.root : this.codeDir));
        let shared = fileModules.get(this.files);
        if (!shared) {
            shared = new Map();
            fileModules.set(this.files, shared);
        }
        const sharedEntry = source === null ? shared.get(path) : undefined;
        let module: Module;
        if (
            sharedEntry &&
            sharedEntry[0] === cacheKey &&
            sharedEntry[1].relative === relative &&
            sharedEntry[1].script === script
        ) {
            module = sharedEntry[1];
        } else {
            if (source === null) source = this.files.readText(path);
            module = new Module(path, relative, source, script);
            if (overlay === undefined) shared.set(path, [cacheKey, module]);
        }
        this.moduleCache.set(path, [cacheKey, module]);
        return module;
    }

    /** Maps element ids to the files synced with them, from the fs CLI's fs-studios.json. */
    elementIds(): Map<string, string> {
        const stat = this.files.stat(this.studiosPath);
        if (stat === null) return new Map();
        if (this.elementIdCache && this.elementIdCache[0] === stat.key) return this.elementIdCache[1];
        let ids = new Map<string, string>();
        try {
            const studios = JSON.parse(this.files.readText(this.studiosPath)).studios as Record<string, string>;
            for (const [elementId, file] of Object.entries(studios)) {
                if (typeof file !== "string") throw new TypeError("not a path");
                ids.set(elementId, this.files.resolve(join(this.codeDir, file)));
            }
        } catch {
            ids = new Map();
        }
        this.elementIdCache = [stat.key, ids];
        return ids;
    }

    // Imports

    resolve(imported: Import): Module | null {
        if (imported.codePath) return this.module(join(this.codeDir, imported.codePath));
        const elementId = imported.elementId;
        if (elementId === null) return null;
        const path = this.elementIds().get(elementId);
        return path ? this.module(path) : null;
    }

    /**
     * A module of the copy of std, by its name (e.g. "extrude.fs", or "onshape/std/extrude.fs" as
     * it's imported), parsed when it's first needed (and again when it changes).
     */
    stdModule(name: string): Module | null {
        if (this.stdDir === null) return null;
        return this.module(join(this.stdDir, removePrefix(name, STD_PREFIX)));
    }

    /**
     * Everything a module exports, including what it re-exports with `export import`. Returns the
     * declarations by name, and whether it re-exports the std library.
     */
    exportedNames(module: Module, seen: Set<string> = new Set()): [Map<string, Found[]>, boolean] {
        seen.add(module.path);
        const names = new Map<string, Found[]>();
        for (const [name, declarations] of module.exports) {
            names.set(name, declarations.map((declaration) => [module, declaration] as Found));
        }
        let exportsStd = false;
        for (const imported of module.imports) {
            if (!imported.exported || imported.namespace) continue;
            if (imported.isStd) {
                exportsStd = true;
                continue;
            }
            const target = this.resolve(imported);
            if (target === null || seen.has(target.path)) continue;
            const [more, moreStd] = this.exportedNames(target, seen);
            exportsStd = exportsStd || moreStd;
            for (const [name, declarations] of more) {
                const list = names.get(name);
                if (list) list.push(...declarations);
                else names.set(name, [...declarations]);
            }
        }
        return [names, exportsStd];
    }

    /**
     * The std modules (e.g. "geomOperations.fs") whose names a module can use: what its std imports
     * make visible, and what its imports of project files re-export.
     */
    visibleStdModules(module: Module): Set<string> {
        const library = stdlib();
        const modules = new Set<string>(module.script ? library.visibleModules(removePrefix(COMMON_STD, STD_PREFIX)) : []);
        for (const imported of module.imports) {
            if (imported.namespace) continue;
            if (imported.isStd) {
                for (const name of library.visibleModules(removePrefix(imported.path, STD_PREFIX))) modules.add(name);
                continue;
            }
            const target = this.resolve(imported);
            if (target !== null) for (const name of this.exportedStdModules(target)) modules.add(name);
        }
        return modules;
    }

    /**
     * The std modules (e.g. "tool.fs") a module re-exports with `export import`, directly or through
     * the files it re-exports, and what they re-export in turn.
     */
    exportedStdModules(module: Module, seen: Set<string> = new Set()): Set<string> {
        seen.add(module.path);
        const library = stdlib();
        const modules = new Set<string>();
        for (const imported of module.imports) {
            if (!imported.exported || imported.namespace) continue;
            if (imported.isStd) {
                for (const name of library.visibleModules(removePrefix(imported.path, STD_PREFIX))) modules.add(name);
                continue;
            }
            const target = this.resolve(imported);
            if (target !== null && !seen.has(target.path)) {
                for (const name of this.exportedStdModules(target, seen)) modules.add(name);
            }
        }
        return modules;
    }

    /** The names a module can use from its imports, and whether it can use the std library. */
    providers(module: Module): [Providers, boolean] {
        if (this.snapshotDepth) {
            let cached = this.snapshotProviders.get(module);
            if (cached === undefined) {
                cached = this.computeProviders(module);
                this.snapshotProviders.set(module, cached);
            }
            return cached;
        }
        return this.computeProviders(module);
    }

    private computeProviders(module: Module): [Providers, boolean] {
        const names: Providers = new Map();
        let seesStd = module.script;
        for (const imported of module.imports) {
            if (imported.namespace) continue;
            if (imported.isStd) {
                seesStd = true;
                continue;
            }
            const target = this.resolve(imported);
            if (target === null) continue;
            const [exported, exportsStd] = this.exportedNames(target);
            seesStd = seesStd || exportsStd;
            for (const [name, declarations] of exported) {
                for (const [owner, declaration] of declarations) {
                    pushTo(names, name, { via: imported, module: owner, declaration });
                }
            }
        }
        return [names, seesStd];
    }

    /** The names a module can use from its imports, for semantic highlighting. */
    importedNames(module: Module): ImportedNames {
        const [providers] = this.providers(module);
        const imported = new ImportedNames();
        for (const [name, provided] of providers) {
            const provider = provided[0]!;
            const declaration = provider.declaration;
            if (declaration.kind === "variable") {
                const variable = provider.module.parsed.variables.get(name);
                imported.names.set(name, ["variable", Boolean(variable && variable.readonly)]);
            } else if (["feature", "function", "predicate", "enum", "type"].includes(declaration.kind)) {
                imported.names.set(name, [declaration.kind as "feature", false]);
            }
            if (declaration.kind === "enum") {
                imported.enumMembers.set(name, new Set(provider.module.parsed.enumMembers.get(name) ?? []));
            }
        }
        return imported;
    }

    /** The modules which import module directly. */
    importers(module: Module): Module[] {
        return this.modules().filter((other) =>
            other.imports.some((imported) => this.resolve(imported) === module)
        );
    }

    // Navigation

    /** The declarations the token at offset refers to, in this file or one it imports. */
    definitions(module: Module, offset: number): Found[] {
        const unique = new Map<string, Found>();
        for (const [owner, declaration] of this.findDefinitions(module, offset)) {
            const id = key(owner.path, declaration.token.offset);
            if (!unique.has(id)) unique.set(id, [owner, declaration]);
        }
        return [...unique.values()];
    }

    private findDefinitions(module: Module, offset: number): Found[] {
        const token = module.index.tokenAt(offset);
        if (token === null) return [];
        if (token.kind === "string") return this.annotationFunction(module, token);
        const local = module.index.declarationForToken(token);
        if (local) return [[module, local]];
        if (!isReference(module, token)) return [];
        const index = module.index;
        const [providers] = this.providers(module);
        const previous = index.previousToken(token);
        if (previous !== null && (previous.value === "." || previous.value === "?.")) {
            // A member of an enum declared in another file
            const parent = index.previousToken(previous);
            if (parent === null) return [];
            const found: Found[] = [];
            for (const provider of providers.get(parent.value) ?? []) {
                if (provider.declaration.kind !== "enum") continue;
                for (const member of provider.module.index.declarationsByName.get(token.value) ?? []) {
                    if (member.kind === "enumMember" && member.parent === parent.value) {
                        found.push([provider.module, member]);
                    }
                }
            }
            return found;
        }
        return (providers.get(token.value) ?? []).map((provider) => [provider.module, provider.declaration]);
    }

    /** The function a string in an annotation names, e.g. `"Manipulator Change Function" : "stockManipulatorChange"`. */
    annotationFunction(module: Module, token: Token): Found[] {
        const found = annotationString(module, token);
        if (found === null || !FUNCTION_ANNOTATION_KEYS.has(found[0])) return [];
        const name = found[1];
        const local = (module.topLevel.get(name) ?? [])
            .filter((declaration) => declaration.kind === "function")
            .map((declaration) => [module, declaration] as Found);
        if (local.length) return local;
        const [providers] = this.providers(module);
        return (providers.get(name) ?? [])
            .filter((provider) => provider.declaration.kind === "function")
            .map((provider) => [provider.module, provider.declaration]);
    }

    /**
     * The declarations in the copy of std that the token at offset refers to, when it isn't declared
     * in the project: a std function, constant, enum, or type, an enum's member
     * (`BoundingType.BLIND`), or the enum member a string in an annotation names
     * (`"UIHint" : ["SHOW_LABEL"]`). Std's files are parsed as they're needed.
     */
    stdDefinitions(module: Module, offset: number): Found[] {
        const token = module.index.tokenAt(offset);
        if (token === null || this.stdDir === null) return [];
        if (token.kind === "string") {
            const found = annotationString(module, token);
            if (found === null || !(found[0] in ENUM_ANNOTATION_KEYS)) return [];
            return this.stdDeclarations(module, found[1], ENUM_ANNOTATION_KEYS[found[0]]!);
        }
        if (!isReference(module, token) || this.definitions(module, offset).length) return [];
        const previous = module.index.previousToken(token);
        if (previous !== null && (previous.value === "." || previous.value === "?.")) {
            const parent = module.index.previousToken(previous);
            return parent !== null ? this.stdDeclarations(module, token.value, parent.value) : [];
        }
        return this.stdDeclarations(module, token.value);
    }

    /** Std's declarations of name (as a member of enum, if given), preferring those module can see. */
    private stdDeclarations(module: Module, name: string, enumName: string | null = null): Found[] {
        const symbols = stdlib()
            .lookup(name)
            .filter(
                (symbol) =>
                    symbol.module &&
                    (symbol.kind === "enumMember") === (enumName !== null) &&
                    (symbol.parent ?? null) === enumName
            );
        const visible = this.stdModulesSeen(module);
        let stdModules = [...new Set(symbols.map((symbol) => symbol.module!).filter((m) => visible.has(m)))];
        if (!stdModules.length) stdModules = [...new Set(symbols.map((symbol) => symbol.module!))];
        const results: Found[] = [];
        for (const nameOfModule of stdModules) {
            const owner = this.stdModule(nameOfModule);
            if (owner === null) continue;
            if (enumName === null) {
                for (const declaration of owner.topLevel.get(name) ?? []) results.push([owner, declaration]);
            } else {
                for (const declaration of owner.index.declarationsByName.get(name) ?? []) {
                    if (declaration.kind === "enumMember" && declaration.parent === enumName) {
                        results.push([owner, declaration]);
                    }
                }
            }
        }
        return results;
    }

    /**
     * The std modules (e.g. "tool.fs") whose exports a module can use: through its imports of std,
     * and what the files it imports re-export. A std module sees itself too.
     */
    stdModulesSeen(module: Module): Set<string> {
        const library = stdlib();
        const seen = new Set<string>(
            module.relative.startsWith(STD_PREFIX) ? [removePrefix(module.relative, STD_PREFIX)] : []
        );
        for (const imported of module.imports) {
            if (imported.namespace) continue;
            if (imported.isStd) {
                for (const name of library.visibleModules(removePrefix(imported.path, STD_PREFIX))) seen.add(name);
            } else {
                const target = this.resolve(imported);
                if (target !== null) for (const name of this.exportedStdModules(target)) seen.add(name);
            }
        }
        return seen;
    }

    /** Where the project's files use std declarations. */
    private stdUses(definitions: Found[]): [Module, Token][] {
        const targets = new Set(definitions.map(([owner, declaration]) => key(owner.path, declaration.token.offset)));
        const results: [Module, Token][] = [];
        for (const name of new Set(definitions.map(([, declaration]) => declaration.name))) {
            for (const other of this.modules()) {
                for (const token of other.index.tokens) {
                    if (token.value !== name || !isReference(other, token)) continue;
                    if (
                        this.stdDefinitions(other, token.offset).some(([owner, declaration]) =>
                            targets.has(key(owner.path, declaration.token.offset))
                        )
                    ) {
                        results.push([other, token]);
                    }
                }
            }
        }
        return results;
    }

    /**
     * Every use of the declaration at offset, across every file which can see it (for std's
     * declarations, every file in the project, and the std file declaring it).
     */
    references(module: Module, offset: number, includeDeclaration = true): [Module, Token][] {
        let definitions = this.definitions(module, offset);
        if (!definitions.length) definitions = this.stdDefinitions(module, offset);
        const results: [Module, Token][] = [];
        for (const [owner, declaration] of definitions) {
            results.push(...this.referencesTo(owner, declaration, includeDeclaration));
        }
        const std = definitions.filter(([owner]) => this.inStd(owner.path));
        if (std.length) results.push(...this.stdUses(std));
        return dedupe(results);
    }

    /**
     * The files of released Feature Studios (fs-studios.json's `released`), whose features' constants
     * documents store, so they're never renamed.
     */
    releasedPaths(): Set<string> {
        let data: { studios?: Record<string, string>; released?: string[] };
        try {
            data = JSON.parse(this.files.readText(this.studiosPath));
        } catch {
            return new Set();
        }
        const studios = data.studios ?? {};
        return new Set(
            (data.released ?? [])
                .filter((elementId) => elementId in studios)
                .map((elementId) => this.files.resolve(join(this.codeDir, studios[elementId]!)))
        );
    }

    /**
     * The (start, end) offsets to replace with newName, by file, to rename what the token at offset
     * declares or refers to, everywhere it's used. Throws RenameError if it can't be renamed: std's
     * names, released features' constants, and names which would clash.
     */
    renameEdits(module: Module, offset: number, newName: string): Map<string, [number, number][]> {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(newName) || KEYWORDS.has(newName)) {
            throw new RenameError(`${newName} isn't a valid name.`);
        }
        const definitions = this.definitions(module, offset);
        if (!definitions.length) {
            const token = module.index.tokenAt(offset);
            if (
                this.stdDefinitions(module, offset).length ||
                (token !== null && stdlib().lookup(token.value).length)
            ) {
                throw new RenameError("That's std's, so it can't be renamed.");
            }
            throw new RenameError("There's nothing here to rename.");
        }
        const released = this.releasedPaths();
        for (const [owner, declaration] of definitions) {
            if (owner.relative.startsWith(STD_PREFIX)) throw new RenameError("That's std's, so it can't be renamed.");
            if (released.has(this.files.resolve(owner.path)) && isFeatureConstant(owner, declaration)) {
                throw new RenameError(
                    `${declaration.name} is a released feature's constant, which documents store as its type, so it ` +
                        "can't be renamed (rename its Feature Type Name and its file instead)."
                );
            }
            if (declaration.name === newName) throw new RenameError(`It's already called ${newName}.`);
            if (owner.isTopLevel(declaration) && owner.topLevel.get(newName)?.length) {
                throw new RenameError(`${owner.relative} already declares ${newName}.`);
            }
        }
        const edits = new Map<string, [number, number][]>();
        for (const [owner, token] of this.references(module, offset, true)) {
            let spans = edits.get(owner.path);
            if (!spans) {
                spans = [];
                edits.set(owner.path, spans);
            }
            if (!spans.some(([start, end]) => start === token.offset && end === token.end)) {
                spans.push([token.offset, token.end]);
            }
        }
        for (const spans of edits.values()) spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        return edits;
    }

    /** Every top-level declaration called name, with its references. */
    referencesToName(name: string): [Module, Declaration, [Module, Token][]][] {
        const results: [Module, Declaration, [Module, Token][]][] = [];
        for (const module of this.modules()) {
            for (const declaration of module.topLevel.get(name) ?? []) {
                results.push([module, declaration, this.referencesTo(module, declaration, false)]);
            }
        }
        return results;
    }

    /** Every top-level declaration in the copy of std called name, with where the project uses it. */
    stdReferencesToName(name: string): [Module, Declaration, [Module, Token][]][] {
        const library = stdlib();
        const stdModules = new Set(
            library
                .lookup(name)
                .filter((symbol) => symbol.module && symbol.kind !== "enumMember")
                .map((symbol) => symbol.module!)
        );
        const results: [Module, Declaration, [Module, Token][]][] = [];
        for (const stdModule of stdModules) {
            const owner = this.stdModule(stdModule);
            for (const declaration of owner ? (owner.topLevel.get(name) ?? []) : []) {
                results.push([owner!, declaration, this.stdUses([[owner!, declaration]])]);
            }
        }
        return results;
    }

    referencesTo(owner: Module, declaration: Declaration, includeDeclaration: boolean): [Module, Token][] {
        const results: [Module, Token][] = (owner.index.referencesByKey.get(declaration.key) ?? [])
            .filter((reference) => includeDeclaration || reference.token.offset !== declaration.token.offset)
            .map((reference) => [owner, reference.token]);
        let exported: boolean;
        if (declaration.kind === "enumMember") {
            exported = declaration.parent !== null && owner.exports.has(declaration.parent);
        } else {
            exported = (owner.exports.get(declaration.name) ?? []).some((d) => d === declaration);
        }
        if (!exported) return results;
        for (const other of this.modules()) {
            if (other === owner) continue;
            const [providers] = this.providers(other);
            if (declaration.kind === "enumMember") {
                const visible = (providers.get(declaration.parent ?? "") ?? []).some(
                    (provider) => provider.module === owner
                );
                if (!visible) continue;
                for (const token of other.index.tokens) {
                    const previous = other.index.previousToken(token);
                    const parent = previous ? other.index.previousToken(previous) : null;
                    if (
                        token.value === declaration.name &&
                        previous !== null &&
                        (previous.value === "." || previous.value === "?.") &&
                        parent !== null &&
                        parent.value === declaration.parent
                    ) {
                        results.push([other, token]);
                    }
                }
                continue;
            }
            if (!(providers.get(declaration.name) ?? []).some((provider) => provider.declaration === declaration)) {
                continue;
            }
            for (const token of other.index.tokens) {
                if (token.value !== declaration.name || !isReference(other, token)) continue;
                const local = other.index.declarationForToken(token);
                if (local === null || TOP_LEVEL_KINDS.has(local.kind)) {
                    // A top-level declaration of the same name may be another overload
                    results.push([other, token]);
                }
            }
        }
        return results;
    }

    // Usage

    /**
     * How each top-level declaration (other than features and operators) in modules is used.
     * A name in a string (such as `"Editing Logic Function" : "myEditLogic"`) counts as a use.
     */
    usages(modules: Module[] | null = null): Usage[] {
        const strings = new Set<string>();
        for (const module of this.modules()) {
            for (const token of module.index.tokens) if (token.kind === "string") strings.add(token.value.slice(1, -1));
        }
        const usages: Usage[] = [];
        for (const module of modules ?? this.modules()) {
            for (const [name, declarations] of module.topLevel) {
                for (const declaration of declarations) {
                    if (declaration.kind === "feature" || declaration.kind === "operator") continue;
                    const references = this.referencesTo(module, declaration, false);
                    const others = new Map<string, Module>();
                    for (const [owner] of references) if (owner !== module) others.set(owner.path, owner);
                    usages.push(
                        new Usage(
                            module,
                            declaration,
                            (module.exports.get(name) ?? []).some((d) => d === declaration),
                            references.filter(([owner]) => owner === module).length,
                            [...others.values()].sort((a, b) => (a.relative < b.relative ? -1 : a.relative > b.relative ? 1 : 0)),
                            strings.has(name)
                        )
                    );
                }
            }
        }
        return usages;
    }

    // Diagnostics

    /** Syntax problems, names which aren't defined anywhere, and unused or unknown imports. */
    check(module: Module): Problem[] {
        let problems: Problem[] = syntaxDiagnostics(module.parsed).map(
            (diagnostic) =>
                new Problem(
                    module.parsed.lineMap.offset(diagnostic.range.start.line, diagnostic.range.start.character),
                    module.parsed.lineMap.offset(diagnostic.range.end.line, diagnostic.range.end.character),
                    "error",
                    diagnostic.message,
                    "syntax"
                )
        );
        const [providers, seesStd] = this.providers(module);
        const library = stdlib();
        const visibleStd = this.visibleStdModules(module);
        const used = new Set<Import>();
        const index = module.index;
        for (const token of index.tokens) {
            if (!isReference(module, token)) continue;
            const previous = index.previousToken(token);
            if (previous !== null && (previous.value === "." || previous.value === "?.")) continue;
            const name = token.value;
            for (const provider of providers.get(name) ?? []) used.add(provider.via);
            if (
                providers.has(name) ||
                index.declarationForToken(token) ||
                (seesStd &&
                    library
                        .lookup(name)
                        .some((symbol) => !symbol.module || visibleStd.has(symbol.module))) ||
                builtInType(name) ||
                IMPLICIT_NAMES.has(name)
            ) {
                continue;
            }
            problems.push(
                new Problem(
                    token.offset,
                    token.end,
                    "error",
                    `${name} isn't defined in this file or anything it imports.`,
                    "undefined"
                )
            );
        }

        problems.push(...scriptProblems(module));
        problems.push(...this.bareKeyProblems(module, providers));
        problems.push(...duplicateSymbolProblems(module, providers));
        problems.push(...duplicateOverloadProblems(module, providers));
        problems.push(...booleanComparisonProblems(module));
        problems.push(...chainedTernaryProblems(module));
        problems.push(...boundDefaultProblems(module));
        problems.push(...smallConstantProblems(module));
        problems.push(...keywordKeyProblems(module));
        problems.push(...featureAnnotationProblems(module));
        problems.push(...unusedVariableProblems(module));
        problems.push(...functionValueProblems(module, providers));
        problems.push(...stdArityProblems(module, providers));
        problems.push(...redeclaredProblems(module));
        problems.push(...idOrderProblems(module));
        problems.push(...annotationAsciiProblems(module));
        problems.push(...preconditionProblems(module, providers));
        problems.push(...this.parameterEnumProblems(module, providers));
        problems.push(...this.preconditionPredicateProblems(module, providers));
        problems.push(...this.duplicateParameterProblems(module));
        problems.push(...this.manipulatorChangeProblems(module));
        problems.push(...this.editingLogicKeyProblems(module));
        problems.push(...this.setByProblems(module));
        problems.push(...this.supportAnnotationProblems(module));
        problems.push(...this.vendorOrderProblems(module));
        problems.push(...this.buttonProblems(module));
        problems.push(...this.unknownKeyProblems(module));
        problems.push(...this.horizontalEnumProblems(module));
        problems.push(...this.parameterOrderProblems(module));
        problems.push(...annotationKeyProblems(module));
        problems.push(...this.arrayGroupProblems(module));
        problems.push(...this.tolerantParameterProblems(module));
        problems.push(...this.nestedPredicateProblems(module, providers));
        problems.push(...parameterFieldProblems(module, this.preconditionPredicates()));
        problems.push(...wordingProblems(this, module));
        for (const usage of this.usages([module])) {
            if (!usage.exported && usage.unused) {
                const token = usage.declaration.token;
                problems.push(
                    new Problem(token.offset, token.end, "warning", `${token.value} isn't used anywhere.`, "unused", true)
                );
            }
        }

        const knownIds = this.elementIds();
        for (const imported of module.imports) {
            if (imported.exported && imported.path === COMMON_STD && !imported.namespace) {
                problems.push(
                    new Problem(
                        imported.start,
                        imported.end,
                        "error",
                        "Don't export common.fs: everything importing this file would see all of std through it. " +
                            "To export a std enum a parameter uses, export import just the std module declaring it.",
                        "exported-common"
                    )
                );
            }
            if (imported.namespace) {
                if (
                    !(
                        imported.isStd ||
                        imported.elementId ||
                        imported.otherDocument ||
                        this.files.stat(join(this.codeDir, imported.path))?.isFile
                    )
                ) {
                    // An image (or a studio) imported by path, which `fs push` uploads and resolves
                    problems.push(
                        new Problem(
                            imported.token.offset,
                            imported.token.end,
                            "error",
                            `${imported.path} doesn't exist in the code folder.`,
                            "unknown-import"
                        )
                    );
                }
                if (
                    !imported.exported &&
                    !index.tokens.some((token) => token.value === imported.namespace && token.offset >= imported.end)
                ) {
                    problems.push(unusedImport(imported, imported.namespace));
                }
                continue;
            }
            if (imported.isStd) {
                if (imported.path !== COMMON_STD && !imported.exported && !this.usesStdImport(module, providers, imported)) {
                    problems.push(unusedImport(imported, imported.path));
                }
                continue;
            }
            if (!(imported.elementId || imported.codePath)) continue;
            const target = this.resolve(imported);
            if (target === null && imported.codePath) {
                problems.push(
                    new Problem(
                        imported.token.offset,
                        imported.token.end,
                        "error",
                        `${imported.codePath} doesn't exist in the code folder.`,
                        "unknown-import"
                    )
                );
                continue;
            }
            if (target === null) {
                if (knownIds.size) {
                    problems.push(
                        new Problem(
                            imported.token.offset,
                            imported.token.end,
                            "error",
                            `No Feature Studio with element id ${imported.elementId} is synced; ` +
                                "it may have been deleted (see `fs status`).",
                            "unknown-import"
                        )
                    );
                }
                continue;
            }
            if (imported.exported || used.has(imported)) continue;
            const [exported] = this.exportedNames(target);
            if (
                !exported.size ||
                [...exported.values()].some((declarations) =>
                    declarations.some(([, declaration]) => declaration.kind === "operator")
                )
            ) {
                // Operators are used without naming them
                continue;
            }
            problems.push(unusedImport(imported, target.relative));
        }
        problems = problems.filter((problem) => !isIgnored(module, problem));
        return problems.sort((a, b) => a.start - b.start);
    }

    /** The std modules an import of std makes visible: its own, and those it exports. */
    private stdImportModules(imported: Import): Set<string> {
        const name = imported.path.slice(imported.path.lastIndexOf("/") + 1);
        const target = this.stdModule(name);
        const modules = new Set([name]);
        if (target !== null) for (const other of this.exportedStdModules(target)) modules.add(other);
        return modules;
    }

    /**
     * Whether the module uses something only `imported` (an import of std, like
     * `onshape/std/modifyFillet.fs`) makes visible: declared in it, or in a module it exports, and
     * not visible through the module's other std imports (`common.fs`, say).
     */
    private usesStdImport(module: Module, providers: Providers, imported: Import): boolean {
        const mine = this.stdImportModules(imported);
        const others = new Set<string>();
        for (const other of module.imports) {
            if (other !== imported && other.isStd && !other.namespace) {
                for (const name of this.stdImportModules(other)) others.add(name);
            }
        }
        const library = stdlib();
        const index = module.index;
        for (const token of index.tokens) {
            if (!isReference(module, token) || providers.has(token.value) || index.declarationForToken(token)) continue;
            const previous = index.previousToken(token);
            if (previous !== null && (previous.value === "." || previous.value === "?.")) continue;
            const modules = new Set(
                library
                    .lookup(token.value)
                    .filter((symbol) => symbol.module)
                    .map((symbol) => symbol.module!)
            );
            if ([...modules].some((m) => mine.has(m)) && ![...modules].some((m) => others.has(m))) return true;
        }
        return false;
    }

    /**
     * Enums used as a feature's parameter types which its file doesn't export. Onshape requires them
     * to be exported by the feature's file: declared there with `export`, or re-exported with
     * `export import` (of the project file, or the std module, declaring it).
     */
    private parameterEnumProblems(module: Module, providers: Providers): Problem[] {
        const [exported] = this.exportedNames(module);
        let exportedStd: Set<string> | null = null;
        const library = stdlib();
        const problems: Problem[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type !== "PreconditionBlock") continue;
            const feature = module.index.enclosing(node.token, FEATURE_TYPES);
            if (feature === null) continue;
            for (const [name, reportAt] of this.parameterTypes(module, node.start, node.end, new Set())) {
                if (!this.isProjectEnum(module, name, providers)) {
                    const stdModules = library
                        .lookup(name)
                        .filter((symbol) => symbol.kind === "enum")
                        .map((symbol) => symbol.module ?? null);
                    if (!stdModules.length || stdModules.includes(null)) continue;
                    if (exportedStd === null) exportedStd = this.exportedStdModules(module);
                    if (stdModules.some((stdModule) => exportedStd!.has(stdModule!))) continue;
                    problems.push(
                        new Problem(
                            reportAt.offset,
                            reportAt.end,
                            "error",
                            `${name} is a parameter type of ${feature.name}, so this file must export it: export import ` +
                                `"${STD_PREFIX}${stdModules[0]}", which declares it (not common.fs, which would export all ` +
                                "of std).",
                            "unexported-parameter-enum"
                        )
                    );
                    continue;
                }
                if ((exported.get(name) ?? []).some(([, d]) => d.kind === "enum")) continue;
                problems.push(
                    new Problem(
                        reportAt.offset,
                        reportAt.end,
                        "error",
                        `${name} is a parameter type of ${feature.name}, so this file must export it ` +
                            "(declare it with export, or export import the file declaring it).",
                        "unexported-parameter-enum"
                    )
                );
            }
        }
        return dedupeProblems(problems);
    }

    /** The types after `x.y is` in a region, and in the predicates it calls (reported at the call). */
    private parameterTypes(module: Module, start: number, end: number, seen: Set<string>): [string, Token][] {
        const tokens = module.index.tokens;
        const found: [string, Token][] = [];
        const [providers] = this.providers(module);
        tokens.forEach((token, position) => {
            if (!(start <= token.offset && token.offset < end)) return;
            const following = position + 1 < tokens.length ? tokens[position + 1]! : null;
            if (
                token.value === "is" &&
                position >= 2 &&
                tokens[position - 2]!.value === "." &&
                following !== null &&
                following.kind === "identifier"
            ) {
                found.push([following.value, following]);
            } else if (token.kind === "identifier" && following !== null && following.value === "(") {
                const local = module.index.declarationForToken(token);
                let targets: Found[] = local !== null && local.kind === "predicate" ? [[module, local]] : [];
                if (!targets.length) {
                    targets = (providers.get(token.value) ?? [])
                        .filter((provider) => provider.declaration.kind === "predicate")
                        .map((provider) => [provider.module, provider.declaration]);
                }
                for (const [owner, declaration] of targets) {
                    const id = key(owner.path, declaration.token.offset);
                    if (seen.has(id)) continue;
                    seen.add(id);
                    const body = owner.parsed.nodes.find(
                        (n) =>
                            n.type === "PredicateDeclaration" &&
                            n.start <= declaration.token.offset &&
                            declaration.token.offset < n.end
                    );
                    if (body !== undefined) {
                        for (const [name] of this.parameterTypes(owner, body.start, body.end, seen)) {
                            found.push([name, token]);
                        }
                    }
                }
            }
        });
        return found;
    }

    /**
     * Predicates a feature's precondition uses (directly or through other predicates) which its file
     * can't see. Onshape inlines every predicate a precondition calls, looking each one up from the
     * feature's file, so one the feature's file can't see makes the precondition's analysis fail.
     */
    private preconditionPredicateProblems(module: Module, providers: Providers): Problem[] {
        const problems: Problem[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type !== "PreconditionBlock") continue;
            const feature = module.index.enclosing(node.token, FEATURE_TYPES);
            if (feature === null) continue;
            for (const [owner, declaration, reportAt] of this.calledPredicates(module, node.start, node.end, new Set())) {
                if (owner.path === module.path || providers.has(declaration.name)) continue;
                problems.push(
                    new Problem(
                        reportAt.offset,
                        reportAt.end,
                        "error",
                        `${feature.name}'s precondition uses the predicate ${declaration.name}, which ` +
                            `${basename(owner.path)} doesn't export to this file, so Onshape can't analyze the precondition. ` +
                            "Export it.",
                        "unexported-predicate"
                    )
                );
            }
        }
        return dedupeProblems(problems);
    }

    /**
     * The project predicates called in a region and, transitively, by them. Each is returned with the
     * module declaring it, and the call in the original region it's reached through.
     */
    private calledPredicates(
        module: Module,
        start: number,
        end: number,
        seen: Set<string>
    ): [Module, Declaration, Token][] {
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);
        const found: [Module, Declaration, Token][] = [];
        tokens.forEach((token, position) => {
            if (!(start <= token.offset && token.offset < end) || token.kind !== "identifier") return;
            const following = position + 1 < tokens.length ? tokens[position + 1]! : null;
            if (following === null || following.value !== "(") return;
            const local = module.index.declarationForToken(token);
            let targets: Found[] =
                local !== null && local.kind === "predicate"
                    ? [[module, local]]
                    : (providers.get(token.value) ?? [])
                          .filter((provider) => provider.declaration.kind === "predicate")
                          .map((provider) => [provider.module, provider.declaration]);
            if (!targets.length && !stdlib().lookup(token.value).length) {
                // Not visible here: find it anywhere in the project
                targets = [];
                for (const other of this.modules()) {
                    for (const declaration of other.index.declarationsByName.get(token.value) ?? []) {
                        if (declaration.kind === "predicate" && declaration.scopeStart === other.parsed.start) {
                            targets.push([other, declaration]);
                        }
                    }
                }
            }
            for (const [owner, declaration] of targets.slice(0, 1)) {
                const id = key(owner.path, declaration.token.offset);
                if (seen.has(id)) continue;
                seen.add(id);
                found.push([owner, declaration, token]);
                const body = predicateNode(owner, declaration);
                if (body !== null) {
                    for (const [innerOwner, inner] of this.calledPredicates(owner, body.start, body.end, seen)) {
                        found.push([innerOwner, inner, token]);
                    }
                }
            }
        });
        return found;
    }

    /**
     * Parameters a feature's precondition declares more than once, directly or through predicates.
     * Onshape rejects these ("Duplicate feature parameter"), even in different branches of an if, and
     * array parameters' items' parameters share the same names.
     */
    private duplicateParameterProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type !== "PreconditionBlock") continue;
            const feature = module.index.enclosing(node.token, FEATURE_TYPES);
            if (feature === null) continue;
            const declared = this.declaredParameters(module, node.start, node.end, "definition", new Set());
            for (const [item, start, end] of arrayItemLoops(module.index.tokens, node.start, node.end)) {
                declared.push(...this.declaredParameters(module, start, end, item, new Set()));
            }
            declared.sort((a, b) => a[1].offset - b[1].offset);
            const first = new Map<string, Token>();
            for (const [name, reportAt] of declared) {
                if (!first.has(name)) {
                    first.set(name, reportAt);
                    continue;
                }
                const line = module.position(first.get(name)!.offset)[0] + 1;
                problems.push(
                    new Problem(
                        reportAt.offset,
                        reportAt.end,
                        "error",
                        `Duplicate feature parameter ${name}: ${feature.name}'s precondition already declares it ` +
                            `(line ${line}). Onshape rejects this even in different branches of an if.`,
                        "duplicate-parameter"
                    )
                );
            }
        }
        return dedupeProblems(problems);
    }

    /**
     * Manipulator change functions which don't take Onshape's three arguments, which it calls
     * nonconforming. Overloads are fine where one takes three.
     */
    private manipulatorChangeProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const feature of module.parsed.nodes) {
            if (feature.type !== "FeatureDeclaration") continue;
            const annotation = featureAnnotation(module, feature);
            if (annotation === null) continue;
            for (const token of module.index.tokens) {
                if (!(annotation.start <= token.offset && token.offset < annotation.end)) continue;
                if (annotationString(module, token)?.[0] !== "Manipulator Change Function") continue;
                const counts = this.annotationFunction(module, token).map(
                    ([owner, declaration]) => parameterTypesOf(owner, declaration).length
                );
                if (!counts.length || counts.includes(3)) continue;
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "error",
                        `${token.value.slice(1, -1)} takes ${counts[0]} argument${counts[0] === 1 ? "" : "s"}, but Onshape ` +
                            "calls a manipulator change function with three: context, definition, newManipulators.",
                        "manipulator-change-arguments"
                    )
                );
            }
        }
        return problems;
    }

    /**
     * Keys a feature's editing logic or manipulator change function sets on the definition it
     * returns which the feature's precondition doesn't declare. Onshape rejects such a result
     * ("Editing logic result: Unknown parameter unitSystem") and applies none of it.
     */
    private editingLogicKeyProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const feature of module.parsed.nodes) {
            if (feature.type !== "FeatureDeclaration" || featurePrecondition(module, feature) === null) continue;
            const declared = new Set(this.featureParameters(module, feature).map((parameter) => parameter.name));
            // By the annotation string naming the function
            const writes = new Map<number, [Token, Write[], Set<string>]>();
            for (const [, token, owner, declaration, mapName] of this.featureFunctions(module, feature)) {
                let entry = writes.get(token.offset);
                if (!entry) {
                    entry = [token, [], new Set()];
                    writes.set(token.offset, entry);
                }
                this.definitionWrites(owner, declaration, mapName, entry[1], entry[2], new Set());
            }
            for (const [token, sets, removed] of writes.values()) {
                const name = token.value.slice(1, -1);
                for (const [writtenKey, isSuffix, owner, at, fn] of sets) {
                    let what: string;
                    if (isSuffix) {
                        if ([...declared].some((parameter) => parameter.endsWith(writtenKey))) continue;
                        what = `a key ending "${writtenKey}"`;
                    } else if (declared.has(writtenKey) || removed.has(writtenKey)) {
                        continue;
                    } else {
                        what = writtenKey;
                    }
                    const where = fn === name ? "" : ` (in ${fn})`;
                    const message =
                        `${name} sets ${what}${where}, which ${feature.name}'s precondition doesn't declare: Onshape ` +
                        'rejects the result ("Unknown parameter") and applies none of it. Set it to undefined before ' +
                        "returning, or keep it out of the definition.";
                    const report = owner === module ? at : token;
                    problems.push(new Problem(report.offset, report.end, "error", message, "unknown-parameter"));
                }
            }
        }
        return dedupeProblems(problems);
    }

    /**
     * A part's vendor is the first thing asked of it: a feature's `vendor` is the first parameter its
     * dialog shows after its top level options, and a `<part>Vendor` (`screwVendor`) the first of its
     * part's (`screwHead`, `screwLength`).
     */
    private vendorOrderProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const feature of module.parsed.nodes) {
            if (feature.type !== "FeatureDeclaration" || featurePrecondition(module, feature) === null) continue;
            // Its top level options, horizontal enums, come before it
            const shown = this.featureParameters(module, feature).filter((p) => p.kind === "shown");
            shown.forEach((parameter, index) => {
                if (parameter.module !== module) return;
                let before: FeatureParameter[];
                if (parameter.name === "vendor") before = shown.slice(0, index);
                else if (parameter.name.endsWith("Vendor")) {
                    const prefix = parameter.name.slice(0, -"Vendor".length);
                    before = shown.slice(0, index).filter((p) => p.name.startsWith(prefix));
                } else return;
                if (before.length) {
                    problems.push(
                        new Problem(
                            parameter.token.offset,
                            parameter.token.end,
                            "error",
                            `Vendor goes first, before ${before[0]!.label || before[0]!.name}.`,
                            "vendor-order"
                        )
                    );
                }
            });
        }
        return problems;
    }

    /**
     * `"Auto Assembly"` and `"Simplification"`, our own keys in a feature's annotation, which
     * `fs release` writes into FRCDesignApp's manifest: each is `true` or `false`, only in a feature's
     * annotation, and true exactly when the feature does it.
     */
    private supportAnnotationProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        const featureAnnotations: AstNode[] = [];
        for (const feature of module.parsed.nodes) {
            if (feature.type !== "FeatureDeclaration") continue;
            const annotation = featureAnnotation(module, feature);
            if (annotation === null) continue;
            featureAnnotations.push(annotation);
            const values = new Map<string, Token>();
            let nameToken: Token | null = null;
            for (const token of module.index.tokens) {
                if (!(annotation.start <= token.offset && token.offset < annotation.end) || token.kind !== "string") {
                    continue;
                }
                const annotationKey = stripQuotes(token.value);
                const following = module.index.nextToken(token);
                if (following === null || following.value !== ":") continue;
                if (annotationKey === "Feature Type Name") nameToken = token;
                else if (annotationKey in SUPPORT_ANNOTATION_KEYS) {
                    const value = module.index.nextToken(following);
                    if (value === null || (value.value !== "true" && value.value !== "false")) {
                        problems.push(
                            new Problem(
                                token.offset,
                                token.end,
                                "error",
                                `"${annotationKey}" must be true or false.`,
                                "support-annotation"
                            )
                        );
                        continue;
                    }
                    values.set(annotationKey, value);
                }
            }
            if (nameToken === null) continue;
            const parameters = new Set(this.featureParameters(module, feature).map((parameter) => parameter.name));
            const does: Record<string, boolean> = {
                "Auto Assembly": this.declaresParts(module),
                Simplification: parameters.has("allowSimplification")
            };
            if (does["Auto Assembly"] && !parameters.has("showPreview")) {
                problems.push(
                    new Problem(
                        nameToken.offset,
                        nameToken.end,
                        "error",
                        "The feature declares parts, so its precondition needs Show preview (showPreviewPredicate, from " +
                            "core/autoAssembly.fs).",
                        "support-annotation"
                    )
                );
            }
            for (const [annotationKey, [lacks, has]] of Object.entries(SUPPORT_ANNOTATION_KEYS)) {
                const value = values.get(annotationKey);
                const said = value !== undefined && value.value === "true";
                if (said && !does[annotationKey]) {
                    problems.push(
                        new Problem(
                            value!.offset,
                            value!.end,
                            "error",
                            `The feature says "${annotationKey}" : true, but it ${lacks}.`,
                            "support-annotation"
                        )
                    );
                } else if (does[annotationKey] && !said) {
                    problems.push(
                        new Problem(
                            nameToken.offset,
                            nameToken.end,
                            "error",
                            `The feature ${has}, so its annotation needs "${annotationKey}" : true, for FRCDesignApp to show ` +
                                "it.",
                            "support-annotation"
                        )
                    );
                }
            }
        }
        for (const token of module.index.tokens) {
            if (token.kind !== "string" || !(stripQuotes(token.value) in SUPPORT_ANNOTATION_KEYS)) continue;
            const following = module.index.nextToken(token);
            if (following === null || following.value !== ":") continue;
            const inAnnotation = module.parsed.nodes.some(
                (node) => node.type === "AnnotationMap" && node.start <= token.offset && token.offset < node.end
            );
            if (inAnnotation && !featureAnnotations.some((a) => a.start <= token.offset && token.offset < a.end)) {
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "error",
                        `${token.value} belongs in a feature's annotation, before its defineFeature.`,
                        "support-annotation"
                    )
                );
            }
        }
        return problems;
    }

    /** Whether `declarePart` is called in the module or a project module it imports, directly or not. */
    private declaresParts(module: Module): boolean {
        const seen = new Set<Module>();
        const pending = [module];
        while (pending.length) {
            const current = pending.pop()!;
            if (seen.has(current)) continue;
            seen.add(current);
            const tokens = current.index.tokens;
            for (let index = 0; index < tokens.length; index++) {
                const token = tokens[index]!;
                if (
                    token.value === DECLARE_PART &&
                    token.kind !== "string" &&
                    index + 1 < tokens.length &&
                    tokens[index + 1]!.value === "(" &&
                    (index === 0 || tokens[index - 1]!.value !== "function")
                ) {
                    return true;
                }
            }
            for (const imported of current.imports) {
                if (imported.isStd) continue;
                const resolved = this.resolve(imported);
                if (resolved !== null) pending.push(resolved);
            }
        }
        return false;
    }

    /**
     * Hidden parameters set by editing logic from a function of the definition, which their
     * annotations name (`"Set By" : "isNoTopHolesFrame"`), so the tools can work out their values as
     * editing logic would. See the style guide's "Hidden parameters set by editing logic".
     */
    private setByProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const feature of module.parsed.nodes) {
            if (feature.type !== "FeatureDeclaration" || featurePrecondition(module, feature) === null) continue;
            const parameters = this.featureParameters(module, feature).filter((p) => p.setBy !== null);
            if (!parameters.length) continue;
            const fallback = module.index.tokenIndexByOffset.get(feature.start);
            const featureToken =
                module.index.tokens.find((token) => token.offset >= feature.start && token.value === feature.name) ??
                (fallback !== undefined ? module.index.tokens[fallback]! : module.index.tokens[0]!);
            const editing = this.featureFunctions(module, feature).filter((found) => found[0] === "Editing Logic Function");
            for (const parameter of parameters) {
                const at = parameter.module === module ? parameter.setBy! : featureToken;
                const fn = parameter.setBy!.value.slice(1, -1);

                const problem = (message: string, severity: Severity = "error", code = "set-by", start: Token = at) => {
                    problems.push(new Problem(start.offset, start.end, severity, message, code));
                };

                const [providers] = this.providers(parameter.module);
                const targets: Found[] = [
                    ...(parameter.module.topLevel.get(fn) ?? [])
                        .filter((declaration) => declaration.kind === "function")
                        .map((declaration) => [parameter.module, declaration] as Found),
                    ...(providers.get(fn) ?? [])
                        .filter((provider) => provider.declaration.kind === "function")
                        .map((provider) => [provider.module, provider.declaration] as Found)
                ];
                if (!targets.length) {
                    problem(`${parameter.name} is set by ${fn}, which isn't a function this file sees.`);
                    continue;
                }
                const [owner, declaration] = targets[0]!;
                const types = parameterTypesOf(owner, declaration);
                if (!(types.length === 1 && types[0] === "map")) {
                    problem(`${fn} must take just the definition, (definition is map), to set ${parameter.name}.`);
                }
                const expected = parameter.declaration.endsWith(` is ${parameter.type}`) ? parameter.type : null;
                const returned = returnTypeOf(owner, declaration);
                if (expected && returned !== expected) {
                    problem(
                        `${fn} must return ${expected}, ${parameter.name}'s type` +
                            (returned ? `, not ${returned}.` : ".")
                    );
                }
                if (parameter.kind !== "hidden") {
                    problem(
                        `${parameter.name} is set by ${fn}, so hide it ("UIHint" : ["ALWAYS_HIDDEN"]): editing ` +
                            "logic overwrites what's chosen.",
                        "warning"
                    );
                }
                if (!editing.length) {
                    problem(`${parameter.name} is set by ${fn}, but ${feature.name} has no editing logic to set it.`);
                    continue;
                }
                const [, nameToken, logicModule, logic, mapName] = editing[0]!;
                const logicAt = logicModule === module ? logic.token : nameToken;
                if (!parameterTypesOf(logicModule, logic).includes("boolean")) {
                    problem(
                        `${logic.name} must declare isCreating (isCreating is boolean) to run on every change and set ` +
                            `${parameter.name}: without it, editing logic only runs when the feature's created.`,
                        "error",
                        "set-by",
                        logicAt
                    );
                }
                const body = functionBody(logicModule, logic);
                if (body === null || !setsFirst(logicModule.index.tokens, body, mapName, parameter.name, fn)) {
                    const statement = `${mapName}.${parameter.name} = ${fn}(${mapName});`;
                    problem(
                        `${logic.name} must set ${parameter.name} first thing, before anything returns: ${statement}`,
                        "error",
                        "set-by-missing",
                        logicAt
                    );
                }
            }
        }
        return dedupeProblems(problems);
    }

    /**
     * A feature's buttons (`isButton`) and the clicks its editing logic checks for
     * (`clickedButton == "x"`): a click it checks for which isn't one of its buttons, a button it
     * never checks for, and reads or sets of a button on the definition.
     */
    private buttonProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        const tokens = module.index.tokens;
        for (const feature of module.parsed.nodes) {
            if (feature.type !== "FeatureDeclaration" || featurePrecondition(module, feature) === null) continue;
            const buttons = new Map<string, FeatureParameter>();
            for (const p of this.featureParameters(module, feature)) if (p.type === "button") buttons.set(p.name, p);
            const editing = this.featureFunctions(module, feature).filter((found) => found[0] === "Editing Logic Function");
            const clicks: [Module, Token][] = [];
            let logicName: string | null = null;
            let nameToken: Token | null = null;
            if (editing.length) {
                const [, foundName, logicModule, logic] = editing[0]!;
                nameToken = foundName;
                logicName = logic.name;
                const node = functionNode(logicModule, logic);
                const names = node !== null ? parameterNames(logicModule, node) : [];
                const types = parameterTypesOf(logicModule, logic);
                let clicked: string | null = null;
                for (let i = 0; i < Math.min(names.length, types.length); i++) {
                    if (types[i] === "string") {
                        clicked = names[i]!;
                        break;
                    }
                }
                if (clicked !== null) this.clicks(logicModule, logic, clicked, clicks, new Set());
            }
            for (const [owner, token] of clicks) {
                const name = token.value.slice(1, -1);
                if (buttons.has(name)) continue;
                const close = getCloseMatches(name, sorted(buttons.keys()), 1);
                const hint = close.length ? ` Did you mean "${close[0]}"?` : "";
                const at = owner === module ? token : nameToken!;
                problems.push(
                    new Problem(
                        at.offset,
                        at.end,
                        "error",
                        `${name} isn't a button of ${feature.name}, so clickedButton is never "${name}".${hint}`,
                        "button"
                    )
                );
            }
            const checked = new Set(clicks.map(([, token]) => token.value.slice(1, -1)));
            for (const [name, button] of buttons) {
                if (checked.has(name) || button.module !== module) continue;
                const what = logicName
                    ? `${logicName} never checks for it (clickedButton == "${name}")`
                    : `${feature.name} has no editing logic to check for it`;
                problems.push(
                    new Problem(
                        button.token.offset,
                        button.token.end,
                        "warning",
                        `Clicking ${name} does nothing: ${what}.`,
                        "button"
                    )
                );
            }
            if (!buttons.size) continue;
            // Buttons read or set where the definition reaches, in this file
            this.refreshReachCache();
            const reached: [Module, AstNode, string][] = [
                [module, feature, "definition"],
                ...this.functionsReached(module, feature)
            ];
            for (const [owner, node, mapName] of reached) {
                if (owner !== module) continue;
                const first = firstTokenAt(tokens, node.start);
                for (let index = first; index < tokens.length - 2; index++) {
                    const token = tokens[index]!;
                    if (token.offset >= node.end) break;
                    const dot = tokens[index + 1]!.value;
                    if (token.value !== mapName || (dot !== "." && dot !== "?.") || !buttons.has(tokens[index + 2]!.value)) {
                        continue;
                    }
                    if (index && (tokens[index - 1]!.value === "." || tokens[index - 1]!.value === "?.")) continue;
                    if (index >= 2 && tokens[index - 1]!.value === "(" && tokens[index - 2]!.value === "isButton") continue;
                    const buttonKey = tokens[index + 2]!;
                    problems.push(
                        new Problem(
                            buttonKey.offset,
                            buttonKey.end,
                            "error",
                            `${buttonKey.value} is a button, which has no value while the feature runs (std's isButton is ` +
                                "`value is undefined`): editing logic gets a click as clickedButton.",
                            "button-value"
                        )
                    );
                }
            }
        }
        return dedupeProblems(problems);
    }

    /**
     * The strings a function compares `clicked` (its clickedButton) with, into `clicks`, following
     * the project functions it passes it to.
     */
    private clicks(
        module: Module,
        declaration: Declaration,
        clicked: string,
        clicks: [Module, Token][],
        seen: Set<string>
    ): void {
        const node = functionNode(module, declaration);
        const id = key(module.path, declaration.token.offset, clicked);
        if (node === null || seen.has(id)) return;
        seen.add(id);
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);
        const first = firstTokenAt(tokens, node.start);
        for (let index = first; index < tokens.length; index++) {
            const token = tokens[index]!;
            if (token.offset >= node.end) break;
            if (token.value !== clicked || token.kind !== "identifier") continue;
            const following = index + 2 < tokens.length ? tokens[index + 2]! : null;
            const previous = index >= 2 ? tokens[index - 2]! : null;
            const after = index + 1 < tokens.length ? tokens[index + 1]!.value : null;
            const before = tokens.at(index - 1)!.value;
            if ((after === "==" || after === "!=") && following && following.kind === "string") {
                clicks.push([module, following]);
            } else if ((before === "==" || before === "!=") && previous && previous.kind === "string") {
                clicks.push([module, previous]);
            }
        }
        for (let index = first; index < tokens.length; index++) {
            const token = tokens[index]!;
            if (token.offset >= node.end) break;
            if (token.kind !== "identifier" || index + 1 >= tokens.length || tokens[index + 1]!.value !== "(") continue;
            const at = argumentIndex(callArguments(tokens, index + 1), clicked);
            if (at === null) continue;
            for (const [owner, target] of this.functionTargets(module, token, providers)) {
                const inner = functionNode(owner, target);
                const names = inner !== null ? parameterNames(owner, inner) : [];
                if (at < names.length) this.clicks(owner, target, names[at]!, clicks, seen);
            }
        }
    }

    /**
     * Where `fs check --fix` puts the statement a "set-by-missing" problem asks for, and its text:
     * first in the editing logic's body (when it's in module).
     */
    setByInsertion(module: Module, problem: Problem): [number, string] | null {
        const match = /: (\w+)\.(\w+) = (\w+)\(\w+\);$/.exec(problem.message);
        const declaration = module.index.declarations.find(
            (d) => d.token.offset === problem.start && d.kind === "function"
        );
        if (match === null || declaration === undefined) return null;
        const body = functionBody(module, declaration);
        if (body === null) return null;
        const tokens = module.index.tokens;
        const brace = tokens[body[0]]!;
        const source = module.parsed.source;
        const following = body[0] + 1 < tokens.length ? tokens[body[0] + 1]! : null;
        const lineStart = following !== null ? source.lastIndexOf("\n", following.offset - 1) + 1 : brace.end;
        let indent = following !== null ? source.slice(lineStart, following.offset) : "";
        if (following === null || indent.trim()) indent = "    ";
        return [brace.end, `\n${indent}${match[1]}.${match[2]} = ${match[3]}(${match[1]});`];
    }

    /**
     * The keys a function sets on mapName (one of its parameters) and passes back, into `sets`, and
     * those it sets to undefined, into `removed`; following the project functions it passes mapName
     * to and takes it back from (see `editingLogicKeyProblems`).
     */
    private definitionWrites(
        module: Module,
        declaration: Declaration,
        mapName: string,
        sets: Write[],
        removed: Set<string>,
        seen: Set<string>
    ): void {
        const id = key(module.path, declaration.token.offset, mapName);
        const node = functionNode(module, declaration);
        if (seen.has(id) || node === null) return;
        seen.add(id);
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);

        const value = (index: number): string | null =>
            index >= 0 && index < tokens.length ? tokens[index]!.value : null;
        const assignedUndefined = (index: number): boolean =>
            value(index) === "=" && value(index + 1) === "undefined" && value(index + 2) === ";";

        tokens.forEach((token, index) => {
            if (!(node.start <= token.offset && token.offset < node.end) || token.value !== mapName || token.kind !== "identifier") {
                return;
            }
            const before = value(index - 1);
            if (before === "." || before === "?.") return; // Someone else's member
            if (value(index + 1) === "." && ASSIGNMENT_OPERATORS.has(value(index + 3) ?? "")) {
                const name = tokens[index + 2]!;
                if (assignedUndefined(index + 3)) removed.add(name.value);
                else sets.push([name.value, false, module, name, declaration.name]);
            } else if (value(index + 1) === "[") {
                let close = index + 1;
                let depth = 0;
                for (close = index + 1; close < tokens.length; close++) {
                    const v = tokens[close]!.value;
                    depth += v === "[" ? 1 : v === "]" ? -1 : 0;
                    if (depth === 0) break;
                }
                if (close >= tokens.length) close = tokens.length - 1;
                if (!ASSIGNMENT_OPERATORS.has(value(close + 1) ?? "")) return;
                const inside = tokens.slice(index + 2, close);
                if (inside.length === 1 && inside[0]!.kind === "string") {
                    if (assignedUndefined(close + 1)) removed.add(inside[0]!.value.slice(1, -1));
                    else sets.push([inside[0]!.value.slice(1, -1), false, module, inside[0]!, declaration.name]);
                } else if (
                    inside.length >= 2 &&
                    inside[inside.length - 2]!.value === "~" &&
                    inside[inside.length - 1]!.kind === "string"
                ) {
                    const last = inside[inside.length - 1]!;
                    sets.push([last.value.slice(1, -1), true, module, last, declaration.name]);
                }
            } else if (value(index + 1) === "=" && value(index + 3) === "(") {
                // `definition = f(..., definition, ...)`
                this.followCall(module, tokens, index + 2, mapName, providers, sets, removed, seen);
            }
        });
        // `return f(..., definition, ...)`
        tokens.forEach((token, index) => {
            if (node.start <= token.offset && token.offset < node.end && token.value === "return" && value(index + 2) === "(") {
                this.followCall(module, tokens, index + 1, mapName, providers, sets, removed, seen);
            }
        });
    }

    /** Follows a call at tokens[call] into the project functions it may be to, for the parameter mapName is passed as. */
    private followCall(
        module: Module,
        tokens: Token[],
        call: number,
        mapName: string,
        providers: Providers,
        sets: Write[],
        removed: Set<string>,
        seen: Set<string>
    ): void {
        const at = argumentIndex(callArguments(tokens, call + 1), mapName);
        if (at === null) return;
        for (const [owner, declaration] of this.functionTargets(module, tokens[call]!, providers)) {
            const node = functionNode(owner, declaration);
            const names = node !== null ? parameterNames(owner, node) : [];
            if (at < names.length) this.definitionWrites(owner, declaration, names[at]!, sets, removed, seen);
        }
    }

    /**
     * The project functions (or other `kinds`, like predicates) a call in module may be to, every
     * overload, with the modules declaring them.
     */
    private functionTargets(
        module: Module,
        token: Token,
        providers: Providers,
        kinds: ReadonlySet<string> = new Set(["function"])
    ): Found[] {
        const local = module.index.declarationForToken(token);
        if (local !== null) return kinds.has(local.kind) ? [[module, local]] : [];
        const targets: Found[] = (module.topLevel.get(token.value) ?? [])
            .filter((declaration) => kinds.has(declaration.kind))
            .map((declaration) => [module, declaration]);
        return [
            ...targets,
            ...(providers.get(token.value) ?? [])
                .filter((provider) => kinds.has(provider.declaration.kind))
                .map((provider) => [provider.module, provider.declaration] as Found)
        ];
    }

    /** The parameters a feature's precondition declares, directly or through predicates, in order. */
    featureParameters(module: Module, feature: AstNode): FeatureParameter[] {
        const precondition = featurePrecondition(module, feature);
        if (precondition === null) return [];
        const details: FeatureParameter[] = [];
        this.declaredParameters(module, precondition.start, precondition.end, "definition", new Set(), details);
        const unique = new Map<string, FeatureParameter>();
        for (const parameter of details) if (!unique.has(parameter.name)) unique.set(parameter.name, parameter);
        return [...unique.values()];
    }

    /**
     * A feature's editing logic and manipulator change functions: (annotation key, the annotation's
     * string, the module declaring the function, its declaration, and the name of its definition
     * parameter).
     */
    featureFunctions(module: Module, feature: AstNode): [string, Token, Module, Declaration, string][] {
        const annotation = featureAnnotation(module, feature);
        if (annotation === null) return [];
        const found: [string, Token, Module, Declaration, string][] = [];
        for (const token of module.index.tokens) {
            if (!(annotation.start <= token.offset && token.offset < annotation.end)) continue;
            const named = annotationString(module, token);
            if (named === null || !FUNCTION_ANNOTATION_KEYS.has(named[0])) continue;
            // Onshape's signatures: (context, id, oldDefinition, definition, ...) and (context, definition, ...)
            const position = named[0] === "Editing Logic Function" ? 3 : 1;
            for (const [owner, declaration] of this.annotationFunction(module, token)) {
                const node = functionNode(owner, declaration);
                const names = node !== null ? parameterNames(owner, node) : [];
                if (position < names.length) found.push([named[0], token, owner, declaration, names[position]!]);
            }
        }
        return found;
    }

    /**
     * The features whose definition reaches the code at offset: their own declarations, their editing
     * logic and manipulator change functions, and the project functions and predicates any of those
     * pass their definition to. The features in module are tried first, then every feature.
     */
    featuresUsing(module: Module, offset: number): [Module, AstNode][] {
        const here: [Module, AstNode][] = module.parsed.nodes
            .filter((node) => node.type === "FeatureDeclaration")
            .map((node) => [module, node]);
        this.refreshReachCache();
        for (const [owner, feature] of here) {
            if (feature.start <= offset && offset < feature.end) return [[owner, feature]];
        }
        const reaching = (candidates: [Module, AstNode][]): [Module, AstNode][] =>
            candidates.filter(([owner, feature]) =>
                this.functionsReached(owner, feature).some(
                    ([reached, node]) => reached === module && node.start <= offset && offset < node.end
                )
            );
        const found = reaching(here);
        if (found.length) return found;
        const others: [Module, AstNode][] = [];
        for (const owner of this.modules()) {
            if (owner === module) continue;
            for (const node of owner.parsed.nodes) if (node.type === "FeatureDeclaration") others.push([owner, node]);
        }
        return reaching(others);
    }

    /** Forgets the functions features' definitions reach if any module has changed. */
    private refreshReachCache(): void {
        const modules = this.modules();
        if (this.reachCache === null || !sameModules(this.reachCache[0], modules)) {
            this.reachCache = [modules, new Map()];
            this.featureKeyCache = new Map();
        }
    }

    /**
     * The FunctionDeclaration and PredicateDeclaration nodes a feature's definition reaches (see
     * `featuresUsing`), each with the name of its parameter the definition is.
     */
    functionsReached(module: Module, feature: AstNode): [Module, AstNode, string][] {
        if (this.reachCache === null) this.refreshReachCache();
        const cacheKey = key(module.path, feature.start);
        const cached = this.reachCache![1].get(cacheKey);
        if (cached !== undefined) return cached;
        const seen = new Set<string>();
        const found: [Module, AstNode, string][] = [];
        this.reach(module, feature.start, feature.end, "definition", seen, found);
        for (const [, , owner, declaration, mapName] of this.featureFunctions(module, feature)) {
            const node = functionNode(owner, declaration);
            if (node !== null && !seen.has(key(owner.path, node.start, mapName))) {
                seen.add(key(owner.path, node.start, mapName));
                found.push([owner, node, mapName]);
                this.reach(owner, node.start, node.end, mapName, seen, found);
            }
        }
        this.reachCache![1].set(cacheKey, found);
        return found;
    }

    /** Adds to `found` the project functions and predicates a region passes mapName to, and those they pass it on to. */
    private reach(
        module: Module,
        start: number,
        end: number,
        mapName: string,
        seen: Set<string>,
        found: [Module, AstNode, string][]
    ): void {
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);
        for (let position = firstTokenAt(tokens, start); position < tokens.length; position++) {
            const token = tokens[position]!;
            if (token.offset >= end) break;
            if (token.kind !== "identifier" || position + 1 >= tokens.length || tokens[position + 1]!.value !== "(") {
                continue;
            }
            const at = argumentIndex(callArguments(tokens, position + 1), mapName);
            if (at === null) continue;
            for (const [owner, declaration] of this.functionTargets(module, token, providers, CALLABLE_KINDS)) {
                const node = functionNode(owner, declaration) ?? predicateNode(owner, declaration);
                if (node === null) continue;
                const names = parameterNames(owner, node);
                if (at >= names.length || seen.has(key(owner.path, node.start, names[at]))) continue;
                seen.add(key(owner.path, node.start, names[at]));
                found.push([owner, node, names[at]!]);
                this.reach(owner, node.start, node.end, names[at]!, seen, found);
            }
        }
    }

    /**
     * The keys a feature's definition can have: the parameters its precondition declares, and every
     * key set on it where it reaches, in any order.
     */
    private featureKeys(module: Module, feature: AstNode): Set<string> {
        this.refreshReachCache();
        const cacheKey = key(module.path, feature.start);
        const cached = this.featureKeyCache.get(cacheKey);
        if (cached) return cached;
        const keys = new Set(this.featureParameters(module, feature).map((parameter) => parameter.name));
        const reached: [Module, AstNode, string][] = [
            [module, feature, "definition"],
            ...this.functionsReached(module, feature)
        ];
        for (const [owner, node, mapName] of reached) {
            const tokens = owner.index.tokens;
            for (let index = firstTokenAt(tokens, node.start); index < tokens.length; index++) {
                const token = tokens[index]!;
                if (token.offset >= node.end) break;
                if (token.value !== mapName || (index && [".", "?."].includes(tokens[index - 1]!.value))) continue;
                const following = tokens.slice(index + 1, index + 6).map((t) => t.value);
                if (following.length >= 3 && following[0] === "." && ASSIGNMENT_OPERATORS.has(following[2]!)) {
                    keys.add(following[1]!);
                } else if (
                    following.length >= 3 &&
                    following[0] === "[" &&
                    following[2] === "]" &&
                    tokens[index + 2]!.kind === "string"
                ) {
                    keys.add(following[1]!.slice(1, -1));
                } else if (following[0] === "=" && following[1] === "mergeMaps" && following[2] === "(") {
                    const args = callArguments(tokens, index + 3);
                    if (args.length === 2 && args[0]!.length === 1 && args[0]![0]!.value === mapName) {
                        for (const entry of mapEntries(args[1]!)) {
                            if (entry.length && entry[0]!.kind === "string") keys.add(entry[0]!.value.slice(1, -1));
                        }
                    }
                }
            }
        }
        this.featureKeyCache.set(cacheKey, keys);
        return keys;
    }

    /**
     * Reads of a feature's definition (`definition.x`) in code its definition reaches of keys no
     * feature reaching it has. Usually a misspelled or renamed parameter.
     */
    private unknownKeyProblems(module: Module): Problem[] {
        this.refreshReachCache();
        // Each region of module some feature's definition reaches: its node, the definition's name
        // there, and the features reaching it
        const regions = new Map<string, [AstNode, string, [Module, AstNode][]]>();
        const features: [Module, AstNode][] = [];
        for (const owner of this.modules()) {
            for (const node of owner.parsed.nodes) if (node.type === "FeatureDeclaration") features.push([owner, node]);
        }
        for (const [owner, feature] of features) {
            const reached: [Module, AstNode, string][] = [
                [owner, feature, "definition"],
                ...this.functionsReached(owner, feature)
            ];
            for (const [reachedModule, node, mapName] of reached) {
                if (reachedModule !== module) continue;
                const id = key(node.start, mapName);
                let region = regions.get(id);
                if (!region) {
                    region = [node, mapName, []];
                    regions.set(id, region);
                }
                region[2].push([owner, feature]);
            }
        }
        const problems: Problem[] = [];
        const tokens = module.index.tokens;
        for (const [node, mapName, reaching] of regions.values()) {
            const keys = new Set<string>();
            for (const [owner, feature] of reaching) for (const k of this.featureKeys(owner, feature)) keys.add(k);
            const names = sorted(new Set(reaching.map(([, feature]) => feature.name ?? "")));
            for (let index = firstTokenAt(tokens, node.start); index < tokens.length - 2; index++) {
                const token = tokens[index]!;
                if (token.offset >= node.end) break;
                if (token.value !== mapName || tokens[index + 1]!.value !== "." || tokens[index + 2]!.kind !== "identifier") {
                    continue;
                }
                if (index && [".", "?."].includes(tokens[index - 1]!.value)) continue; // Someone else's member
                const read = tokens[index + 2]!;
                if (keys.has(read.value)) continue;
                const close = getCloseMatches(read.value, sorted(keys), 1);
                problems.push(
                    new Problem(
                        read.offset,
                        read.end,
                        "warning",
                        `${read.value} isn't a parameter of ${names.join(", ")}, or set on ${names.length === 1 ? "its" : "their"} ` +
                            "definition anywhere it reaches" +
                            (close.length ? `: did you mean ${close[0]}?` : "."),
                        "unknown-key"
                    )
                );
            }
        }
        return dedupeProblems(problems);
    }

    /**
     * Horizontal enums (the tabs across a dialog) after other parameters: they go at the top of a
     * feature's dialog, before anything else shown (hidden parameters don't count).
     */
    private horizontalEnumProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type !== "PreconditionBlock") continue;
            const feature = module.index.enclosing(node.token, FEATURE_TYPES);
            if (feature === null) continue;
            let firstOther: string | null = null;
            for (const [name, reportAt, parameterKind] of this.declaredParameters(
                module,
                node.start,
                node.end,
                "definition",
                new Set()
            )) {
                if (parameterKind === "shown") firstOther = firstOther || name;
                else if (parameterKind === "horizontal" && firstOther !== null) {
                    problems.push(
                        new Problem(
                            reportAt.offset,
                            reportAt.end,
                            "warning",
                            `Horizontal enums go at the top of the dialog, before other parameters: move ${name} ` +
                                `above ${firstOther}.`,
                            "horizontal-enum-order"
                        )
                    );
                }
            }
        }
        problems.push(...this.nestedHorizontalEnumProblems(module));
        return dedupeProblems(problems);
    }

    /** Horizontal enums in groups, or in array parameters' items (in preconditions and predicates). */
    private nestedHorizontalEnumProblems(module: Module): Problem[] {
        const tokens = module.index.tokens;
        const source = module.parsed.source;
        const regions = module.parsed.nodes.filter(
            (node) => node.type === "PreconditionBlock" || node.type === "PredicateDeclaration"
        );
        // Groups' and loops' blocks: (start, end) offsets
        const nested: [number, number, string][] = [];
        const byEnd = new Map<number, number>();
        tokens.forEach((token, index) => byEnd.set(token.end, index));
        for (const node of module.parsed.nodes) {
            if (node.type === "AnnotationMap" && source.slice(node.start, node.end).includes('"Group Name"')) {
                const after = byEnd.get(node.end);
                if (after !== undefined && after + 1 < tokens.length && tokens[after + 1]!.value === "{") {
                    const end = matchingIndex(tokens, after + 1);
                    if (end !== null) nested.push([tokens[after + 1]!.offset, tokens[end]!.end, "groups"]);
                }
            }
        }
        tokens.forEach((token, index) => {
            if (token.value !== "for" || token.kind === "string") return;
            if (!regions.some((region) => region.start <= token.offset && token.offset < region.end)) return;
            const headerEnd = matchingIndex(tokens, index + 1);
            if (headerEnd === null || headerEnd + 1 >= tokens.length || tokens[headerEnd + 1]!.value !== "{") return;
            const end = matchingIndex(tokens, headerEnd + 1);
            if (end !== null) nested.push([tokens[headerEnd + 1]!.offset, tokens[end]!.end, "array parameters' items"]);
        });
        const problems: Problem[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type !== "AnnotationMap" || !source.slice(node.start, node.end).includes("HORIZONTAL_ENUM")) continue;
            const where = nested.find(([start, end]) => start <= node.start && node.start < end);
            if (where !== undefined) {
                problems.push(
                    new Problem(
                        node.start,
                        node.end,
                        "warning",
                        `Horizontal enums go at the top of the dialog, not in ${where[2]}.`,
                        "horizontal-enum-order"
                    )
                );
            }
        }
        return problems;
    }

    /**
     * Groups ("Group Name" annotations) in array parameters' items, which Onshape rejects. Only those
     * directly in a precondition's loops are found.
     */
    private arrayGroupProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        const tokens = module.index.tokens;
        for (const node of module.parsed.nodes) {
            if (node.type !== "PreconditionBlock") continue;
            tokens.forEach((token, index) => {
                if (!(node.start <= token.offset && token.offset < node.end)) return;
                if (token.value !== "for" || token.kind === "string") return;
                // The loop's body: the block after its parenthesized header
                const afterHeader = matchingIndex(tokens, index + 1);
                if (afterHeader === null || afterHeader + 1 >= tokens.length || tokens[afterHeader + 1]!.value !== "{") {
                    return;
                }
                const end = matchingIndex(tokens, afterHeader + 1);
                for (const inner of tokens.slice(afterHeader + 1, end ?? undefined)) {
                    if (inner.kind === "string" && inner.value === '"Group Name"') {
                        problems.push(
                            new Problem(
                                inner.offset,
                                inner.end,
                                "error",
                                "Onshape doesn't allow groups in array parameters' items.",
                                "array-group"
                            )
                        );
                    }
                }
            });
        }
        return dedupeProblems(problems);
    }

    /**
     * Parameters which allow field tolerancing ("UIHint" CAN_BE_TOLERANT), which ours never do: in
     * annotations, and declared by std predicates the file calls.
     */
    private tolerantParameterProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        const index = module.index;
        const annotations = module.parsed.nodes.filter((node) => node.type === "AnnotationMap");
        index.tokens.forEach((token, position) => {
            if (
                (token.value === "CAN_BE_TOLERANT" || token.value === '"CAN_BE_TOLERANT"') &&
                annotations.some((node) => node.start <= token.offset && token.offset < node.end)
            ) {
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "warning",
                        "Don't allow field tolerancing (CAN_BE_TOLERANT): our parameters never do.",
                        "tolerant-parameter"
                    )
                );
                return;
            }
            if (
                token.kind !== "identifier" ||
                position + 1 >= index.tokens.length ||
                index.tokens[position + 1]!.value !== "(" ||
                index.declarationForToken(token) !== null
            ) {
                return;
            }
            const previous = index.previousToken(token);
            if (previous !== null && [".", "function", "predicate"].includes(previous.value)) return;
            if (this.stdTolerant(token.value)) {
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "warning",
                        `std's ${token.value} declares parameters which allow field tolerancing (CAN_BE_TOLERANT), ` +
                            "which ours never do. Use a copy without it, like core/stdExtrude.fs's extrudeBoundsPredicate.",
                        "tolerant-parameter"
                    )
                );
            }
        });
        return problems;
    }

    /**
     * Whether a std predicate declares a parameter which allows field tolerancing, directly or through
     * the std predicates it calls. Needs the copy of std's source (`stdDir`).
     */
    private stdTolerant(name: string, seen: ReadonlySet<string> = new Set()): boolean {
        const cached = this.stdTolerantCache.get(name);
        if (cached !== undefined) return cached;
        let result = false;
        if (this.stdDir !== null && !seen.has(name)) {
            for (const symbol of stdlib().lookup(name)) {
                if (symbol.kind !== "predicate" || !symbol.module) continue;
                const body = this.stdPredicateBody(join(this.stdDir, symbol.module), name);
                if (body === null) continue;
                const called = new Set([...body.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].map((match) => match[1]!));
                if (
                    body.includes("CAN_BE_TOLERANT") ||
                    [...called].some(
                        (other) =>
                            other !== name &&
                            stdlib()
                                .lookup(other)
                                .some((s) => s.kind === "predicate") &&
                            this.stdTolerant(other, new Set([...seen, name]))
                    )
                ) {
                    result = true;
                    break;
                }
            }
        }
        this.stdTolerantCache.set(name, result);
        return result;
    }

    /** The source of a predicate's body in a std file, without its comments, or null if it isn't there. */
    private stdPredicateBody(path: string, name: string): string | null {
        let text: string;
        try {
            text = this.files.readText(path);
        } catch {
            return null;
        }
        text = text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "");
        const match = new RegExp("\\bpredicate\\s+" + escapeRegExp(name) + "\\s*\\([^)]*\\)\\s*\\{").exec(text);
        if (match === null) return null;
        const bodyStart = match.index + match[0].length;
        let depth = 1;
        let position = bodyStart;
        while (depth && position < text.length) {
            depth += text[position] === "{" ? 1 : text[position] === "}" ? -1 : 0;
            position++;
        }
        return text.slice(bodyStart, position - 1);
    }

    /**
     * The parameters a region of a precondition declares on mapName, in order, and through the
     * predicates it passes mapName to (reported at the call), each with its kind from its annotation:
     * "horizontal" (a horizontal enum), "hidden" (ALWAYS_HIDDEN), or "shown". With `details`, each is
     * also added to it as a FeatureParameter.
     *
     * A declaration is a statement `mapName.x is Type;` or `isLength(mapName.x, ...);`.
     */
    declaredParameters(
        module: Module,
        start: number,
        end: number,
        mapName: string,
        path: ReadonlySet<string>,
        details: FeatureParameter[] | null = null
    ): [string, Token, string][] {
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);
        const found: [string, Token, string][] = [];
        // Annotation maps by where they end, to find the one just before a declaration
        const annotations = new Map<number, AstNode>();
        for (const node of module.parsed.nodes) if (node.type === "AnnotationMap") annotations.set(node.end, node);

        const value = (position: number): string | null =>
            position < tokens.length ? tokens[position]!.value : null;
        const annotationBefore = (position: number): AstNode | undefined =>
            position ? annotations.get(tokens[position - 1]!.end) : undefined;

        const kind = (position: number): string => {
            const annotation = annotationBefore(position);
            const text = annotation !== undefined ? module.parsed.source.slice(annotation.start, annotation.end) : "";
            return text.includes("HORIZONTAL_ENUM") ? "horizontal" : text.includes("ALWAYS_HIDDEN") ? "hidden" : "shown";
        };

        const setBy = (position: number): Token | null => {
            const annotation = annotationBefore(position);
            if (annotation === undefined) return null;
            for (let index = position - 1; index >= 0; index--) {
                if (tokens[index]!.offset < annotation.start) break;
                if (tokens[index]!.value === '"Set By"' && value(index + 1) === ":" && tokens[index + 2]!.kind === "string") {
                    return tokens[index + 2]!;
                }
            }
            return null;
        };

        const label = (position: number): string | null => {
            const annotation = annotationBefore(position);
            if (annotation === undefined) return null;
            const match = /"Name"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(
                module.parsed.source.slice(annotation.start, annotation.end)
            );
            return match ? match[1]! : null;
        };

        const add = (name: Token, position: number, type: string | null, predicate: string | null = null): void => {
            found.push([name.value, name, kind(position)]);
            if (details !== null) {
                const declaration = predicate
                    ? `${predicate}(definition.${name.value}, ...)`
                    : `definition.${name.value} is ${type}`;
                details.push({
                    name: name.value,
                    type,
                    label: label(position),
                    kind: kind(position),
                    module,
                    token: name,
                    declaration,
                    setBy: setBy(position)
                });
            }
        };

        tokens.forEach((token, position) => {
            if (!(start <= token.offset && token.offset < end) || token.kind !== "identifier") return;
            if (position && ![";", "{", "}"].includes(tokens[position - 1]!.value)) return; // Not the start of a statement
            if (token.value === mapName && value(position + 1) === "." && value(position + 3) === "is") {
                add(tokens[position + 2]!, position, value(position + 4));
            } else if (value(position + 1) !== "(") {
                return;
            } else if (token.value in PARAMETER_PREDICATES) {
                if (
                    value(position + 2) === mapName &&
                    value(position + 3) === "." &&
                    (value(position + 5) === "," || value(position + 5) === ")")
                ) {
                    add(tokens[position + 4]!, position, PARAMETER_PREDICATES[token.value]!, token.value);
                }
            } else {
                for (const [owner, declaration] of this.predicateTargets(module, token, providers).slice(0, 1)) {
                    const id = key(owner.path, declaration.token.offset);
                    const body = predicateNode(owner, declaration);
                    if (path.has(id) || body === null) continue;
                    const names = parameterNames(owner, body);
                    let inner: string | null = null;
                    const args = callArguments(tokens, position + 1);
                    for (let index = 0; index < args.length; index++) {
                        if (index < names.length && args[index]!.length === 1 && args[index]![0]!.value === mapName) {
                            inner = names[index]!;
                            break;
                        }
                    }
                    if (inner !== null) {
                        for (const [name, , parameterKind] of this.declaredParameters(
                            owner,
                            body.start,
                            body.end,
                            inner,
                            new Set([...path, id]),
                            details
                        )) {
                            found.push([name, token, parameterKind]);
                        }
                    }
                }
            }
        });
        return found;
    }

    /**
     * Conditions in a feature's precondition which read a parameter it declares after them. A
     * precondition's if conditions can only read parameters declared before them.
     */
    private parameterOrderProblems(module: Module): Problem[] {
        const problems: Problem[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type !== "PreconditionBlock") continue;
            if (module.index.enclosing(node.token, FEATURE_TYPES) === null) continue;
            const declarations = this.declaredParameters(module, node.start, node.end, "definition", new Set());
            const lines = new Map<string, number>();
            for (const [name, reportAt] of declarations) {
                if (!lines.has(name)) lines.set(name, module.position(reportAt.offset)[0] + 1);
            }
            this.walkParameterOrder(module, node.start, node.end, "definition", new Set(), new Set(), lines, null, problems);
        }
        return dedupeProblems(problems);
    }

    /**
     * Walks a region of a precondition (or a predicate it calls, whose definition is `mapName`) in
     * order, adding the parameters it declares to `declared`, and reporting reads in its conditions of
     * parameters in `lines` which aren't declared yet. `reportAt` is the call in the feature's file to
     * report at, for a predicate in another file.
     */
    private walkParameterOrder(
        module: Module,
        start: number,
        end: number,
        mapName: string,
        path: ReadonlySet<string>,
        declared: Set<string>,
        lines: Map<string, number>,
        reportAt: Token | null,
        problems: Problem[]
    ): void {
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);

        const value = (position: number): string | null =>
            position < tokens.length ? tokens[position]!.value : null;

        const called = (position: number, innerMap: string): [Module, AstNode, string] | null => {
            for (const [owner, declaration] of this.predicateTargets(module, tokens[position]!, providers).slice(0, 1)) {
                const body = predicateNode(owner, declaration);
                if (body === null || path.has(key(owner.path, declaration.token.offset))) return null;
                const names = parameterNames(owner, body);
                const args = callArguments(tokens, position + 1);
                for (let index = 0; index < args.length; index++) {
                    if (index < names.length && args[index]!.length === 1 && args[index]![0]!.value === innerMap) {
                        return [owner, body, names[index]!];
                    }
                }
            }
            return null;
        };

        const reads = (owner: Module, first: number, last: number, innerMap: string): [Token, string][] => {
            const ownerTokens = owner.index.tokens;
            const found: [Token, string][] = [];
            for (let position = first; position < last; position++) {
                const token = ownerTokens[position]!;
                if (token.kind !== "identifier" || token.value !== innerMap) continue;
                if (position && [".", "?."].includes(ownerTokens[position - 1]!.value)) continue;
                if (
                    position + 2 < ownerTokens.length &&
                    ownerTokens[position + 1]!.value === "." &&
                    ownerTokens[position + 2]!.kind === "identifier"
                ) {
                    found.push([ownerTokens[position + 2]!, ownerTokens[position + 2]!.value]);
                }
            }
            return found;
        };

        const report = (token: Token, name: string): void => {
            if (declared.has(name) || !lines.has(name)) return;
            const at = reportAt ?? token;
            problems.push(
                new Problem(
                    at.offset,
                    at.end,
                    "warning",
                    `This condition reads ${name}, which the precondition declares after it (line ${lines.get(name)}): ` +
                        `conditions can only read parameters declared before them. Declare ${name} first.`,
                    "parameter-order"
                )
            );
        };

        let position = 0;
        while (position < tokens.length) {
            const token = tokens[position]!;
            if (!(start <= token.offset && token.offset < end) || token.kind === "string") {
                position++;
                continue;
            }
            if (token.value === "if" && value(position + 1) === "(") {
                const close = matchingIndex(tokens, position + 1) ?? position + 1;
                for (const [read, name] of reads(module, position + 1, close, mapName)) report(read, name);
                for (let inner = position + 1; inner < close; inner++) {
                    if (tokens[inner]!.kind === "identifier" && value(inner + 1) === "(") {
                        const target = called(inner, mapName);
                        if (target !== null) {
                            const [owner, body, innerMap] = target;
                            const ownerTokens = owner.index.tokens;
                            const first = ownerTokens.findIndex((t) => t.offset >= body.start);
                            let last = ownerTokens.findIndex((t) => t.offset >= body.end);
                            if (last < 0) last = ownerTokens.length;
                            for (const [, name] of reads(owner, first, last, innerMap)) report(tokens[inner]!, name);
                        }
                    }
                }
                position = close + 1;
                continue;
            }
            if (token.kind === "identifier" && (!position || [";", "{", "}"].includes(value(position - 1) ?? ""))) {
                if (token.value === mapName && value(position + 1) === "." && value(position + 3) === "is") {
                    declared.add(tokens[position + 2]!.value);
                } else if (value(position + 1) === "(" && token.value in PARAMETER_PREDICATES) {
                    if (
                        value(position + 2) === mapName &&
                        value(position + 3) === "." &&
                        (value(position + 5) === "," || value(position + 5) === ")")
                    ) {
                        declared.add(tokens[position + 4]!.value);
                    }
                } else if (value(position + 1) === "(") {
                    const target = called(position, mapName);
                    if (target !== null) {
                        const [owner, body, innerMap] = target;
                        const declaration = owner.index.declarations.find(
                            (d) => d.kind === "predicate" && body.start <= d.token.offset && d.token.offset < body.end
                        )!;
                        this.walkParameterOrder(
                            owner,
                            body.start,
                            body.end,
                            innerMap,
                            new Set([...path, key(owner.path, declaration.token.offset)]),
                            declared,
                            lines,
                            reportAt ?? (owner === module ? null : token),
                            problems
                        );
                    }
                }
            }
            position++;
        }
    }

    /**
     * Predicates in a precondition's if conditions which call other predicates. Onshape inlines a
     * predicate in a condition, but not the predicates it calls.
     */
    private nestedPredicateProblems(module: Module, providers: Providers): Problem[] {
        const inPreconditions = this.preconditionPredicates();
        const regions: AstNode[] = [];
        for (const node of module.parsed.nodes) {
            if (node.type === "PreconditionBlock") {
                if (module.index.enclosing(node.token, FEATURE_TYPES) !== null) regions.push(node);
            } else if (node.type === "PredicateDeclaration" && inPreconditions.has(key(module.path, node.start))) {
                regions.push(node);
            }
        }
        const tokens = module.index.tokens;
        const problems: Problem[] = [];
        for (const region of regions) {
            for (const [openIndex, closeIndex] of ifConditions(tokens, region.start, region.end)) {
                for (let position = openIndex + 1; position < closeIndex; position++) {
                    const token = tokens[position]!;
                    if (token.kind !== "identifier" || tokens[position + 1]!.value !== "(") continue;
                    for (const [owner, declaration] of this.predicateTargets(module, token, providers).slice(0, 1)) {
                        const body = predicateNode(owner, declaration);
                        const nested = body === null ? null : this.firstPredicateCall(owner, declaration, body);
                        if (nested === null) continue;
                        problems.push(
                            new Problem(
                                token.offset,
                                token.end,
                                "error",
                                `${declaration.name} calls the predicate ${nested}, and Onshape doesn't allow nesting ` +
                                    `predicates in a precondition's if conditions. Write out ${nested}'s condition in ` +
                                    `${declaration.name} instead.`,
                                "nested-predicate"
                            )
                        );
                    }
                }
            }
        }
        return dedupeProblems(problems);
    }

    /** The (path, start) of every PredicateDeclaration which a feature's precondition calls, directly or not. */
    private preconditionPredicates(): Set<string> {
        const modules = this.modules();
        if (this.preconditionPredicateCache !== null && sameModules(this.preconditionPredicateCache[0], modules)) {
            return this.preconditionPredicateCache[1];
        }
        const found = new Set<string>();
        for (const module of modules) {
            for (const node of module.parsed.nodes) {
                if (node.type !== "PreconditionBlock") continue;
                if (module.index.enclosing(node.token, FEATURE_TYPES) === null) continue;
                for (const [owner, declaration] of this.calledPredicates(module, node.start, node.end, new Set())) {
                    const body = predicateNode(owner, declaration);
                    if (body !== null) found.add(key(owner.path, body.start));
                }
            }
        }
        this.preconditionPredicateCache = [modules, found];
        return found;
    }

    /** The name of the first predicate (in the project or std) called in a predicate's body. */
    private firstPredicateCall(module: Module, declaration: Declaration, node: AstNode): string | null {
        const tokens = module.index.tokens;
        const [providers] = this.providers(module);
        for (let position = 0; position < tokens.length; position++) {
            const token = tokens[position]!;
            if (!(node.start <= token.offset && token.offset < node.end) || token.kind !== "identifier") continue;
            if (position + 1 >= tokens.length || tokens[position + 1]!.value !== "(") continue;
            if (token.offset === declaration.token.offset) continue; // The predicate's own name
            if (
                this.predicateTargets(module, token, providers).length ||
                (module.index.declarationForToken(token) === null &&
                    stdlib()
                        .lookup(token.value)
                        .some((symbol) => symbol.kind === "predicate"))
            ) {
                return token.value;
            }
        }
        return null;
    }

    /** The project predicates a call in module may be to, with the modules declaring them. */
    private predicateTargets(module: Module, token: Token, providers: Providers): Found[] {
        const local = module.index.declarationForToken(token);
        if (local !== null) return local.kind === "predicate" ? [[module, local]] : [];
        return (providers.get(token.value) ?? [])
            .filter((provider) => provider.declaration.kind === "predicate")
            .map((provider) => [provider.module, provider.declaration]);
    }

    /** Whether name is an enum declared in the project, rather than in std (or not an enum). */
    private isProjectEnum(module: Module, name: string, providers: Providers): boolean {
        return (
            module.parsed.enums.has(name) ||
            (providers.get(name) ?? []).some((p) => p.declaration.kind === "enum") ||
            this.modules().some((other) => other.parsed.enums.has(name))
        );
    }

    /**
     * Map keys written as bare names which are also constants or variables in scope. `{ KEY : value }`
     * uses the string "KEY", not KEY's value (that's `{ (KEY) : value }`).
     */
    private bareKeyProblems(module: Module, providers: Providers): Problem[] {
        const index = module.index;
        const problems: Problem[] = [];
        for (const hint of module.parsed.hints) {
            const token = hint.token;
            if (hint.type !== "mapKey" || token.kind !== "identifier") continue;
            const local = (index.declarationsByName.get(token.value) ?? []).some(
                (d) =>
                    (d.kind === "variable" || d.kind === "parameter") &&
                    d.visibleFrom <= token.offset &&
                    token.offset <= d.scopeEnd
            );
            if (!local && !(providers.get(token.value) ?? []).some((provider) => provider.declaration.kind === "variable")) {
                continue;
            }
            problems.push(
                new Problem(
                    token.offset,
                    token.end,
                    "warning",
                    `This key is the string "${token.value}"; write (${token.value}) to use the value of ${token.value}.`,
                    "bare-key"
                )
            );
        }
        return problems;
    }
}

function sameModules(a: Module[], b: Module[]): boolean {
    return a.length === b.length && a.every((module, index) => module === b[index]);
}

function stripQuotes(value: string): string {
    return value.replace(/^"+|"+$/g, "");
}

function firstTokenAt(tokens: Token[], offset: number): number {
    return bisectLeft(
        tokens.map((token) => token.offset),
        offset
    );
}

function argumentIndex(args: Token[][], name: string): number | null {
    const index = args.findIndex((argument) => argument.length === 1 && argument[0]!.value === name);
    return index < 0 ? null : index;
}

/**
 * Top-level constants, enums, and types whose names are already declared in the file or anything
 * it imports. Onshape rejects these ("Duplicate top level symbol name"), even when neither is
 * exported.
 */
function duplicateSymbolProblems(module: Module, providers: Providers): Problem[] {
    const library = stdlib();
    const stdModules = new Set<string>();
    for (const imported of module.imports) {
        if (imported.isStd && !imported.namespace) {
            for (const name of library.visibleModules(removePrefix(imported.path, STD_PREFIX))) stdModules.add(name);
        }
    }
    const problems: Problem[] = [];
    for (const [name, declarations] of module.topLevel) {
        const ordered = [...declarations].sort((a, b) => a.token.offset - b.token.offset);
        ordered.forEach((declaration, position) => {
            const unique = UNIQUE_KINDS.has(declaration.kind);
            const earlier = ordered.slice(0, position).find((other) => unique || UNIQUE_KINDS.has(other.kind));
            let where: string;
            if (earlier !== undefined) {
                where = `this file (line ${module.position(earlier.token.offset)[0] + 1})`;
            } else {
                const imported = (providers.get(name) ?? []).find(
                    (provider) => unique || UNIQUE_KINDS.has(provider.declaration.kind)
                );
                const std = library
                    .lookup(name)
                    .filter(
                        (symbol) =>
                            symbol.module &&
                            stdModules.has(symbol.module) &&
                            !symbol.parent &&
                            symbol.kind !== "enumMember" &&
                            (unique || STD_UNIQUE_KINDS.has(symbol.kind))
                    );
                if (imported !== undefined) where = imported.module.relative;
                else if (std.length) where = std[0]!.module ? `the std library (${std[0]!.module})` : "the std library";
                else return;
            }
            problems.push(
                new Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "error",
                    `Duplicate top level symbol name ${name}: ${where} already declares it. Rename it.`,
                    "duplicate-symbol"
                )
            );
        });
    }
    return problems;
}

/**
 * Functions and predicates with the same name and parameter types as others in the file or
 * anything it imports: overloads Onshape can't choose between. Std isn't checked.
 */
function duplicateOverloadProblems(module: Module, providers: Providers): Problem[] {
    const problems: Problem[] = [];
    for (const [name, declarations] of module.topLevel) {
        const ordered = declarations
            .filter((declaration) => CALLABLE_KINDS.has(declaration.kind))
            .sort((a, b) => a.token.offset - b.token.offset);
        ordered.forEach((declaration, position) => {
            const types = parameterTypesOf(module, declaration);
            const same = (other: string[]) => other.length === types.length && other.every((t, i) => t === types[i]);
            const earlier = ordered.slice(0, position).find((other) => same(parameterTypesOf(module, other)));
            let where: string;
            if (earlier !== undefined) {
                where = `this file (line ${module.position(earlier.token.offset)[0] + 1})`;
            } else {
                const imported = (providers.get(name) ?? []).find(
                    (provider) =>
                        CALLABLE_KINDS.has(provider.declaration.kind) &&
                        same(parameterTypesOf(provider.module, provider.declaration))
                );
                if (imported === undefined) return;
                where = imported.module.relative;
            }
            problems.push(
                new Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "error",
                    `Duplicate ${declaration.kind} ${name}(${types.join(", ")}): ${where} already declares one with the ` +
                        "same parameter types, so Onshape can't tell which to call. Remove or rename one.",
                    "duplicate-overload"
                )
            );
        });
    }
    return problems;
}

/** The types of a function's or predicate's parameters (empty for untyped ones), which tell overloads apart. */
export function parameterTypesOf(module: Module, declaration: Declaration): string[] {
    const tokens = module.index.tokens;
    const index = module.index.tokenIndexByOffset.get(declaration.token.offset);
    if (index === undefined || index + 1 >= tokens.length || tokens[index + 1]!.value !== "(") return [];
    const parameters: string[][] = [[]];
    let depth = 0;
    for (const token of tokens.slice(index + 2)) {
        if (token.kind === "string") {
            parameters[parameters.length - 1]!.push(token.value);
            continue;
        }
        if (["(", "[", "{"].includes(token.value)) depth++;
        else if ([")", "]", "}"].includes(token.value)) {
            if (depth === 0) break;
            depth--;
        } else if (token.value === "," && depth === 0) {
            parameters.push([]);
            continue;
        }
        parameters[parameters.length - 1]!.push(token.value);
    }
    if (parameters.length === 1 && parameters[0]!.length === 0) return [];
    return parameters.map((values) => (values.includes("is") ? values.slice(values.indexOf("is") + 1).join(" ") : ""));
}

/** The type a function declares it returns (`returns boolean`), or null. */
export function returnTypeOf(module: Module, declaration: Declaration): string | null {
    const tokens = module.index.tokens;
    const index = module.index.tokenIndexByOffset.get(declaration.token.offset);
    if (index === undefined || index + 1 >= tokens.length || tokens[index + 1]!.value !== "(") return null;
    const close = matchingIndex(tokens, index + 1);
    if (close === null || close + 2 >= tokens.length || tokens[close + 1]!.value !== "returns") return null;
    const typeParts: string[] = [];
    for (const token of tokens.slice(close + 2)) {
        if (token.value === "{") break;
        typeParts.push(token.value);
    }
    return typeParts.join(" ") || null;
}

/** The token indexes of a function's body's braces. */
export function functionBody(module: Module, declaration: Declaration): [number, number] | null {
    const tokens = module.index.tokens;
    const index = module.index.tokenIndexByOffset.get(declaration.token.offset);
    if (index === undefined || index + 1 >= tokens.length || tokens[index + 1]!.value !== "(") return null;
    const close = matchingIndex(tokens, index + 1);
    if (close === null) return null;
    let openBrace: number | null = null;
    for (let i = close + 1; i < tokens.length; i++) {
        if (tokens[i]!.value === "{") {
            openBrace = i;
            break;
        }
    }
    if (openBrace === null) return null;
    const end = matchingIndex(tokens, openBrace);
    return end === null ? null : [openBrace, end];
}

/**
 * Whether a function body sets `mapName.key = fn(mapName);` directly in it (not in a nested block),
 * before any return.
 */
function setsFirst(tokens: Token[], body: [number, number], mapName: string, setKey: string, fn: string): boolean {
    const wanted = [mapName, ".", setKey, "=", fn, "(", mapName, ")", ";"];
    let depth = 0;
    for (let index = body[0] + 1; index < body[1]; index++) {
        const value = tokens[index]!.value;
        if (tokens[index]!.kind === "string") continue;
        if (value === "return") return false;
        if (["{", "(", "["].includes(value)) depth++;
        else if (["}", ")", "]"].includes(value)) depth--;
        else if (
            depth === 0 &&
            wanted.every((item, offset) => tokens[index + offset]?.value === item)
        ) {
            return true;
        }
    }
    return false;
}

// A std declaration of a function or predicate itself, rather than of a const set to one
const STD_CALLABLE = /^(?:export\s+)?(?:function|predicate)\b/;

/**
 * Functions and predicates declared with `function` or `predicate` and used as values, e.g.
 * `mapArray(a, f)`. FeatureScript only allows calling them.
 */
function functionValueProblems(module: Module, providers: Providers): Problem[] {
    const index = module.index;
    const problems: Problem[] = [];
    for (const token of index.tokens) {
        if (!isReference(module, token)) continue;
        const previous = index.previousToken(token);
        const following = index.nextToken(token);
        if (following !== null && following.value === "(") continue;
        if (previous !== null && [".", "?.", "typecheck", "is", "as", "returns"].includes(previous.value)) continue;
        const local = index.declarationForToken(token);
        let kinds: string[] =
            local !== null ? [local.kind] : (providers.get(token.value) ?? []).map((provider) => provider.declaration.kind);
        if (!kinds.length && module.parsed.importsStdlib) {
            kinds = stdlib()
                .lookup(token.value)
                .map((symbol) => (STD_CALLABLE.test(symbol.signature ?? "") ? symbol.kind : "const"));
        }
        if (!kinds.length || kinds.some((kind) => kind !== "function" && kind !== "predicate")) continue;
        const kind = kinds[0];
        problems.push(
            new Problem(
                token.offset,
                token.end,
                "error",
                `${token.value} is a ${kind}, which FeatureScript can only call, not use as a value; declare it as a ` +
                    `const set to a function instead (\`const ${token.value} = function(...) { ... };\`).`,
                "function-value"
            )
        );
    }
    return problems;
}

/**
 * Calls to std functions with a number of arguments none of their overloads takes, which Onshape
 * reports as "Function f with 2 argument(s) not found". `a->f(b)` passes `a` first.
 */
function stdArityProblems(module: Module, providers: Providers): Problem[] {
    if (!module.parsed.importsStdlib) return [];
    const index = module.index;
    const tokens = index.tokens;
    const library = stdlib();
    const problems: Problem[] = [];
    tokens.forEach((token, position) => {
        if (!isReference(module, token) || position + 1 >= tokens.length || tokens[position + 1]!.value !== "(") return;
        const previous = index.previousToken(token);
        if (previous !== null && (previous.value === "." || previous.value === "?.")) return;
        if (providers.has(token.value) || index.declarationForToken(token)) return;
        const symbols = library.lookup(token.value);
        const signatures = symbols.map((symbol) => parseSignature(token.value, symbol.signature ?? ""));
        if (!symbols.length || signatures.some((signature) => signature === null)) return;
        const args =
            callArguments(tokens, position + 1).length + (previous !== null && previous.value === "->" ? 1 : 0);
        if (signatures.some((signature) => signature!.parameters.length === args)) return;
        const counts = sorted(new Set(signatures.map((signature) => signature!.parameters.length)));
        problems.push(
            new Problem(
                token.offset,
                token.end,
                "error",
                `Function ${token.value} with ${args} argument(s) not found: it takes ${counts.join(" or ")}.`,
                "std-arity"
            )
        );
    });
    return problems;
}

/**
 * Variables declared with the name of a parameter of the function they're in, which FeatureScript
 * doesn't allow ("Variable x already declared in this scope").
 */
function redeclaredProblems(module: Module): Problem[] {
    const index = module.index;
    const parameters = index.declarations.filter((declaration) => declaration.kind === "parameter");
    const problems: Problem[] = [];
    for (const declaration of index.declarations) {
        if (declaration.kind !== "variable") continue;
        const fn = index.enclosing(declaration.token, FUNCTION_NODE_TYPES);
        if (fn === null) continue;
        // Its own parameters are before its body's (or precondition's) brace: an arrow function's in
        // its body are indexed as its too
        const headerEnd = index.tokens.find((token) => token.offset >= fn.start && token.value === "{")?.offset ?? fn.end;
        for (const other of parameters) {
            if (other.name !== declaration.name || other.scopeStart !== fn.start || other.token.offset > headerEnd) {
                continue;
            }
            problems.push(
                new Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "error",
                    `Variable ${declaration.name} already declared in this scope: rename it.`,
                    "redeclared"
                )
            );
            break;
        }
    }
    return problems;
}

type IdValue = [root: string, parts: string[], dynamic: boolean];
type IdEvent = { branch: IdEvent[] } | { id: IdValue; token: Token };

const EOF_TOKEN = new Token("eof", "", 0, 0, 0, 0, 0, 0);

/**
 * Operations under an id made at two points with another's between, which Onshape rejects ("Parent
 * Id ... used at two non-contiguous points in operation history"): every operation under an id must
 * come one after another.
 */
function idOrderProblems(module: Module): Problem[] {
    const tokens = module.index.tokens;
    const at = (position: number): Token => tokens[position] ?? EOF_TOKEN;
    const offsets = tokens.map((token) => token.offset);
    const functions = module.parsed.nodes.filter((node) => FUNCTION_NODE_TYPES.has(node.type));
    const ranges = new Map<number, [number, number, string | null]>();
    for (const node of functions) {
        const first = bisectLeft(offsets, node.start);
        let name = node.name;
        if (name === null && first >= 3 && at(first - 1).value === "=" && at(first - 3).value === "const") {
            name = at(first - 2).value;
        }
        ranges.set(node.start, [first, bisectLeft(offsets, node.end), name]);
    }
    // The functions of this file which make operations, directly or through each other
    const makers = new Set<string>();
    let changed = true;
    while (changed) {
        changed = false;
        for (const [first, last, name] of ranges.values()) {
            if (name === null || makers.has(name)) continue;
            for (let position = first; position < last; position++) {
                if (makesOperation(at, position, makers)) {
                    makers.add(name);
                    changed = true;
                    break;
                }
            }
        }
    }
    const problems: Problem[] = [];
    for (const fn of functions) {
        const [first, last] = ranges.get(fn.start)!;
        const nested: [number, number][] = functions
            .filter((other) => other !== fn && fn.start <= other.start && other.end <= fn.end)
            .map((other) => {
                const range = ranges.get(other.start)!;
                return [range[0], range[1]];
            });
        let body = last;
        for (let position = first; position < last; position++) {
            if (at(position).value === "{") {
                body = position;
                break;
            }
        }
        // Its Id parameters: `id is Id`
        const ids = new Map<string, IdValue>();
        for (let position = first; position < body; position++) {
            if (at(position).kind === "identifier" && at(position + 1).value === "is" && at(position + 2).value === "Id") {
                ids.set(at(position).value, [at(position).value, [], false]);
            }
        }
        if (ids.size) {
            const events = idEvents(at, body, last, nested, ids, makers);
            problems.push(...new IdOrder(module).check(events));
        }
    }
    return problems;
}

/** Whether a call at `position` makes an operation: `name(context, ...)` for a std operation, or one of `makers`. */
function makesOperation(at: (position: number) => Token, position: number, makers: Set<string>): boolean {
    const token = at(position);
    if (token.kind !== "identifier" || at(position + 1).value !== "(" || at(position + 2).value !== "context") return false;
    const name = token.value;
    return (name.startsWith("op") && /^[A-Z]$/.test(name.slice(2, 3))) || name.startsWith("newSketch") || makers.has(name);
}

/**
 * The id an expression starting at `position` makes from a known id (its root, literal parts, and
 * whether a part after them isn't a literal), and where it ends; null if it doesn't start with one.
 */
function idExpression(
    at: (position: number) => Token,
    position: number,
    ids: Map<string, IdValue>
): [IdValue, number] | null {
    if (at(position).kind !== "identifier" || !ids.has(at(position).value)) return null;
    const [root, initial, initialDynamic] = ids.get(at(position).value)!;
    const parts = [...initial];
    let dynamic = initialDynamic;
    position++;
    while (at(position).value === "+") {
        const operand = at(position + 1);
        if (operand.kind === "string" && at(position + 2).value !== "~" && !dynamic) {
            parts.push(operand.value.slice(1, -1));
            position += 2;
            continue;
        }
        dynamic = true;
        position++;
        // Past the operand: a bracketed expression, or a name (and whatever's called or indexed on it)
        while (at(position).kind !== "eof" && !["+", ",", ")", ";", "]", "}"].includes(at(position).value)) {
            const end = matchingIndexAt(at, position);
            position = end !== null ? end + 1 : position + 1;
        }
    }
    return [[root, parts, dynamic], position];
}

/**
 * The ids operations are made under from `start` to `end`, in order: each with the token it starts
 * at; or a branch which ends the function, with its events.
 */
function idEvents(
    at: (position: number) => Token,
    start: number,
    end: number,
    nested: [number, number][],
    ids: Map<string, IdValue>,
    makers: Set<string>
): IdEvent[] {
    const events: IdEvent[] = [];
    let position = start;
    while (position < end) {
        const skipped = nested.find(([begin, stop]) => begin <= position && position < stop);
        if (skipped !== undefined) {
            position = skipped[1];
            continue;
        }
        const token = at(position);
        if (["for", "while", "if"].includes(token.value) && at(position + 1).value === "(") {
            const headerEnd = matchingIndexAt(at, position + 1);
            if (headerEnd !== null && at(headerEnd + 1).value === "{") {
                const bodyEnd = matchingIndexAt(at, headerEnd + 1);
                if (bodyEnd !== null) {
                    const inner = idEvents(at, headerEnd + 2, bodyEnd, nested, ids, makers);
                    if (token.value !== "if") events.push(...inner, ...inner);
                    else if (endsFunction(at, headerEnd + 2, bodyEnd)) events.push({ branch: inner });
                    else events.push(...inner);
                    position = bodyEnd + 1;
                    continue;
                }
            }
        }
        if (
            (token.value === "const" || token.value === "var") &&
            at(position + 1).kind === "identifier" &&
            at(position + 2).value === "="
        ) {
            const found = idExpression(at, position + 3, ids);
            if (found !== null && at(found[1]).value === ";") ids.set(at(position + 1).value, found[0]);
        }
        if (makesOperation(at, position, makers) && at(position + 3).value === ",") {
            const found = idExpression(at, position + 4, ids);
            if (found !== null && (found[0][1].length || found[0][2])) {
                events.push({ id: found[0], token: at(position + 4) });
            }
        }
        position++;
    }
    return events;
}

/** Whether a block's statements, from `start` to `end`, include a `throw` or `return` at its top level. */
function endsFunction(at: (position: number) => Token, start: number, end: number): boolean {
    let depth = 0;
    for (let position = start; position < end; position++) {
        const token = at(position);
        if (token.kind !== "string" && ["(", "[", "{"].includes(token.value)) depth++;
        else if (token.kind !== "string" && [")", "]", "}"].includes(token.value)) depth--;
        else if (depth === 0 && (token.value === "throw" || token.value === "return")) return true;
    }
    return false;
}

/**
 * Checks `idEvents`' ids are contiguous: for each id (and each id it's under), whether operations
 * under it resume after one which isn't.
 */
class IdOrder {
    seen = new Set<string>();
    // Each id interrupted since its last operation, by the event which interrupted it
    interrupted = new Map<string, { id: IdValue; token: Token }>();
    reported = new Set<string>();

    constructor(private module: Module) {}

    check(events: IdEvent[]): Problem[] {
        const problems: Problem[] = [];
        for (const event of events) {
            if ("branch" in event) {
                const state: [Set<string>, Map<string, { id: IdValue; token: Token }>] = [
                    new Set(this.seen),
                    new Map(this.interrupted)
                ];
                problems.push(...this.check(event.branch));
                [this.seen, this.interrupted] = state;
                continue;
            }
            const [root, parts] = event.id;
            const groups: [string, string[]][] = [];
            for (let length = 1; length <= parts.length; length++) groups.push([root, parts.slice(0, length)]);
            const groupKeys = groups.map((group) => JSON.stringify(group));
            for (const group of this.seen) {
                if (!groupKeys.includes(group) && !this.interrupted.has(group)) this.interrupted.set(group, event);
            }
            groups.forEach((group, i) => {
                const groupKey = groupKeys[i]!;
                const interrupter = this.interrupted.get(groupKey);
                if (interrupter !== undefined && !this.reported.has(groupKey)) {
                    this.reported.add(groupKey);
                    const [betweenRoot, betweenParts] = interrupter.id;
                    const name = group[1].map((part) => `"${part}"`).join(" + ");
                    const other = betweenParts.map((part) => `"${part}"`).join(" + ") || betweenRoot;
                    const line = this.module.position(interrupter.token.offset)[0] + 1;
                    problems.push(
                        new Problem(
                            event.token.offset,
                            event.token.end,
                            "error",
                            `Operations under ${name} resume after one under ${other} (line ${line}): Onshape needs all of ` +
                                "an id's operations to come one after another. Move them together, or give this one another " +
                                "id.",
                            "id-order"
                        )
                    );
                }
                this.seen.add(groupKey);
                this.interrupted.delete(groupKey);
            });
        }
        return problems;
    }
}

/**
 * Annotation strings with characters other than printable ASCII (like a degree sign), which Onshape
 * rejects ("Invalid character in 'Description' annotation: only printable ASCII allowed").
 */
function annotationAsciiProblems(module: Module): Problem[] {
    const tokens = module.index.tokens;
    const offsets = tokens.map((token) => token.offset);
    const problems: Problem[] = [];
    for (const node of module.parsed.nodes) {
        if (node.type !== "AnnotationMap") continue;
        for (let position = bisectLeft(offsets, node.start); position < bisectLeft(offsets, node.end); position++) {
            const token = tokens[position]!;
            if (token.kind === "string" && /[^\x20-\x7e]/.test(token.value)) {
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "error",
                        "Onshape only allows printable ASCII in annotations: spell out characters like ° (degrees).",
                        "annotation-ascii"
                    )
                );
            }
        }
    }
    return problems;
}

/** Whether a problem is one of wording.ts's, which are for the user to judge. */
export function isWording(code: string): boolean {
    return code.startsWith("wording-");
}

const IGNORE = /\/\/\s*fs check: ignore ([\w, -]+)/;

/**
 * Whether a problem is ignored by a comment on its line, or alone on the line before it:
 * `// fs check: ignore keyword-key` (codes separated by commas), with why. `wording` is every `wording-` code.
 */
export function isIgnored(module: Module, problem: Problem): boolean {
    const line = module.position(problem.start)[0];
    for (const text of [module.lineText(line), module.lineText(line - 1)]) {
        const match = IGNORE.exec(text);
        const codes = match?.[1]!.split(",").map((code) => code.trim()) ?? [];
        if (codes.includes(problem.code) || (codes.includes("wording") && isWording(problem.code))) return true;
    }
    return false;
}

const ASSIGNMENTS = new Set(["=", "+=", "-=", "*=", "/=", "%=", "^=", "~=", "||=", "&&="]);

/**
 * Local variables (and loop variables) which are set but never read, which Onshape warns about.
 * Reading it only to set it again (`x = append(x, y)`, `x += 1`) isn't using it.
 */
function unusedVariableProblems(module: Module): Problem[] {
    const index = module.index;
    const positions = new Map<number, number>();
    index.tokens.forEach((token, position) => positions.set(token.offset, position));
    const problems: Problem[] = [];
    for (const declaration of index.declarations) {
        if (declaration.kind !== "variable" || declaration.name === "_" || module.isTopLevel(declaration)) continue;
        let read = false;
        for (const reference of index.referencesByKey.get(declaration.key) ?? []) {
            if (reference.token.offset === declaration.token.offset) continue;
            if (!setsItself(index.tokens, positions.get(reference.token.offset)!, declaration.name)) {
                read = true;
                break;
            }
        }
        if (!read) {
            problems.push(
                new Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "warning",
                    `${declaration.name} is set but never used; name it _ if it isn't needed.`,
                    "unused-variable",
                    true
                )
            );
        }
    }
    return problems;
}

/**
 * Whether the reference at `position` is in a statement setting `name` (or an element or field of
 * it): the statement starts with it, and has an assignment at its top level.
 */
function setsItself(tokens: Token[], position: number, name: string): boolean {
    // Back to the statement's start: past brackets the reference is inside, to a ; { or } outside them
    let depth = 0;
    let start = position;
    while (start > 0) {
        const value = tokens[start - 1]!.value;
        if (value === ")" || value === "]") depth++;
        else if (value === "(" || value === "[") {
            if (depth === 0) {
                // A call or index the reference is inside is part of the statement; an if's or a loop's condition isn't
                if (value === "(" && start >= 2 && ["if", "for", "while"].includes(tokens[start - 2]!.value)) return false;
            } else {
                depth--;
            }
        } else if ((value === ";" || value === "{" || value === "}") && depth === 0) break;
        start--;
    }
    if (tokens[start]!.value !== name) return false;
    depth = 0;
    for (const token of tokens.slice(start)) {
        if (["(", "[", "{"].includes(token.value)) depth++;
        else if ([")", "]", "}"].includes(token.value)) {
            depth--;
            if (depth < 0) return false;
        } else if (token.value === ";" && depth === 0) return false;
        else if (ASSIGNMENTS.has(token.value) && depth === 0) return true;
    }
    return false;
}

/**
 * A feature's annotation (with a "Feature Type Name") must come right before its `defineFeature`:
 * Onshape attaches an annotation to the declaration after it.
 */
function featureAnnotationProblems(module: Module): Problem[] {
    const problems: Problem[] = [];
    const tokens = module.index.tokens;
    let depth = 0;
    tokens.forEach((token, index) => {
        if (["{", "(", "["].includes(token.value)) depth++;
        else if (["}", ")", "]"].includes(token.value)) depth--;
        if (depth !== 0 || token.value !== "annotation" || index + 1 >= tokens.length || tokens[index + 1]!.value !== "{") {
            return;
        }
        // The annotation's map, and what follows it
        let level = 0;
        let end = index + 1;
        let isFeature = false;
        while (end < tokens.length) {
            const value = tokens[end]!.value;
            if (value === "{") level++;
            else if (value === "}") {
                level--;
                if (level === 0) break;
            } else if (level === 1 && value === '"Feature Type Name"') isFeature = true;
            end++;
        }
        if (!isFeature) return;
        const following = tokens.slice(end + 1, end + 6);
        const values = following.map((t) => t.value);
        if (values.includes("defineFeature")) return;
        problems.push(
            new Problem(
                token.offset,
                token.end,
                "error",
                "A feature's annotation must be right before its defineFeature: Onshape attaches it to the declaration " +
                    "after it" +
                    (following.length ? ` (${following.length > 1 ? following[1]!.value : values[0]})` : "") +
                    ". Move what's between them above the annotation.",
                "feature-annotation"
            )
        );
    });
    return problems;
}

/**
 * Keywords used as map keys. `x.type` is a syntax error in Onshape, so a key like `"type"` can only
 * be read as `x["type"]`; avoid such keys unless a format needs them.
 */
function keywordKeyProblems(module: Module): Problem[] {
    const problems: Problem[] = [];
    const tokens = module.index.tokens;
    const generated = basename(module.path).endsWith(".gen.fs");
    tokens.forEach((token, index) => {
        const previous = index ? tokens[index - 1]! : null;
        const following = index + 1 < tokens.length ? tokens[index + 1]! : null;
        if (token.kind === "keyword" && previous !== null && (previous.value === "." || previous.value === "?.")) {
            problems.push(
                new Problem(
                    token.offset,
                    token.end,
                    "error",
                    `${token.value} is a keyword, so Onshape can't read it after a "."; write ["${token.value}"], or ` +
                        "better, rename the key.",
                    "keyword-key"
                )
            );
        } else if (
            !generated &&
            token.kind === "string" &&
            KEYWORDS.has(token.value.slice(1, -1)) &&
            previous !== null &&
            (previous.value === "{" || previous.value === ",") &&
            following !== null &&
            following.value === ":"
        ) {
            const bare = token.value.slice(1, -1);
            problems.push(
                new Problem(
                    token.offset,
                    token.end,
                    "warning",
                    `The key ${token.value} is a keyword, so it can only be read as ["${bare}"], not ` +
                        `.${bare}; use another name unless something needs this one.`,
                    "keyword-key"
                )
            );
        }
    });
    return problems;
}

/** Comparisons with true or false, which are redundant: `x == true` is `x`. */
function booleanComparisonProblems(module: Module): Problem[] {
    const problems: Problem[] = [];
    const tokens = module.index.tokens;
    tokens.forEach((token, index) => {
        if (token.value !== "==" && token.value !== "!=") return;
        for (const neighbor of [index ? tokens[index - 1]! : null, index + 1 < tokens.length ? tokens[index + 1]! : null]) {
            if (neighbor !== null && (neighbor.value === "true" || neighbor.value === "false")) {
                problems.push(
                    new Problem(
                        token.offset,
                        neighbor.offset > token.offset ? neighbor.end : token.end,
                        "warning",
                        `Comparing with ${neighbor.value} is redundant; use the value (or ! it) directly.`,
                        "boolean-comparison"
                    )
                );
            }
        }
    });
    return problems;
}

/** A ternary in another's `:` branch without parentheses: Onshape reads `a ? b : c ? d : e` as `(a ? b : c) ? d : e`. */
function chainedTernaryProblems(module: Module): Problem[] {
    const problems: Problem[] = [];
    // Per bracket depth: the ternaries awaiting their `:`, and whether one has ended in the current expression
    const levels = [{ open: 0, ended: false }];
    for (const token of module.index.tokens) {
        const level = levels[levels.length - 1]!;
        if (token.value === "(" || token.value === "[" || token.value === "{" || token.value === "?[") {
            levels.push({ open: 0, ended: false });
        } else if (token.value === ")" || token.value === "]" || token.value === "}") {
            if (levels.length > 1) levels.pop();
        } else if (token.value === "," || token.value === ";") {
            level.open = 0;
            level.ended = false;
        } else if (token.value === "?") {
            if (level.ended) {
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "error",
                        "Onshape reads a ? b : c ? d : e as (a ? b : c) ? d : e; parenthesize the second ternary.",
                        "chained-ternary"
                    )
                );
            }
            level.open++;
        } else if (token.value === ":" && level.open) {
            level.open--;
            level.ended = level.open === 0;
        }
    }
    return problems;
}

// The units a `LengthBoundSpec` gives a default for, as teams' Part Studios are in inches or millimeters
const BOUND_DEFAULT_UNITS = ["inch", "millimeter"];

/** `LengthBoundSpec` maps without an inch or millimeter default, which would be the other's converted. */
function boundDefaultProblems(module: Module): Problem[] {
    const problems: Problem[] = [];
    const tokens = module.index.tokens;
    tokens.forEach((token, index) => {
        if (
            !(
                token.value === "LengthBoundSpec" &&
                index >= 2 &&
                tokens[index - 1]!.value === "as" &&
                tokens[index - 2]!.value === "}"
            )
        ) {
            return;
        }
        // Back to the map's opening brace, collecting its keys: `(unit) :` at its top level
        let depth = 0;
        let cursor = index - 2;
        const units = new Set<string>();
        while (cursor >= 0) {
            const value = tokens[cursor]!.value;
            if (["}", "]", ")"].includes(value)) depth++;
            else if (["{", "[", "("].includes(value)) {
                depth--;
                if (depth === 0) break;
                if (
                    value === "(" &&
                    depth === 1 &&
                    cursor + 3 < index &&
                    tokens[cursor + 2]!.value === ")" &&
                    tokens[cursor + 3]!.value === ":"
                ) {
                    units.add(tokens[cursor + 1]!.value);
                }
            }
            cursor--;
        }
        if (cursor < 0) return;
        const missing = BOUND_DEFAULT_UNITS.filter((unit) => !units.has(unit));
        if (missing.length) {
            problems.push(
                new Problem(
                    tokens[cursor]!.offset,
                    token.end,
                    "warning",
                    `Give these bounds a default for ${missing.map((unit) => `(${unit})`).join(" and ")}, a round number ` +
                        "in it: teams' Part Studios are in inches or millimeters, and a unit without one gets the first " +
                        "unit's default, converted.",
                    "bound-defaults"
                )
            );
        }
    });
    return problems;
}

// A number this small (or smaller, but for 0) is a tolerance picked by eye: whether two things are the same is std's
// call, through its tolerant functions or `TOLERANCE` (docs/featurescript-style.md, "Tolerances, not margins")
const SMALL_CONSTANT = 1e-3;

/** The offsets each `{ ... } as <X>BoundSpec` map spans, whose minimums are std's way (1e-5 m) and not tolerances. */
function boundSpecSpans(tokens: Token[]): [number, number][] {
    const spans: [number, number][] = [];
    tokens.forEach((token, index) => {
        if (
            !(
                token.value.endsWith("BoundSpec") &&
                index >= 2 &&
                tokens[index - 1]!.value === "as" &&
                tokens[index - 2]!.value === "}"
            )
        ) {
            return;
        }
        let depth = 0;
        let cursor = index - 2;
        while (cursor >= 0) {
            const value = tokens[cursor]!.value;
            if (["}", "]", ")"].includes(value)) depth++;
            else if (["{", "[", "("].includes(value)) {
                depth--;
                if (depth === 0) break;
            }
            cursor--;
        }
        if (cursor >= 0) spans.push([tokens[cursor]!.offset, tokens[index - 2]!.end]);
    });
    return spans;
}

/**
 * Numbers no bigger than `SMALL_CONSTANT` (but 0), outside bounds: tolerances of our own, where std's tolerant functions
 * or `TOLERANCE` say whether two things are the same.
 */
function smallConstantProblems(module: Module): Problem[] {
    if (basename(module.path).endsWith(".gen.fs")) return [];
    const tokens = module.index.tokens;
    const spans = boundSpecSpans(tokens);
    const problems: Problem[] = [];
    for (const token of tokens) {
        if (token.kind !== "number") continue;
        const value = Number(token.value);
        if (Number.isNaN(value)) continue;
        if (value === 0 || value > SMALL_CONSTANT || spans.some(([start, end]) => start <= token.offset && token.offset < end)) {
            continue;
        }
        problems.push(
            new Problem(
                token.offset,
                token.end,
                "warning",
                `${token.value} looks like a tolerance of our own. Compare with a tolerant function (tolerantEquals, ` +
                    "tolerantLessThan, ...), or use TOLERANCE.zeroLength, zeroAngle or booleanDefaultTolerance.",
                "small-constant"
            )
        );
    }
    return problems;
}

/**
 * Conditions Onshape can't evaluate in a feature's precondition (or a predicate, which may be used
 * in one): only parameters, enum values, literals, and predicates work there.
 */
function preconditionProblems(module: Module, providers: Providers): Problem[] {
    const index = module.index;
    const regions: [number, number, Set<string>][] = [];
    for (const node of module.parsed.nodes) {
        if (node.type === "PreconditionBlock") {
            if (index.enclosing(node.token, FEATURE_TYPES) !== null) regions.push([node.start, node.end, new Set(["definition"])]);
        } else if (node.type === "PredicateDeclaration") {
            regions.push([
                node.start,
                node.end,
                new Set(
                    index.declarations
                        .filter((declaration) => declaration.kind === "parameter" && declaration.scopeStart === node.start)
                        .map((declaration) => declaration.name)
                )
            ]);
        }
    }
    const enums = new Set([...module.parsed.enums, ...stdlib().enumNames]);
    for (const [name, provided] of providers) if (provided[0]!.declaration.kind === "enum") enums.add(name);
    const problems: Problem[] = [];
    const tokens = index.tokens;
    for (const [start, end, allowed] of regions) {
        tokens.forEach((token, position) => {
            if (token.value !== "if" || !(start <= token.offset && token.offset < end)) return;
            if (position + 1 >= tokens.length || tokens[position + 1]!.value !== "(") return;
            let depth = 0;
            let cursor = position + 1;
            while (cursor < tokens.length) {
                const value = tokens[cursor]!.value;
                if (value === "(") depth++;
                if (value === ")") depth--;
                if (depth === 0) break;
                const current = tokens[cursor]!;
                cursor++;
                if (current.kind !== "identifier") continue;
                const previous = tokens[cursor - 2]!;
                const following = cursor < tokens.length ? tokens[cursor]! : null;
                if ([".", "?.", "is", "as", "::"].includes(previous.value) || (following !== null && following.value === "::")) {
                    continue; // A property, a type, or a namespace
                }
                if (allowed.has(current.value)) continue;
                if (enums.has(current.value) && following !== null && following.value === ".") continue;
                const local = index.declarationForToken(current);
                if (
                    local !== null &&
                    (local.kind === "predicate" ||
                        ((local.kind === "parameter" || local.kind === "variable") && local.scopeStart !== module.parsed.start))
                ) {
                    continue; // A predicate, or a local (e.g. loop) variable
                }
                if ((providers.get(current.value) ?? []).some((p) => p.declaration.kind === "predicate")) continue;
                if (stdlib().lookup(current.value).some((symbol) => symbol.kind === "predicate")) continue;
                if (local === null && !providers.has(current.value) && !stdlib().lookup(current.value).length) {
                    continue; // Undefined, which is reported separately
                }
                problems.push(
                    new Problem(
                        current.offset,
                        current.end,
                        "warning",
                        `Onshape can't evaluate ${current.value} in a precondition's condition; only parameters ` +
                            "(definition.x), enum values, literals, and predicates work there.",
                        "precondition"
                    )
                );
            }
        });
    }
    return problems;
}

/**
 * Reads deeper than a parameter in a feature's precondition, or a predicate one uses:
 * `definition.x.y` or `definition.x["y"]`, which Onshape rejects.
 */
function parameterFieldProblems(module: Module, inPreconditions: Set<string>): Problem[] {
    const index = module.index;
    const tokens = index.tokens;
    const regions: [number, number, Set<string>][] = [];
    for (const node of module.parsed.nodes) {
        if (node.type === "PreconditionBlock") {
            if (index.enclosing(node.token, FEATURE_TYPES) !== null) regions.push([node.start, node.end, new Set(["definition"])]);
        } else if (node.type === "PredicateDeclaration" && inPreconditions.has(key(module.path, node.start))) {
            regions.push([
                node.start,
                node.end,
                new Set(
                    index.declarations
                        .filter((declaration) => declaration.kind === "parameter" && declaration.scopeStart === node.start)
                        .map((declaration) => declaration.name)
                )
            ]);
        }
    }
    const annotations = module.parsed.nodes
        .filter((node) => node.type === "AnnotationMap")
        .map((node) => [node.start, node.end] as const);
    const problems: Problem[] = [];
    for (const [start, end, holders] of regions) {
        tokens.slice(0, -3).forEach((token, position) => {
            if (!(start <= token.offset && token.offset < end) || !holders.has(token.value) || token.kind !== "identifier") {
                return;
            }
            if (annotations.some(([a, b]) => a <= token.offset && token.offset < b)) return;
            const previous = position ? tokens[position - 1]! : null;
            if (previous !== null && (previous.value === "." || previous.value === "?.")) return;
            // The parameter: definition.x, or definition[name]
            let cursor = position + 1;
            if ((tokens[cursor]!.value === "." || tokens[cursor]!.value === "?.") && tokens[cursor + 1]!.kind === "identifier") {
                cursor += 2;
            } else if (tokens[cursor]!.value === "[") {
                let depth = 0;
                while (cursor < tokens.length) {
                    if (tokens[cursor]!.value === "[") depth++;
                    if (tokens[cursor]!.value === "]") depth--;
                    cursor++;
                    if (depth === 0) break;
                }
            } else {
                return;
            }
            if (cursor < tokens.length && [".", "?.", "["].includes(tokens[cursor]!.value)) {
                const last = cursor + 1 < tokens.length ? tokens[cursor + 1]! : tokens[cursor]!;
                problems.push(
                    new Problem(
                        token.offset,
                        last.end,
                        "error",
                        "Onshape can't use part of a parameter (like a lookup table's level) in a precondition: it " +
                            'rejects it ("Could not identify parameter id"). Drive a hidden parameter from it with editing ' +
                            "logic, and use that.",
                        "parameter-field"
                    )
                );
            }
        });
    }
    return dedupeProblems(problems);
}

/**
 * The key and value (without quotes) of a string value in an annotation, e.g.
 * `"Editing Logic Function" : "name"`, or of one of the strings in an array value, e.g.
 * `"UIHint" : ["SHOW_LABEL"]`.
 */
export function annotationString(module: Module, token: Token): [string, string] | null {
    if (
        token.kind !== "string" ||
        !module.parsed.nodes.some(
            (node) => node.type === "AnnotationMap" && node.start <= token.offset && token.offset < node.end
        )
    ) {
        return null;
    }
    const index = module.index;
    let previous = index.previousToken(token);
    if (previous !== null && (previous.value === "[" || previous.value === ",")) {
        // An item of an array: its key is before the array
        while (previous !== null && previous.value !== "[") {
            if ([":", "{", "}"].includes(previous.value)) return null;
            previous = index.previousToken(previous);
        }
        previous = previous !== null ? index.previousToken(previous) : null;
    }
    if (previous === null || previous.value !== ":") return null;
    const annotationKey = index.previousToken(previous);
    if (annotationKey === null || annotationKey.kind !== "string") return null;
    return [annotationKey.value.slice(1, -1), token.value.slice(1, -1)];
}

/** The PredicateDeclaration node of a predicate's declaration. */
export function predicateNode(module: Module, declaration: Declaration): AstNode | null {
    return (
        module.parsed.nodes.find(
            (node) =>
                node.type === "PredicateDeclaration" &&
                node.start <= declaration.token.offset &&
                declaration.token.offset < node.end
        ) ?? null
    );
}

/** The tokens of each entry of a map literal (`{ "a" : 1, "b" : 2 }`), without its braces. */
export function mapEntries(tokens: Token[]): Token[][] {
    if (!tokens.length || tokens[0]!.value !== "{") return [];
    const entries: Token[][] = [[]];
    let depth = 0;
    for (const token of tokens.slice(1)) {
        if (["(", "[", "{", "?["].includes(token.value)) depth++;
        else if ([")", "]", "}"].includes(token.value)) {
            if (depth === 0) break;
            depth--;
        } else if (token.value === "," && depth === 0) {
            entries.push([]);
            continue;
        }
        entries[entries.length - 1]!.push(token);
    }
    return entries.filter((entry) => entry.length);
}

/** A FeatureDeclaration's PreconditionBlock. */
export function featurePrecondition(module: Module, feature: AstNode): AstNode | null {
    return (
        module.parsed.nodes.find(
            (node) => node.type === "PreconditionBlock" && feature.start <= node.start && node.start < feature.end
        ) ?? null
    );
}

/** The annotation map just before a FeatureDeclaration (its "Feature Type Name" and so on). */
export function featureAnnotation(module: Module, feature: AstNode): AstNode | null {
    let best: AstNode | null = null;
    for (const node of module.parsed.nodes) {
        if (node.type === "AnnotationMap" && node.end <= feature.start && (best === null || node.end > best.end)) {
            best = node;
        }
    }
    return best;
}

/** The FunctionDeclaration node of a function's declaration. */
export function functionNode(module: Module, declaration: Declaration): AstNode | null {
    return (
        module.parsed.nodes.find(
            (node) =>
                node.type === "FunctionDeclaration" &&
                node.start <= declaration.token.offset &&
                declaration.token.offset < node.end
        ) ?? null
    );
}

/** The names of a function or predicate's parameters, in order. */
export function parameterNames(module: Module, node: AstNode): string[] {
    return [...module.index.declarations]
        .sort((a, b) => a.token.offset - b.token.offset)
        .filter((declaration) => declaration.kind === "parameter" && declaration.scopeStart === node.start)
        .map((declaration) => declaration.name);
}

const SCRIPT_SHAPE = "`function(context is Context, queries) { ... }`";

/** Where a script Onshape evaluates isn't one lambda taking a context and queries, which the endpoint requires. */
function scriptProblems(module: Module): Problem[] {
    if (!module.script) return [];
    const tokens = module.index.tokens;
    const problem = (start: number, end: number, message: string) =>
        new Problem(start, end, "error", message, "script");
    const first = tokens[0];
    if (first === undefined || first.value !== "function" || tokens[1]?.value !== "(") {
        const end = first === undefined ? 0 : (module.index.nextToken(first) ?? first).end;
        return [
            problem(first?.offset ?? 0, end, `Onshape evaluates only a lambda, with no header or imports: ${SCRIPT_SHAPE}.`)
        ];
    }
    const close = matchingIndex(tokens, 1);
    if (close === null) return [];
    const problems: Problem[] = [];
    const parameters = callArguments(tokens, 1);
    const context = parameters[0] ?? [];
    if (parameters.length !== 2 || context.length !== 3 || context[1]!.value !== "is" || context[2]!.value !== "Context") {
        problems.push(problem(tokens[1]!.offset, tokens[close]!.end, `A script takes a context and queries: ${SCRIPT_SHAPE}.`));
    }
    const open = tokens[close + 1];
    if (open?.value !== "{") {
        if (open !== undefined) problems.push(problem(open.offset, open.end, `A script's body follows its parameters: ${SCRIPT_SHAPE}.`));
        return problems;
    }
    const end = matchingIndex(tokens, close + 1);
    const after = end === null ? undefined : tokens[end + 1];
    if (after !== undefined) {
        problems.push(problem(after.offset, tokens.at(-1)!.end, "Nothing goes after a script's lambda."));
    }
    return problems;
}

/** The tokens of each argument of a call whose ( is at openIndex. */
export function callArguments(tokens: Token[], openIndex: number): Token[][] {
    const args: Token[][] = [[]];
    let depth = 0;
    for (let index = openIndex; index < tokens.length; index++) {
        const token = tokens[index]!;
        if (["(", "[", "{", "?["].includes(token.value)) {
            depth++;
            if (depth === 1) continue;
        } else if ([")", "]", "}"].includes(token.value)) {
            depth--;
            if (depth === 0) break;
        } else if (token.value === "," && depth === 1) {
            args.push([]);
            continue;
        }
        args[args.length - 1]!.push(token);
    }
    return args[0]!.length ? args : [];
}

/** The indexes of the parentheses around each if's condition in a region. */
export function* ifConditions(tokens: Token[], start: number, end: number): Iterable<[number, number]> {
    for (let position = 0; position < tokens.length; position++) {
        const token = tokens[position]!;
        if (token.value !== "if" || !(start <= token.offset && token.offset < end)) continue;
        if (position + 1 >= tokens.length || tokens[position + 1]!.value !== "(") continue;
        let depth = 0;
        for (let cursor = position + 1; cursor < tokens.length; cursor++) {
            if (tokens[cursor]!.value === "(") depth++;
            if (tokens[cursor]!.value === ")") depth--;
            if (depth === 0) {
                yield [position + 1, cursor];
                break;
            }
        }
    }
}

/** Whether a declaration is a feature's constant: `const name = defineFeature(...)`. */
function isFeatureConstant(module: Module, declaration: Declaration): boolean {
    const following = module.index.nextToken(declaration.token);
    const after = following !== null ? module.index.nextToken(following) : null;
    return following !== null && following.value === "=" && after !== null && after.value === "defineFeature";
}

/** Annotation keys Onshape doesn't know (ANNOTATION_KEYS), which it ignores. */
function annotationKeyProblems(module: Module): Problem[] {
    const tokens = module.index.tokens;
    const offsets = tokens.map((token) => token.offset);
    const problems: Problem[] = [];
    const lowered = [...ANNOTATION_KEYS].map((known) => known.toLowerCase());
    for (const node of module.parsed.nodes) {
        if (node.type !== "AnnotationMap") continue;
        let depth = 0;
        for (let position = bisectLeft(offsets, node.start); position < bisectLeft(offsets, node.end); position++) {
            const token = tokens[position]!;
            if (token.kind !== "string" && ["{", "[", "("].includes(token.value)) depth++;
            else if (token.kind !== "string" && ["}", "]", ")"].includes(token.value)) depth--;
            else if (
                depth === 1 &&
                token.kind === "string" &&
                position + 1 < tokens.length &&
                tokens[position + 1]!.value === ":" &&
                !ANNOTATION_KEYS.has(stripQuotes(token.value))
            ) {
                const annotationKey = stripQuotes(token.value);
                const close = getCloseMatches(annotationKey.toLowerCase(), lowered, 1, 0.6);
                const known = close.length ? [...ANNOTATION_KEYS].find((k) => k.toLowerCase() === close[0]) : undefined;
                const hint = known ? ` Did you mean "${known}"?` : "";
                problems.push(
                    new Problem(
                        token.offset,
                        token.end,
                        "error",
                        `Onshape doesn't know the annotation key "${annotationKey}", so it does nothing.${hint}`,
                        "annotation-key"
                    )
                );
            }
        }
    }
    return problems;
}

/**
 * The loops over array parameters' items in a region (`for (var item in ...) { ... }`): each item's
 * name, and its body's start and end offsets.
 */
export function arrayItemLoops(tokens: Token[], start: number, end: number): [string, number, number][] {
    const loops: [string, number, number][] = [];
    tokens.forEach((token, index) => {
        if (!(start <= token.offset && token.offset < end) || token.value !== "for" || token.kind === "string") return;
        if (index + 4 >= tokens.length || tokens[index + 2]!.value !== "var" || tokens[index + 4]!.value !== "in") return;
        const headerEnd = matchingIndex(tokens, index + 1);
        if (headerEnd === null || headerEnd + 1 >= tokens.length || tokens[headerEnd + 1]!.value !== "{") return;
        const bodyEnd = matchingIndex(tokens, headerEnd + 1);
        if (bodyEnd !== null) loops.push([tokens[index + 3]!.value, tokens[headerEnd + 1]!.offset, tokens[bodyEnd]!.end]);
    });
    return loops;
}

/** The index of the bracket closing the one at `index`, or null if there's no opening bracket there. */
export function matchingIndex(tokens: Token[], index: number): number | null {
    return matchingIndexAt((position) => tokens[position] ?? EOF_TOKEN, index, tokens.length);
}

function matchingIndexAt(at: (position: number) => Token, index: number, length = Infinity): number | null {
    const opening = at(index);
    if (opening.kind === "eof" || opening.kind === "string" || !["(", "[", "{"].includes(opening.value)) return null;
    let depth = 0;
    for (let position = index; position < length; position++) {
        const token = at(position);
        if (token.kind === "eof") return null;
        if (token.kind === "string") continue;
        if (["(", "[", "{"].includes(token.value)) depth++;
        else if ([")", "]", "}"].includes(token.value)) {
            depth--;
            if (depth === 0) return position;
        }
    }
    return null;
}

function dedupeProblems(problems: Problem[]): Problem[] {
    const seen = new Set<string>();
    const unique: Problem[] = [];
    for (const problem of problems) {
        const id = key(problem.start, problem.message);
        if (!seen.has(id)) {
            seen.add(id);
            unique.push(problem);
        }
    }
    return unique;
}

function unusedImport(imported: Import, name: string): Problem {
    return new Problem(imported.start, imported.end, "warning", `Nothing from ${name} is used.`, "unused-import", true);
}

/** True for identifiers which refer to a declaration (not keys, namespaces, or declarations). */
export function isReference(module: Module, token: Token): boolean {
    const index = module.index;
    if (token.kind !== "identifier" || index.ignoredOffsets.has(token.offset)) return false;
    const declaration = index.declarationByOffset.get(token.offset);
    if (declaration !== undefined && declaration.token.offset === token.offset) return false;
    const previous = index.previousToken(token);
    if (previous !== null && previous.value === "::") return false;
    const following = index.nextToken(token);
    if (following !== null && following.value === "::") return false;
    return !module.imports.some((imported) => imported.start <= token.offset && token.offset < imported.end);
}

function dedupe(results: [Module, Token][]): [Module, Token][] {
    const seen = new Set<string>();
    const unique: [Module, Token][] = [];
    for (const [module, token] of results) {
        const id = key(module.path, token.offset);
        if (!seen.has(id)) {
            seen.add(id);
            unique.push([module, token]);
        }
    }
    return unique;
}
