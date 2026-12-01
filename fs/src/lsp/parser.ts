/**
 * A tolerant FeatureScript parser.
 *
 * The parser never fails: it recovers from incomplete code while the user is typing and records
 * just enough structure (declarations, scopes, maps vs. blocks, ...) to power highlighting and
 * navigation.
 *
 * Ported from gatrall/featurescript-language-support (MIT).
 */

import {
    ASSIGNMENT_OPERATORS,
    LineMap,
    ScanResult,
    Token,
    type TokenKind,
    type Unterminated,
    isIdentifierToken,
    scan
} from "./scanner.ts";

export type NodeType =
    | "Program"
    | "VersionDirective"
    | "ImportDeclaration"
    | "NamespacedImportDeclaration"
    | "AnnotationStatement"
    | "AnnotationMap"
    | "TopLevelConst"
    | "FeatureDeclaration"
    | "FunctionDeclaration"
    | "FunctionExpression"
    | "ArrowFunction"
    | "PredicateDeclaration"
    | "OperatorDeclaration"
    | "EnumDeclaration"
    | "EnumMember"
    | "TypeDeclaration"
    | "PreconditionBlock"
    | "Block"
    | "MapLiteral"
    | "ArrayLiteral"
    | "FunctionCall"
    | "MemberAccess"
    | "SafeMemberAccess"
    | "IndexAccess"
    | "SafeIndexAccess"
    | "BoxAccess"
    | "SafeBoxAccess"
    | "NamespaceAccess"
    | "TypeCheck"
    | "TypeConversion";

export type SemanticType =
    | "namespace"
    | "enum"
    | "enumMember"
    | "type"
    | "function"
    | "variable"
    | "parameter"
    | "property"
    | "decorator"
    | "keyword"
    | "string"
    | "number"
    | "operator"
    | "feature"
    | "predicate"
    | "annotationKey"
    | "mapKey";

export type SemanticModifier =
    | "declaration"
    | "definition"
    | "readonly"
    | "modification"
    | "documentation"
    | "defaultLibrary";

export type SymbolKind =
    | "feature"
    | "function"
    | "predicate"
    | "enum"
    | "enumMember"
    | "type"
    | "variable"
    | "parameter"
    | "namespace";

export interface AstNode {
    type: NodeType;
    start: number;
    end: number;
    token: Token;
    name: string | null;
}

export interface SemanticHint {
    token: Token;
    type: SemanticType;
    modifiers: SemanticModifier[];
}

export interface SymbolInfo {
    name: string;
    kind: SymbolKind;
    token: Token;
    readonly: boolean | null;
    parent: string | null;
}

export interface ParsedProgram {
    source: string;
    start: number;
    end: number;
    tokens: Token[];
    lineMap: LineMap;
    unterminated: Unterminated[];
    nodes: AstNode[];
    hints: SemanticHint[];
    symbols: Map<string, SymbolInfo>;
    variables: Map<string, SymbolInfo>;
    parameters: Map<string, SymbolInfo>;
    enums: Set<string>;
    enumMembers: Map<string, string[]>;
    importsStdlib: boolean;
}

const EXPRESSION_STOPS: ReadonlySet<string> = new Set([";", ",", "}", ")"]);

const STRUCTURAL_KEYWORDS: ReadonlySet<string> = new Set([
    "annotation",
    "enum",
    "export",
    "function",
    "import",
    "operator",
    "precondition",
    "predicate",
    "returns",
    "type",
    "typecheck",
    "typeconvert",
    "if",
    "else",
    "for",
    "while",
    "try",
    "catch",
    "return",
    "throw",
    "const",
    "var"
]);

const STDLIB_IMPORT = /onshape\/std\/(?:geometry|common)\.fs/;

type Stops = ReadonlySet<string>;

export function parse(source: string): ParsedProgram {
    return new Parser(source, scan(source)).parse();
}

function symbol(
    name: string,
    kind: SymbolKind,
    token: Token,
    readonly: boolean | null = null,
    parent: string | null = null
): SymbolInfo {
    return { name, kind, token, readonly, parent };
}

export class Parser {
    tokens: Token[];
    current = 0;
    nodes: AstNode[] = [];
    hints: SemanticHint[] = [];
    symbols = new Map<string, SymbolInfo>();
    variables = new Map<string, SymbolInfo>();
    parameters = new Map<string, SymbolInfo>();
    enums = new Set<string>();
    enumMembers = new Map<string, string[]>();
    importsStdlib = false;
    source: string;
    scanned: ScanResult;

    constructor(source: string, scanned: ScanResult) {
        this.source = source;
        this.scanned = scanned;
        this.tokens = scanned.tokens;
    }

    parse(): ParsedProgram {
        const start = this.peek();
        while (!this.isAtEnd()) {
            const before = this.current;
            this.parseTopLevel();
            if (this.current === before) {
                // A stray token such as an unmatched "}"; skip it so we can't loop forever
                this.advance();
            }
        }
        const end = this.previous() ?? start;
        return {
            source: this.source,
            start: start.offset,
            end: end.end,
            tokens: this.tokens,
            lineMap: this.scanned.lineMap,
            unterminated: this.scanned.unterminated,
            nodes: this.nodes,
            hints: this.hints,
            symbols: this.symbols,
            variables: this.variables,
            parameters: this.parameters,
            enums: this.enums,
            enumMembers: this.enumMembers,
            importsStdlib: this.importsStdlib
        };
    }

    // Top level

    parseTopLevel(): void {
        if (this.matchValue("FeatureScript")) {
            const start = this.previousRequired();
            if (this.checkKind("number")) this.advance();
            this.consumeOptional(";");
            this.addNode("VersionDirective", start, this.previousRequired());
            return;
        }

        if (this.checkValue("annotation")) {
            this.parseAnnotation();
            return;
        }

        const exported = this.matchValue("export");
        if (
            this.checkIdentifierLike() &&
            this.lookValue(1) === "::" &&
            this.lookValue(2) === "import"
        ) {
            this.parseImport(this.advance());
            return;
        }

        if (this.checkValue("import")) {
            this.parseImport();
            return;
        }

        const value = this.peek().value;
        if (value === "const") this.parseVariableDeclaration(true, true);
        else if (value === "var") this.parseVariableDeclaration(false, true);
        else if (value === "function") this.parseFunctionDeclaration();
        else if (value === "predicate") this.parsePredicateDeclaration();
        else if (value === "operator") this.parseOperatorDeclaration();
        else if (value === "enum") this.parseEnumDeclaration();
        else if (value === "type") this.parseTypeDeclaration();
        else if (exported) this.synchronizeTopLevel();
        else this.parseStatement();
    }

    parseImport(namespace: Token | null = null): void {
        const start = namespace ?? this.peek();
        if (namespace) {
            this.addHint(namespace, "namespace");
            this.addNode("NamespaceAccess", namespace, this.look(1) ?? namespace, namespace.value);
            this.consumeOptional("::");
        }
        this.consumeOptional("import");
        while (!this.isAtEnd() && !this.checkValue(";")) {
            const token = this.advance();
            if (token.kind === "string" && STDLIB_IMPORT.test(token.value)) {
                this.importsStdlib = true;
            }
        }
        this.consumeOptional(";");
        this.addNode(
            namespace ? "NamespacedImportDeclaration" : "ImportDeclaration",
            start,
            this.previousRequired(),
            namespace ? namespace.value : null
        );
    }

    parseAnnotation(): void {
        const start = this.advance();
        this.addHint(start, "decorator");
        if (this.checkValue("{")) this.parseBrace(true, "AnnotationMap");
        this.addNode("AnnotationStatement", start, this.previousRequired());
    }

    parseEnumDeclaration(): void {
        const start = this.advance();
        const name = this.consumeIdentifier();
        if (name) {
            this.declare(name, "enum");
            this.enums.add(name.value);
            this.addHint(name, "enum", "declaration");
        }
        if (this.checkValue("{")) {
            this.advance();
            while (!this.isAtEnd() && !this.checkValue("}")) {
                if (this.checkValue("annotation")) {
                    this.parseAnnotation();
                    continue;
                }
                if (this.checkIdentifierLike()) {
                    const member = this.advance();
                    const parent = name ? name.value : null;
                    if (parent) {
                        let members = this.enumMembers.get(parent);
                        if (!members) {
                            members = [];
                            this.enumMembers.set(parent, members);
                        }
                        if (!members.includes(member.value)) members.push(member.value);
                    }
                    this.declare(member, "enumMember", true, parent);
                    this.addHint(member, "enumMember", "declaration", "readonly");
                    this.addNode("EnumMember", member, member, member.value);
                    this.consumeOptional(",");
                    continue;
                }
                this.advance();
            }
            this.consumeOptional("}");
        }
        this.addNode("EnumDeclaration", start, this.previousRequired(), name ? name.value : null);
    }

    parseTypeDeclaration(): void {
        const start = this.advance();
        const name = this.consumeIdentifier();
        if (name) {
            this.declare(name, "type");
            this.addHint(name, "type", "declaration");
        }
        while (!this.isAtEnd() && !this.checkValue(";")) {
            if (this.matchValue("typecheck", "typeconvert")) {
                const target = this.consumeIdentifier();
                if (target) this.addHint(target, "predicate");
                continue;
            }
            this.parseExpressionToken();
        }
        this.consumeOptional(";");
        this.addNode("TypeDeclaration", start, this.previousRequired(), name ? name.value : null);
    }

    parseFunctionDeclaration(): void {
        const start = this.advance();
        const name = this.consumeIdentifier();
        if (name) {
            this.declare(name, "function");
            this.addHint(name, "function", "declaration");
        }
        this.parseFunctionTail();
        this.addNode(
            "FunctionDeclaration",
            start,
            this.previousRequired(),
            name ? name.value : null
        );
    }

    parsePredicateDeclaration(): void {
        const start = this.advance();
        const name = this.consumeIdentifier();
        if (name) {
            this.declare(name, "predicate");
            this.addHint(name, "predicate", "declaration");
        }
        this.parseFunctionTail();
        this.addNode(
            "PredicateDeclaration",
            start,
            this.previousRequired(),
            name ? name.value : null
        );
    }

    parseOperatorDeclaration(): void {
        const start = this.advance();
        const operator = this.advance();
        if (operator.kind !== "eof") this.addHint(operator, "function", "declaration");
        this.parseFunctionTail();
        this.addNode("OperatorDeclaration", start, this.previousRequired(), operator.value);
    }

    parseFunctionTail(): void {
        if (this.checkValue("(")) this.parseParameterList();
        if (this.matchValue("returns")) {
            // `function` is a keyword, but also a return type
            const typeToken =
                this.consumeIdentifier() ?? (this.checkValue("function") ? this.advance() : null);
            if (typeToken) this.addHint(typeToken, "type");
        }
        if (this.checkValue("precondition")) {
            const precondition = this.advance();
            if (this.checkValue("{")) this.parseBrace(false, "PreconditionBlock");
            this.addNode("PreconditionBlock", precondition, this.previousRequired());
        }
        if (this.checkValue("{")) this.parseBrace(false, "Block");
    }

    parseFunctionExpression(): void {
        const start = this.advance();
        if (this.checkIdentifierLike() && this.lookValue(1) === "(") {
            const name = this.advance();
            this.declare(name, "function");
            this.addHint(name, "function", "declaration");
        }
        this.parseFunctionTail();
        this.addNode("FunctionExpression", start, this.previousRequired());
    }

    parseVariableDeclaration(readonly: boolean, topLevel: boolean): void {
        const start = this.advance();
        const name = this.consumeIdentifier();
        let isFeature = false;
        if (name && this.checkValue("=")) {
            let index = this.current + 1;
            while (index < this.tokens.length && this.tokens[index]!.value === "(") index++;
            isFeature =
                index < this.tokens.length && this.tokens[index]!.value === "defineFeature";
        }
        if (name) {
            const kind: SymbolKind = isFeature ? "feature" : "variable";
            this.declare(name, kind, readonly);
            this.variables.set(name.value, symbol(name.value, kind, name, readonly));
            const modifiers: SemanticModifier[] = readonly
                ? ["declaration", "readonly"]
                : ["declaration"];
            this.addHint(name, isFeature ? "feature" : "variable", ...modifiers);
        }
        if (this.matchValue("=")) this.parseExpressionUntil(new Set([";"]));
        this.consumeOptional(";");
        const nodeType: NodeType = isFeature
            ? "FeatureDeclaration"
            : topLevel && readonly
              ? "TopLevelConst"
              : "Block";
        this.addNode(nodeType, start, this.previousRequired(), name ? name.value : null);
    }

    // Statements and expressions

    parseStatement(): void {
        if (this.isAtEnd()) return;
        if (this.checkValue("annotation")) {
            this.parseAnnotation();
            return;
        }
        if (this.checkValue("precondition")) {
            const start = this.advance();
            if (this.checkValue("{")) this.parseBrace(false, "PreconditionBlock");
            this.addNode("PreconditionBlock", start, this.previousRequired());
            return;
        }
        if (this.checkValue("const")) {
            this.parseVariableDeclaration(true, false);
            return;
        }
        if (this.checkValue("var")) {
            this.parseVariableDeclaration(false, false);
            return;
        }
        if (this.checkValue("{")) {
            this.parseBrace(false, "Block");
            return;
        }
        this.parseExpressionUntil(new Set([";", "}"]));
        this.consumeOptional(";");
    }

    parseExpressionUntil(stops: Stops): void {
        while (!this.isAtEnd() && !stops.has(this.peek().value)) {
            this.parseExpressionToken(stops);
        }
    }

    parseExpressionToken(stops: Stops = EXPRESSION_STOPS): void {
        const token = this.peek();
        const value = token.value;
        if (value === "function") {
            this.parseFunctionExpression();
        } else if (value === "{") {
            this.parseBrace(false);
        } else if (value === "(") {
            this.parseParen(stops);
        } else if (value === "[") {
            this.parseBracket();
        } else if (value === "?[") {
            const start = this.advance();
            this.parseExpressionUntil(new Set(["]"]));
            this.consumeOptional("]");
            this.addNode("SafeIndexAccess", start, this.previousRequired());
        } else if (value === "?[]") {
            const start = this.advance();
            this.addNode("SafeBoxAccess", start, start);
        } else if (value === "." || value === "?.") {
            const start = this.advance();
            const prop = this.consumeIdentifier();
            if (prop) {
                if (ASSIGNMENT_OPERATORS.has(this.peek().value)) {
                    this.addHint(prop, "property", "modification");
                } else {
                    this.addHint(prop, "property");
                }
            }
            this.addNode(
                start.value === "?." ? "SafeMemberAccess" : "MemberAccess",
                start,
                prop ?? start,
                prop ? prop.value : null
            );
        } else if (value === "::") {
            const start = this.advance();
            this.addNode("NamespaceAccess", start, start);
        } else if (
            value === "catch" &&
            this.lookValue(1) === "(" &&
            this.look(2) != null &&
            this.look(2)!.kind === "identifier"
        ) {
            this.advance();
            this.advance();
            this.declareParameter(this.advance());
            this.consumeOptional(")");
        } else if ((value === "var" || value === "const") && stops.has(";")) {
            // A statement following a block, e.g. after `if (...) { ... }`
            this.parseVariableDeclaration(value === "const", false);
        } else if (value === "annotation" && stops.has(";") && this.lookValue(1) === "{") {
            // An annotation following a block, e.g. a parameter's after `if (...) { ... }`
            this.parseAnnotation();
        } else if (
            (value === "var" || value === "const") &&
            this.look(1) &&
            isIdentifierToken(this.look(1))
        ) {
            // A declaration inside parentheses, e.g. `for (var i, value in values)`
            const readonly = this.advance().value === "const";
            for (;;) {
                const name = this.consumeIdentifier();
                if (name === null) break;
                this.declare(name, "variable", readonly);
                const modifiers: SemanticModifier[] = readonly
                    ? ["declaration", "readonly"]
                    : ["declaration"];
                this.addHint(name, "variable", ...modifiers);
                if (!this.matchValue(",")) break;
            }
        } else if (value === "is" || value === "as") {
            const start = this.advance();
            const typeToken = this.consumeIdentifier();
            if (typeToken) this.addHint(typeToken, "type");
            this.addNode(
                start.value === "is" ? "TypeCheck" : "TypeConversion",
                start,
                typeToken ?? start
            );
        } else if (this.checkIdentifierLike() && this.lookValue(1) === "::") {
            const namespace = this.advance();
            this.addHint(namespace, "namespace");
            this.consumeOptional("::");
            this.addNode("NamespaceAccess", namespace, this.previousRequired(), namespace.value);
        } else if (this.checkIdentifierLike() && this.lookValue(1) === "(") {
            const call = this.advance();
            this.addNode("FunctionCall", call, call, call.value);
        } else if (this.checkIdentifierLike() && this.lookValue(1) === "=>") {
            const parameter = this.advance();
            this.declareParameter(parameter);
            const arrow = this.advance();
            this.addNode("ArrowFunction", parameter, arrow);
        } else {
            this.advance();
        }
    }

    parseParen(stops: Stops): void {
        const openToken = this.advance();
        const contentStart = this.current;
        this.parseExpressionUntil(new Set([")"]));
        this.consumeOptional(")");
        const closeIndex = this.current - 1;
        if (this.checkValue("=>")) {
            for (const token of this.tokens.slice(contentStart, closeIndex)) {
                if (token.kind === "identifier") this.declareParameter(token);
            }
            const arrow = this.advance();
            this.addNode("ArrowFunction", openToken, arrow);
            this.parseExpressionUntil(stops);
        }
    }

    parseBracket(): void {
        const previous = this.previous();
        const start = this.advance();
        const access = isIdentifierToken(previous);
        if (this.checkValue("]")) {
            this.advance();
            this.addNode(access ? "BoxAccess" : "ArrayLiteral", start, this.previousRequired());
            return;
        }
        this.parseExpressionUntil(new Set(["]"]));
        this.consumeOptional("]");
        this.addNode(access ? "IndexAccess" : "ArrayLiteral", start, this.previousRequired());
    }

    parseParameterList(): void {
        this.consumeOptional("(");
        while (!this.isAtEnd() && !this.checkValue(")")) {
            if (this.checkIdentifierLike()) {
                const parameter = this.advance();
                this.declareParameter(parameter);
                if (this.matchValue("is")) {
                    const typeToken = this.consumeIdentifier();
                    if (typeToken) this.addHint(typeToken, "type");
                }
                continue;
            }
            this.advance();
        }
        this.consumeOptional(")");
    }

    parseBrace(annotationContext: boolean, forcedType: NodeType | null = null): void {
        const start = this.advance();
        const isMap =
            annotationContext ||
            forcedType === "AnnotationMap" ||
            (forcedType === null && this.looksLikeMap());
        if (isMap) {
            while (!this.isAtEnd() && !this.checkValue("}")) {
                const before = this.current;
                this.parseMapEntry(annotationContext);
                this.consumeOptional(",");
                if (this.current === before) {
                    // A stray ":" or similar; skip it so we can't loop forever
                    this.advance();
                }
            }
            this.consumeOptional("}");
            this.addNode(
                annotationContext || forcedType === "AnnotationMap"
                    ? "AnnotationMap"
                    : "MapLiteral",
                start,
                this.previousRequired()
            );
            return;
        }
        while (!this.isAtEnd() && !this.checkValue("}")) {
            const before = this.current;
            this.parseStatement();
            if (this.current === before) this.advance();
        }
        this.consumeOptional("}");
        this.addNode(forcedType ?? "Block", start, this.previousRequired());
    }

    parseMapEntry(annotationContext: boolean): void {
        const key = this.peek();
        const keyType: SemanticType = annotationContext ? "annotationKey" : "mapKey";
        if (key.kind === "string") {
            this.addHint(key, keyType);
            this.advance();
        } else if (this.checkIdentifierLike() && this.lookValue(1) === ":") {
            this.addHint(key, keyType);
            this.advance();
        } else if (key.value === "(") {
            this.parseParen(new Set([":", ",", "}"]));
        } else {
            this.parseExpressionUntil(new Set([":", ",", "}"]));
        }
        if (this.matchValue(":")) this.parseExpressionUntil(new Set([",", "}"]));
    }

    looksLikeMap(): boolean {
        let paren = 0;
        let bracket = 0;
        let brace = 0;
        const tokens = this.tokens;
        for (let index = this.current; index < tokens.length; index++) {
            const token = tokens[index]!;
            const value = token.value;
            if (token.kind === "eof") return false;
            if (value === "{") brace++;
            else if (value === "}") {
                if (brace === 0) return false;
                brace--;
            } else if (value === "(") paren++;
            else if (value === ")") paren--;
            else if (value === "[") bracket++;
            else if (value === "]") bracket--;
            else if (paren === 0 && bracket === 0 && brace === 0) {
                if (value === ":") return true;
                if (value === ";") return false;
            }
        }
        return false;
    }

    // Bookkeeping

    declare(
        token: Token,
        kind: SymbolKind,
        readonly: boolean | null = null,
        parent: string | null = null
    ): void {
        const key = parent ? `${parent}.${token.value}` : token.value;
        this.symbols.set(key, symbol(token.value, kind, token, readonly, parent));
    }

    declareParameter(token: Token): void {
        this.parameters.set(token.value, symbol(token.value, "parameter", token));
        this.addHint(token, "parameter", "declaration");
    }

    addHint(token: Token, type: SemanticType, ...modifiers: SemanticModifier[]): void {
        this.hints.push({ token, type, modifiers });
    }

    addNode(type: NodeType, start: Token, end: Token, name: string | null = null): void {
        this.nodes.push({ type, start: start.offset, end: end.end, token: start, name });
    }

    // Token helpers

    consumeIdentifier(): Token | null {
        return this.checkIdentifierLike() ? this.advance() : null;
    }

    consumeOptional(value: string): boolean {
        if (this.checkValue(value)) {
            this.advance();
            return true;
        }
        return false;
    }

    matchValue(...values: string[]): boolean {
        if (values.includes(this.peek().value)) {
            this.advance();
            return true;
        }
        return false;
    }

    synchronizeTopLevel(): void {
        while (!this.isAtEnd() && !this.checkValue(";") && !this.checkValue("}")) this.advance();
        this.consumeOptional(";");
    }

    checkValue(value: string): boolean {
        return this.peek().value === value;
    }

    checkKind(kind: TokenKind): boolean {
        return this.peek().kind === kind;
    }

    checkIdentifierLike(): boolean {
        const token = this.peek();
        return (
            token.kind === "identifier" ||
            (token.kind === "keyword" && !STRUCTURAL_KEYWORDS.has(token.value))
        );
    }

    advance(): Token {
        if (!this.isAtEnd()) this.current++;
        return this.current > 0 ? this.tokens[this.current - 1]! : this.tokens[0]!;
    }

    peek(): Token {
        return this.tokens[this.current]!;
    }

    look(distance: number): Token | null {
        const index = this.current + distance;
        return index < this.tokens.length ? this.tokens[index]! : null;
    }

    lookValue(distance: number): string | null {
        const token = this.look(distance);
        return token ? token.value : null;
    }

    previous(): Token | null {
        return this.current > 0 ? this.tokens[this.current - 1]! : null;
    }

    previousRequired(): Token {
        return this.previous() ?? this.peek();
    }

    isAtEnd(): boolean {
        return this.peek().kind === "eof";
    }
}
