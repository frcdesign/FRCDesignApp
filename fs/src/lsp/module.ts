/** One parsed .fs file, and what it imports and declares. */

import { type ParsedProgram, parse } from "./parser.ts";
import type { Token } from "./scanner.ts";
import { type Declaration, SymbolIndex, pushTo } from "./symbol-index.ts";

const ELEMENT_ID = /^[0-9a-f]{24}$/;
// Another document's Part Studio or Feature Studio, by document, version, and element id
const OTHER_DOCUMENT = /^[0-9a-f]{24}\/[0-9a-f]{24}\/[0-9a-f]{24}$/;
export const STD_PREFIX = "onshape/std/";
export const COMMON_STD = STD_PREFIX + "common.fs";

export const TOP_LEVEL_KINDS = new Set([
    "feature",
    "function",
    "predicate",
    "operator",
    "enum",
    "type",
    "variable"
]);
const DECLARATION_KEYWORDS = new Set(["const", "function", "predicate", "operator", "enum", "type"]);

export class Import {
    constructor(
        public path: string,
        /** The path string */
        public token: Token,
        public start: number,
        public end: number,
        public exported: boolean,
        public namespace: string | null
    ) {}

    get isStd(): boolean {
        return this.path.startsWith(STD_PREFIX);
    }

    get elementId(): string | null {
        return ELEMENT_ID.test(this.path) ? this.path : null;
    }

    /** Whether it imports from another document (`document id/version id/element id`), which nothing here checks. */
    get otherDocument(): boolean {
        return OTHER_DOCUMENT.test(this.path);
    }

    /** The imported file's path in the code folder, for imports by path (see `fs push`). */
    get codePath(): string | null {
        if (this.isStd || this.namespace || !this.path.endsWith(".fs")) return null;
        return this.path;
    }
}

export class Module {
    path: string;
    relative: string;
    parsed: ParsedProgram;
    index: SymbolIndex;
    lines: string[];
    imports: Import[];
    topLevel = new Map<string, Declaration[]>();
    exports = new Map<string, Declaration[]>();

    constructor(
        path: string,
        relative: string,
        source: string,
        /**
         * Whether it's a script Onshape evaluates (its evaluate FeatureScript endpoint): one lambda, with no header or
         * imports, which sees std's common.fs.
         */
        public script = false
    ) {
        this.path = path;
        this.relative = relative;
        this.parsed = parse(source);
        if (script) this.parsed.importsStdlib = true;
        this.index = new SymbolIndex(this.parsed);
        this.lines = source.split("\n");
        this.imports = [...this.findImports()];
        for (const declaration of this.index.declarations) {
            if (!this.isTopLevel(declaration)) continue;
            pushTo(this.topLevel, declaration.name, declaration);
            if (this.isExported(declaration)) pushTo(this.exports, declaration.name, declaration);
        }
    }

    toString(): string {
        return `Module(${this.relative})`;
    }

    /** The 0-based (line, UTF-16 character) of an offset. */
    position(offset: number): [number, number] {
        return this.parsed.lineMap.position(offset);
    }

    lineText(line: number): string {
        return line >= 0 && line < this.lines.length ? this.lines[line]! : "";
    }

    importAt(offset: number): Import | null {
        return (
            this.imports.find(
                (imported) => imported.token.offset <= offset && offset <= imported.token.end
            ) ?? null
        );
    }

    private *findImports(): Iterable<Import> {
        for (const node of this.parsed.nodes) {
            if (node.type !== "ImportDeclaration" && node.type !== "NamespacedImportDeclaration") {
                continue;
            }
            const tokens = this.index.tokens.filter(
                (token) => node.start <= token.offset && token.offset < node.end
            );
            let pathToken: Token | null = null;
            for (let i = 0; i < tokens.length - 2; i++) {
                if (
                    tokens[i]!.value === "path" &&
                    tokens[i + 1]!.value === ":" &&
                    tokens[i + 2]!.kind === "string"
                ) {
                    pathToken = tokens[i + 2]!;
                    break;
                }
            }
            if (pathToken === null) continue;
            const before = tokens.length ? this.index.previousToken(tokens[0]!) : null;
            yield new Import(
                pathToken.value.slice(1, -1),
                pathToken,
                node.start,
                node.end,
                before !== null && before.value === "export",
                node.type === "NamespacedImportDeclaration" ? node.name : null
            );
        }
    }

    isTopLevel(declaration: Declaration): boolean {
        return (
            TOP_LEVEL_KINDS.has(declaration.kind) &&
            declaration.scopeStart === this.parsed.start &&
            declaration.scopeEnd === this.parsed.end
        );
    }

    private isExported(declaration: Declaration): boolean {
        const keyword = this.index.previousToken(declaration.token);
        if (keyword === null || !DECLARATION_KEYWORDS.has(keyword.value)) return false;
        const exported = this.index.previousToken(keyword);
        return exported !== null && exported.value === "export";
    }
}
