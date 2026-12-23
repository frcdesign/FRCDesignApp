/**
 * The FeatureScript language server.
 *
 * Run with `npx tsx fs/src/lsp/main.ts --stdio`. The VS Code extension in fs/vscode-extension/ bundles it and starts
 * it with Node.
 */

import {
    type CodeAction,
    CodeActionKind,
    type CompletionItem,
    type Connection,
    type Diagnostic,
    DiagnosticSeverity,
    DiagnosticTag,
    type DocumentHighlight,
    type DocumentLink,
    ErrorCodes,
    type FileOperationRegistrationOptions,
    FileOperationPatternKind,
    type FileRename,
    type InitializeParams,
    type InitializeResult,
    type Location,
    type LocationLink,
    type ParameterInformation,
    type Position,
    type Range,
    ResponseError,
    type SignatureHelp,
    type SymbolInformation,
    SymbolKind,
    TextDocumentSyncKind,
    type TextEdit,
    type WorkspaceEdit
} from "vscode-languageserver";
import { TextDocument } from "vscode-languageserver-textdocument";
import { findProject, findStdProject } from "../cli/config.ts";
import { pathImportEdits, relativePaths, renameStudioFiles } from "../cli/renames.ts";
import { stateLock } from "../cli/state.ts";
import { completionData, completionItems } from "./completion.ts";
import { diagnostics } from "./diagnostics.ts";
import { edits as formattingEditsOf, isGenerated } from "./formatter.ts";
import { DocComment, parseDoc, renderMarkdown } from "./fsdoc.ts";
import { declarationMarkdown, hoverMarkdown } from "./hover.ts";
import { documentSymbols, foldingRanges, tokenRange } from "./navigation.ts";
import { type ParsedProgram, parse } from "./parser.ts";
import { type Module, type Problem, type Severity, Project, RenameError } from "./project.ts";
import { annotationCompletions, definitionHover, projectCompletions, resolveItem } from "./project-completion.ts";
import { quickFixes } from "./quick-fixes.ts";
import { LineMap, type Token } from "./scanner.ts";
import { TOKEN_MODIFIERS, TOKEN_TYPES, buildSemanticTokens, encode } from "./semantic.ts";
import { type Signature, callAt, parseSignature, sourceSignature } from "./signatures.ts";
import { stdlib } from "./stdlib.ts";
import { SymbolIndex } from "./symbol-index.ts";
import { pathToUri, uriToPath } from "./uris.ts";
import { basename, join } from "../util/path.ts";
import { nodeFiles } from "../util/node-files.ts";
import { sorted } from "../util/text.ts";

export const NAME = "featurescript-language-server";
export const VERSION = "0.1.0";
const DIAGNOSTICS_DELAY = 300;

// A feature's dialog, as `fs ui` renders it, for the extension's preview (see fs/vscode-extension/src/uiPreview.ts).
// Rendering here, rather than with `fs ui`, keeps the parsed std library between renders, and renders unsaved changes.
export const RENDER_UI = "featurescript/renderUi";
// What the preview's page needs from the repo, so changing it doesn't mean reinstalling the extension
export const PREVIEW_PAGE = "featurescript/previewPage";
// The rest of `fs audit`'s page, for the preview: the lookup tables, writeup, and problems
export const AUDIT = "featurescript/audit";
// A part set's part, built offline in the configuration its preview chose (render.ts's `PartBuilder`)
export const BUILD_PART = "featurescript/buildPart";

/** Parsed state of one version of a document, computed lazily. */
class Analysis {
    private indexCache: SymbolIndex | null = null;
    private semanticCache: number[] | null = null;

    constructor(
        public version: number | null,
        public parsed: ParsedProgram
    ) {}

    get index(): SymbolIndex {
        return (this.indexCache ??= new SymbolIndex(this.parsed));
    }

    get semanticTokens(): number[] {
        return (this.semanticCache ??= encode(buildSemanticTokens(this.parsed)));
    }
}

/** A document: one the client has open, or a file read from disk (with no version). */
interface Document {
    uri: string;
    version: number | null;
    source: string;
    text: TextDocument;
}

const SEVERITIES: Record<Severity, DiagnosticSeverity> = {
    error: DiagnosticSeverity.Error,
    warning: DiagnosticSeverity.Warning,
    info: DiagnosticSeverity.Information
};

function toDiagnostic(module: Module, problem: Problem): Diagnostic {
    const diagnostic: Diagnostic = {
        range: moduleRange(module, problem.start, problem.end),
        message: problem.message,
        severity: SEVERITIES[problem.severity],
        code: problem.code,
        source: "featurescript"
    };
    if (problem.unnecessary) diagnostic.tags = [DiagnosticTag.Unnecessary];
    return diagnostic;
}

function moduleRange(module: Module, start: number, end: number): Range {
    return { start: position(module.position(start)), end: position(module.position(end)) };
}

function position([line, character]: [number, number]): Position {
    return { line, character };
}

/** Runs work in a snapshot of each project (see `Project.snapshot`), so it looks at each file once. */
function inSnapshots<T>(projects: Project[], work: () => T): T {
    const [first, ...rest] = projects;
    return first === undefined ? work() : first.snapshot(() => inSnapshots(rest, work));
}

// Files and folders, so renaming a folder renames the files in it
const RENAMED_FILES: FileOperationRegistrationOptions = {
    filters: [
        { scheme: "file", pattern: { glob: "**/*.fs", matches: FileOperationPatternKind.file } },
        { scheme: "file", pattern: { glob: "**", matches: FileOperationPatternKind.folder } }
    ]
};

const SYMBOL_KINDS: Record<string, SymbolKind> = {
    feature: SymbolKind.Class,
    function: SymbolKind.Function,
    predicate: SymbolKind.Function,
    operator: SymbolKind.Operator,
    enum: SymbolKind.Enum,
    type: SymbolKind.Struct,
    variable: SymbolKind.Constant
};

export class FeatureScriptServer {
    analyses = new Map<string, Analysis>();
    pendingDiagnostics = new Map<string, ReturnType<typeof setTimeout>>();
    projects: Project[] = [];
    openDocuments = new Map<string, TextDocument>();
    workspaceFolders: string[] = [];
    // Each publish of other files' diagnostics checks it's still the newest
    private publishGeneration = 0;

    constructor(public connection: Connection) {}

    get openUris(): Set<string> {
        return new Set(this.openDocuments.keys());
    }

    document(uri: string): Document {
        const open = this.openDocuments.get(uri);
        if (open) return { uri, version: open.version, source: open.getText(), text: open };
        const path = uriToPath(uri);
        let source = "";
        if (path !== null) {
            try {
                source = nodeFiles.readText(path);
            } catch {
                source = "";
            }
        }
        return { uri, version: null, source, text: TextDocument.create(uri, "featurescript", 0, source) };
    }

    analysis(document: Document): Analysis {
        const cached = this.analyses.get(document.uri);
        if (cached && cached.version === document.version && cached.parsed.source === document.source) return cached;
        const analysis = new Analysis(document.version, parse(document.source));
        // A script Onshape evaluates sees std with no imports
        if (this.projectModule(document.uri)?.[1].script) analysis.parsed.importsStdlib = true;
        this.analyses.set(document.uri, analysis);
        return analysis;
    }

    /**
     * The project containing a document (with its unsaved contents), if any: in its code folder, a scripts folder, or
     * its copy of std (so std's files can be navigated like the project's).
     */
    projectModule(uri: string): [Project, Module] | null {
        const path = uriToPath(uri);
        if (path === null) return null;
        let project = this.projects.find((p) => p.contains(path) || p.isScript(path) || p.inStd(path));
        if (project === undefined) {
            project = findProject(nodeFiles, path) ?? findStdProject(nodeFiles, path) ?? undefined;
            if (project === undefined) return null;
            this.projects.push(project);
        }
        const open = this.openDocuments.get(uri);
        if (open) project.overlays.set(nodeFiles.resolve(path), open.getText());
        const module = project.module(path);
        return module ? [project, module] : null;
    }

    close(uri: string): void {
        this.openDocuments.delete(uri);
        const path = uriToPath(uri);
        if (path !== null) {
            const resolved = nodeFiles.resolve(path);
            for (const project of this.projects) project.overlays.delete(resolved);
        }
    }

    /** Publishes diagnostics once the user pauses typing. */
    scheduleDiagnostics(uri: string): void {
        this.cancelDiagnostics(uri);
        this.pendingDiagnostics.set(
            uri,
            setTimeout(() => this.publishDiagnostics(uri), DIAGNOSTICS_DELAY)
        );
    }

    cancelDiagnostics(uri: string): void {
        const pending = this.pendingDiagnostics.get(uri);
        if (pending !== undefined) clearTimeout(pending);
        this.pendingDiagnostics.delete(uri);
    }

    publishDiagnostics(uri: string): void {
        this.pendingDiagnostics.delete(uri);
        const found = this.projectModule(uri);
        if (found) found[0].snapshot(() => this.publish(uri, found));
        else this.publish(uri, null);
        if (found) {
            // Other files' diagnostics depend on this one (on what it exports and uses); they're published one at a
            // time, so requests (like hovers) can be answered in between, and a newer edit cancels the rest
            const generation = ++this.publishGeneration;
            const others = sorted([...this.openUris].filter((other) => other !== uri));
            void this.publishOthers(others, found[0], generation);
        }
    }

    private async publishOthers(uris: string[], project: Project, generation: number): Promise<void> {
        for (const uri of uris) {
            await new Promise((resolve) => setImmediate(resolve));
            if (generation !== this.publishGeneration) return;
            if (!this.openDocuments.has(uri)) continue;
            const found = this.projectModule(uri);
            if (found && found[0] === project) project.snapshot(() => this.publish(uri, found));
        }
    }

    private publish(uri: string, found: [Project, Module] | null): void {
        const document = this.document(uri);
        let results: Diagnostic[];
        if (found && found[0].inStd(found[1].path)) {
            // Std's files aren't ours to fix
            results = [];
        } else if (found) {
            const [project, module] = found;
            results = project.check(module).map((problem) => toDiagnostic(module, problem));
        } else {
            results = diagnostics(this.analysis(document).parsed) as Diagnostic[];
        }
        void this.connection.sendDiagnostics({
            uri,
            ...(document.version !== null ? { version: document.version } : {}),
            diagnostics: results
        });
    }

    // Renames

    /**
     * Groups files and folders renamed in code folders by project, as renames from the old path to the new one
     * (relative to the code folder).
     */
    renames(files: FileRename[]): [Project, Map<string, string>][] {
        const groups = new Map<Project, Map<string, string>>();
        for (const file of files) {
            const old = uriToPath(file.oldUri);
            const now = uriToPath(file.newUri);
            if (old === null || now === null) continue;
            const project = this.projects.find((p) => p.contains(old)) ?? findProject(nodeFiles, old);
            if (project === null) continue;
            if (!this.projects.includes(project)) this.projects.push(project);
            const [oldPath, newPath] = relativePaths(project.codeDir, [old, now]);
            // Moved out of the code folder, which is like deleting it
            if (oldPath == null || newPath == null) continue;
            let group = groups.get(project);
            if (!group) groups.set(project, (group = new Map()));
            group.set(oldPath, newPath);
        }
        return [...groups];
    }

    /** Edits to the imports by path of files being renamed, in every file importing them. */
    renameEdits(files: FileRename[]): Record<string, TextEdit[]> {
        const changes: Record<string, TextEdit[]> = {};
        for (const [project, renames] of this.renames(files)) {
            for (const path of project.listFiles()) {
                let source = project.overlays.get(path);
                if (source === undefined) source = nodeFiles.readText(path);
                const edits = pathImportEdits(source, renames);
                if (!edits.length) continue;
                const lines = new LineMap(source);
                changes[pathToUri(path)] = edits.map(([start, end, text]) => ({
                    range: { start: position(lines.position(start)), end: position(lines.position(end)) },
                    newText: text
                }));
            }
        }
        return changes;
    }

    /** Keeps renamed files synced with their Feature Studios, in fs-studios.json. */
    async recordRenames(files: FileRename[]): Promise<void> {
        for (const [project, renames] of this.renames(files)) {
            // Waits for an fs command changing fs-studios.json to finish, so neither loses the other's changes
            await stateLock(project.studiosPath, async () => renameStudioFiles(project.studiosPath, renames));
        }
    }

    /** Runs a request in a snapshot of every project, so it looks at each file once. */
    snapshotted<T>(work: () => T): T {
        return inSnapshots([...this.projects], work);
    }

    offsetAt(document: Document, at: Position): number {
        return document.text.offsetAt(at);
    }

    // Requests

    semanticTokens(uri: string): { data: number[] } {
        const analysis = this.analysis(this.document(uri));
        const found = this.projectModule(uri);
        if (found) {
            // Depends on the files this one imports, so it isn't cached
            const [project, module] = found;
            return { data: encode(buildSemanticTokens(analysis.parsed, project.importedNames(module))) };
        }
        return { data: analysis.semanticTokens };
    }

    /**
     * The edits formatting a document makes, if it's formatted: not generated files or std's (which are formatted by
     * what makes them), or files with syntax errors (which may not be what's meant yet).
     */
    formattingEdits(uri: string): TextEdit[] {
        const path = uriToPath(uri);
        if (path !== null && (isGenerated(basename(path)) || this.inStd(path))) return [];
        const document = this.document(uri);
        const analysis = this.analysis(document);
        if (diagnostics(analysis.parsed).length) return [];
        const lines = analysis.parsed.lineMap;
        return formattingEditsOf(document.source).map(([start, end, text]) => ({
            range: { start: position(lines.position(start)), end: position(lines.position(end)) },
            newText: text
        }));
    }

    /** Whether a file is in a project's copy of std. */
    private inStd(path: string): boolean {
        return this.projects.some((project) => project.inStd(path)) || findStdProject(nodeFiles, path) !== null;
    }

    definitionLinks(uri: string, at: Position): LocationLink[] | null {
        const document = this.document(uri);
        const index = this.analysis(document).index;
        const offset = this.offsetAt(document, at);
        const origin = index.tokenAt(offset);
        const declaration = index.definitionAt(offset);
        if (declaration === null) return this.projectDefinitionLinks(uri, offset);
        const target = tokenRange(declaration.token);
        return [
            {
                targetUri: uri,
                targetRange: target,
                targetSelectionRange: target,
                originSelectionRange: tokenRange(origin ?? declaration.token)
            }
        ];
    }

    /** Definitions in other files: imported declarations, and the files imports refer to. */
    private projectDefinitionLinks(uri: string, offset: number): LocationLink[] | null {
        const found = this.projectModule(uri);
        if (!found) return null;
        const [project, module] = found;
        const imported = module.importAt(offset);
        if (imported) {
            const target = imported.isStd ? project.stdModule(imported.path) : project.resolve(imported);
            if (target === null) return null;
            const start: Range = { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } };
            return [
                {
                    targetUri: pathToUri(target.path),
                    targetRange: start,
                    targetSelectionRange: start,
                    originSelectionRange: tokenRange(imported.token)
                }
            ];
        }
        const origin = module.index.tokenAt(offset);
        let definitions = project.definitions(module, offset);
        if (!definitions.length) definitions = project.stdDefinitions(module, offset);
        const links: LocationLink[] = definitions.map(([owner, declaration]) => {
            const link: LocationLink = {
                targetUri: pathToUri(owner.path),
                targetRange: tokenRange(declaration.token),
                targetSelectionRange: tokenRange(declaration.token)
            };
            if (origin) link.originSelectionRange = tokenRange(origin);
            return link;
        });
        return links.length ? links : null;
    }

    references(uri: string, at: Position, includeDeclaration: boolean): Location[] {
        const document = this.document(uri);
        const offset = this.offsetAt(document, at);
        const found = this.projectModule(uri);
        if (found) {
            const [project, module] = found;
            return project
                .references(module, offset, includeDeclaration)
                .map(([owner, token]) => ({ uri: pathToUri(owner.path), range: tokenRange(token) }));
        }
        const index = this.analysis(document).index;
        return index
            .referencesAt(offset, includeDeclaration)
            .map((reference) => ({ uri, range: tokenRange(reference.token) }));
    }

    prepareRename(uri: string, at: Position): Range | null {
        const document = this.document(uri);
        const offset = this.offsetAt(document, at);
        const found = this.projectModule(uri);
        if (!found) return null;
        const [project, module] = found;
        const token = module.index.tokenAt(offset);
        if (token === null || token.kind !== "identifier") return null;
        try {
            // A name it couldn't clash with, to see whether it can be renamed at all
            project.renameEdits(module, offset, token.value + "_renamed");
        } catch (error) {
            if (error instanceof RenameError) throw new ResponseError(ErrorCodes.InternalError, error.message);
            throw error;
        }
        return tokenRange(token);
    }

    rename(uri: string, at: Position, newName: string): WorkspaceEdit | null {
        const document = this.document(uri);
        const offset = this.offsetAt(document, at);
        const found = this.projectModule(uri);
        if (!found) return null;
        const [project, module] = found;
        let edits: Map<string, [number, number][]>;
        try {
            edits = project.renameEdits(module, offset, newName);
        } catch (error) {
            if (error instanceof RenameError) throw new ResponseError(ErrorCodes.InternalError, error.message);
            throw error;
        }
        const changes: Record<string, TextEdit[]> = {};
        for (const [path, spans] of edits) {
            const owner = project.module(path);
            if (owner === null) continue;
            changes[pathToUri(path)] = spans.map(([start, end]) => ({
                range: moduleRange(owner, start, end),
                newText: newName
            }));
        }
        return { changes };
    }

    /** Quick fixes for the problems in the range (see quick-fixes.ts). */
    codeActions(uri: string, range: Range): CodeAction[] | null {
        const document = this.document(uri);
        const found = this.projectModule(uri);
        if (!found) return null;
        const [project, module] = found;
        const start = this.offsetAt(document, range.start);
        const end = this.offsetAt(document, range.end);
        const problems = project.check(module).filter((problem) => problem.start <= end && start <= problem.end);
        return quickFixes(project, module, problems).map((fix) => ({
            title: fix.title,
            kind: CodeActionKind.QuickFix,
            diagnostics: [toDiagnostic(module, fix.problem)],
            edit: {
                changes: {
                    [uri]: fix.edits.map(([editStart, editEnd, text]) => ({
                        range: moduleRange(module, editStart, editEnd),
                        newText: text
                    }))
                }
            },
            isPreferred: true
        }));
    }

    /** Each import's path, linked to the file it imports (the project's, or std's copy). */
    documentLinks(uri: string): DocumentLink[] | null {
        const found = this.projectModule(uri);
        if (!found) return null;
        const [project, module] = found;
        const links: DocumentLink[] = [];
        for (const imported of module.imports) {
            const target = imported.isStd ? project.stdModule(imported.path) : project.resolve(imported);
            if (target === null) continue;
            links.push({ range: tokenRange(imported.token), target: pathToUri(target.path), tooltip: target.relative });
        }
        return links;
    }

    documentHighlights(uri: string, at: Position): DocumentHighlight[] {
        const document = this.document(uri);
        const index = this.analysis(document).index;
        const offset = this.offsetAt(document, at);
        return index.referencesAt(offset, true).map((reference) => ({ range: tokenRange(reference.token) }));
    }

    hover(uri: string, at: Position): { contents: { kind: "markdown"; value: string }; range: Range } | null {
        const document = this.document(uri);
        const analysis = this.analysis(document);
        const offset = this.offsetAt(document, at);
        const token = analysis.index.tokenAt(offset);
        let result: [string, Token] | null = null;
        if (token !== null && analysis.index.declarationForToken(token) === null) {
            result = this.projectHover(uri, offset);
        }
        result ??= hoverMarkdown(analysis.parsed, analysis.index, offset);
        if (result === null) return null;
        const [markdown, hovered] = result;
        return { contents: { kind: "markdown", value: markdown }, range: tokenRange(hovered) };
    }

    private projectHover(uri: string, offset: number): [string, Token] | null {
        const found = this.projectModule(uri);
        if (!found) return null;
        const [project, module] = found;
        const imported = module.importAt(offset);
        if (imported) {
            const target = project.resolve(imported);
            if (target === null) return null;
            const [exported] = project.exportedNames(target);
            const names = sorted(exported.keys());
            const listed = names
                .slice(0, 30)
                .map((name) => `\`${name}\``)
                .join(", ");
            const more = names.length > 30 ? ` and ${names.length - 30} more` : "";
            let markdown = `**${target.relative}**`;
            if (listed) markdown += `\n\nExports ${listed}${more}`;
            return [markdown, imported.token];
        }
        const token = module.index.tokenAt(offset);
        const parameter = token !== null ? definitionHover(project, module, offset) : null;
        if (token !== null && parameter !== null) return [parameter, token];
        const definitions = project.definitions(module, offset);
        if (token === null || !definitions.length) return null;
        const sections = definitions
            .slice(0, 5)
            .map(([owner, declaration]) => declarationMarkdown(owner.parsed, declaration) + `\n\nFrom \`${owner.relative}\``);
        return [sections.join("\n\n---\n\n"), token];
    }

    completion(uri: string, at: Position): CompletionItem[] | null {
        const document = this.document(uri);
        const analysis = this.analysis(document);
        const offset = this.offsetAt(document, at);
        const annotation = annotationCompletions(document.source, offset);
        if (annotation !== null) return annotation;
        const data = completionData(analysis.parsed, offset);
        if (data === null) {
            const found = this.projectModule(uri);
            if (found === null) return null;
            const [project, module] = found;
            return projectCompletions(project, module, module.parsed.source, offset);
        }
        const lineMap = analysis.parsed.lineMap;
        return completionItems(data, {
            start: position(lineMap.position(data.replacementStart)),
            end: position(lineMap.position(data.replacementEnd))
        });
    }

    signatureHelp(uri: string, at: Position): SignatureHelp | null {
        const document = this.document(uri);
        const analysis = this.analysis(document);
        const call = callAt(analysis.parsed.tokens, this.offsetAt(document, at));
        if (call === null) return null;
        const signature = this.callSignature(uri, analysis, call.callee);
        if (signature === null) return null;
        let documentation: { kind: "markdown"; value: string } | undefined;
        if (signature.doc !== null) {
            // Its parameters are shown one at a time
            const overview = Object.assign(new DocComment(), signature.doc, { params: [] });
            const markdown = renderMarkdown(overview, signature.label);
            if (markdown) documentation = { kind: "markdown", value: markdown };
        }
        const parameters: ParameterInformation[] = signature.parameterOffsets().map((offsets, index) => {
            const doc = signature.parameterDoc(index);
            const parameter: ParameterInformation = { label: offsets };
            if (doc) parameter.documentation = { kind: "markdown", value: doc };
            return parameter;
        });
        return {
            signatures: [{ label: signature.label, ...(documentation ? { documentation } : {}), parameters }],
            activeSignature: 0,
            activeParameter: Math.min(call.argument, Math.max(parameters.length - 1, 0))
        };
    }

    /** The signature of the function, predicate, or feature called by name at callee. */
    private callSignature(uri: string, analysis: Analysis, callee: Token): Signature | null {
        const callable = new Set(["function", "predicate", "feature"]);
        const found = this.projectModule(uri);
        if (found) {
            const [project, module] = found;
            for (const [owner, declaration] of project.definitions(module, callee.offset)) {
                if (callable.has(declaration.kind)) {
                    return sourceSignature(owner.parsed.source, declaration.name, declaration.token.line);
                }
            }
        }
        const local = analysis.index.declarationForToken(callee);
        if (local !== null) {
            if (callable.has(local.kind)) return sourceSignature(analysis.parsed.source, local.name, local.token.line);
            return null;
        }
        if (!analysis.parsed.importsStdlib) return null;
        const symbol = stdlib().choose(callee.value, "(");
        if (symbol === null || (symbol.kind !== "function" && symbol.kind !== "predicate") || !symbol.signature) {
            return null;
        }
        const signature = parseSignature(symbol.name, symbol.signature);
        if (signature !== null && symbol.doc) signature.doc = parseDoc(symbol.doc);
        return signature;
    }

    workspaceSymbols(query: string): SymbolInformation[] {
        query = query.toLowerCase();
        const results: SymbolInformation[] = [];
        for (const project of this.projects.length ? [...this.projects] : this.workspaceProjects()) {
            for (const module of project.modules()) {
                const uri = pathToUri(module.path);
                for (const [name, declarations] of module.topLevel) {
                    if (!name.toLowerCase().includes(query)) continue;
                    for (const declaration of declarations) {
                        results.push({
                            name,
                            kind: SYMBOL_KINDS[declaration.kind] ?? SymbolKind.Variable,
                            location: { uri, range: tokenRange(declaration.token) },
                            containerName: module.relative
                        });
                    }
                }
            }
        }
        return results;
    }

    private workspaceProjects(): Project[] {
        for (const folder of this.workspaceFolders) {
            const path = uriToPath(folder);
            const project = path !== null ? findProject(nodeFiles, join(path, "featurescripts")) : null;
            if (project) this.projects.push(project);
        }
        return this.projects;
    }

    // The preview's requests (see preview.ts)

    async previewRequest(method: string, params: unknown): Promise<unknown> {
        const preview = await import("./preview.ts");
        if (method === PREVIEW_PAGE) return preview.previewPage();
        const uri = param(params, "uri");
        const path = typeof uri === "string" ? uriToPath(uri) : null;
        const found = path !== null ? this.projectModule(uri as string) : null;
        if (method === AUDIT) return preview.audit(path, found);
        if (method === BUILD_PART) return preview.buildPart(path, found, params);
        return preview.renderUi(path, found, params);
    }
}

/** A field of a custom request's params. */
export function param(params: unknown, name: string): unknown {
    return typeof params === "object" && params !== null ? (params as Record<string, unknown>)[name] : undefined;
}

/** Answers a connection's requests until it closes. */
export function startServer(connection: Connection): FeatureScriptServer {
    const server = new FeatureScriptServer(connection);

    connection.onInitialize((params: InitializeParams): InitializeResult => {
        if (params.workspaceFolders?.length) server.workspaceFolders = params.workspaceFolders.map((folder) => folder.uri);
        else if (params.rootUri) server.workspaceFolders = [params.rootUri];
        return {
            capabilities: {
                textDocumentSync: { openClose: true, change: TextDocumentSyncKind.Incremental, save: false },
                semanticTokensProvider: {
                    legend: { tokenTypes: [...TOKEN_TYPES], tokenModifiers: [...TOKEN_MODIFIERS] },
                    full: true
                },
                documentSymbolProvider: true,
                foldingRangeProvider: true,
                documentFormattingProvider: true,
                documentRangeFormattingProvider: true,
                definitionProvider: true,
                declarationProvider: true,
                referencesProvider: true,
                renameProvider: { prepareProvider: true },
                codeActionProvider: { codeActionKinds: [CodeActionKind.QuickFix] },
                documentLinkProvider: {},
                documentHighlightProvider: true,
                hoverProvider: true,
                completionProvider: { triggerCharacters: [".", '"', "'", "{", ","], resolveProvider: true },
                signatureHelpProvider: { triggerCharacters: ["(", ","], retriggerCharacters: [","] },
                workspaceSymbolProvider: true,
                workspace: { fileOperations: { willRename: RENAMED_FILES, didRename: RENAMED_FILES } }
            },
            serverInfo: { name: NAME, version: VERSION }
        };
    });

    connection.onDidOpenTextDocument(({ textDocument }) => {
        server.openDocuments.set(
            textDocument.uri,
            TextDocument.create(textDocument.uri, textDocument.languageId, textDocument.version, textDocument.text)
        );
        server.publishDiagnostics(textDocument.uri);
    });

    connection.onDidChangeTextDocument(({ textDocument, contentChanges }) => {
        const open = server.openDocuments.get(textDocument.uri);
        if (open) {
            server.openDocuments.set(
                textDocument.uri,
                TextDocument.update(open, contentChanges, textDocument.version)
            );
        }
        server.scheduleDiagnostics(textDocument.uri);
    });

    connection.onDidCloseTextDocument(({ textDocument }) => {
        const uri = textDocument.uri;
        server.analyses.delete(uri);
        server.cancelDiagnostics(uri);
        server.close(uri);
        void connection.sendDiagnostics({ uri, diagnostics: [] });
    });

    connection.workspace.onWillRenameFiles((params) =>
        server.snapshotted(() => {
            const changes = server.renameEdits(params.files);
            return Object.keys(changes).length ? { changes } : null;
        })
    );
    connection.workspace.onDidRenameFiles((params) => server.recordRenames(params.files));

    connection.languages.semanticTokens.on((params) => server.semanticTokens(params.textDocument.uri));
    connection.onDocumentSymbol((params) => documentSymbols(server.analysis(server.document(params.textDocument.uri)).parsed));
    connection.onFoldingRanges((params) => foldingRanges(server.analysis(server.document(params.textDocument.uri)).parsed));
    connection.onDocumentFormatting((params) => server.formattingEdits(params.textDocument.uri));
    connection.onDocumentRangeFormatting((params) => {
        // Changes to the selected lines (the whole file is formatted, since a line's indentation depends on those
        // before)
        const first = params.range.start.line;
        let last = params.range.end.line;
        if (params.range.end.character === 0 && last > first) last--;
        return server
            .formattingEdits(params.textDocument.uri)
            .filter((edit) => edit.range.start.line <= last && edit.range.end.line >= first);
    });
    connection.onDefinition((params) =>
        server.snapshotted(() => server.definitionLinks(params.textDocument.uri, params.position))
    );
    connection.onDeclaration((params) =>
        server.snapshotted(() => server.definitionLinks(params.textDocument.uri, params.position))
    );
    connection.onReferences((params) =>
        server.snapshotted(() =>
            server.references(params.textDocument.uri, params.position, params.context.includeDeclaration)
        )
    );
    connection.onPrepareRename((params) =>
        server.snapshotted(() => server.prepareRename(params.textDocument.uri, params.position))
    );
    connection.onRenameRequest((params) =>
        server.snapshotted(() => server.rename(params.textDocument.uri, params.position, params.newName))
    );
    connection.onCodeAction((params) => server.snapshotted(() => server.codeActions(params.textDocument.uri, params.range)));
    connection.onDocumentLinks((params) => server.snapshotted(() => server.documentLinks(params.textDocument.uri)));
    connection.onDocumentHighlight((params) =>
        server.snapshotted(() => server.documentHighlights(params.textDocument.uri, params.position))
    );
    connection.onHover((params) => server.snapshotted(() => server.hover(params.textDocument.uri, params.position)));
    connection.onCompletion((params) =>
        server.snapshotted(() => server.completion(params.textDocument.uri, params.position))
    );
    connection.onCompletionResolve((item) => resolveItem(item));
    connection.onSignatureHelp((params) =>
        server.snapshotted(() => server.signatureHelp(params.textDocument.uri, params.position))
    );
    connection.onWorkspaceSymbol((params) => server.snapshotted(() => server.workspaceSymbols(params.query)));

    for (const method of [PREVIEW_PAGE, AUDIT, RENDER_UI, BUILD_PART]) {
        connection.onRequest(method, (params: unknown) => server.previewRequest(method, params));
    }

    connection.listen();
    return server;
}

