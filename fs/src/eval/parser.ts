/**
 * Parses FeatureScript into the syntax tree in `ast.ts`, strictly: unlike the language server's tolerant parser, it
 * stops at the first syntax error (`ParseError`), since it's for running code which compiles in Onshape.
 */

import { ASSIGNMENT_OPERATORS, scan, type Token } from "../lsp/scanner.ts";
import { pyStrRepr } from "../util/py-number.ts";
import * as ast from "./ast.ts";

export class ParseError extends Error {
    override name = "ParseError";
}

/**
 * Binary operators by precedence, loosest first (the ternary, unary operators, `^`, and postfix ones are handled
 * separately).
 */
export const BINARY_LEVELS: readonly (readonly string[])[] = [
    ["??"],
    ["||"],
    ["&&"],
    ["==", "!="],
    ["<", ">", "<=", ">="],
    ["~"],
    ["+", "-"],
    ["*", "/", "%"]
];
const LOGICAL = new Set(["&&", "||", "??"]);

export function parse(source: string, path = "<source>"): ast.Program {
    return new Parser(source, path).program();
}

export function parseExpression(source: string, path = "<expression>"): ast.Expression {
    const parser = new Parser(source, path);
    const expression = parser.expression();
    parser.expectKind("eof");
    return expression;
}

const ESCAPES: Record<string, string> = {
    n: "\n",
    t: "\t",
    r: "\r",
    "\\": "\\",
    '"': '"',
    "'": "'",
    "0": "\0",
    b: "\b",
    f: "\f"
};

function unquote(token: string): string {
    const body = token.slice(1, -1);
    if (!body.includes("\\")) return body;
    let out = "";
    let i = 0;
    while (i < body.length) {
        const char = body[i]!;
        if (char === "\\" && i + 1 < body.length) {
            const following = body[i + 1]!;
            if (following === "u" && i + 5 < body.length) {
                out += String.fromCodePoint(parseInt(body.slice(i + 2, i + 6), 16));
                i += 6;
                continue;
            }
            out += ESCAPES[following] ?? following;
            i += 2;
            continue;
        }
        out += char;
        i += 1;
    }
    return out;
}

export class Parser {
    tokens: Token[];
    index = 0;

    constructor(
        source: string,
        public path: string
    ) {
        const scanned = scan(source);
        for (const [start, , kind] of scanned.unterminated) {
            const [line] = scanned.lineMap.position(start);
            throw new ParseError(`${path}:${line + 1}: unterminated ${kind}`);
        }
        this.tokens = scanned.tokens;
    }

    // Tokens

    get token(): Token {
        return this.tokens[this.index]!;
    }

    peek(distance = 1): Token {
        return this.tokens[Math.min(this.index + distance, this.tokens.length - 1)]!;
    }

    advance(): Token {
        const token = this.tokens[this.index]!;
        if (token.kind !== "eof") this.index += 1;
        return token;
    }

    check(value: string): boolean {
        const token = this.token;
        return token.value === value && token.kind !== "string" && token.kind !== "eof";
    }

    accept(value: string): boolean {
        if (this.check(value)) {
            this.index += 1;
            return true;
        }
        return false;
    }

    expect(value: string): Token {
        if (!this.check(value)) this.fail(`expected ${pyStrRepr(value)}`);
        return this.advance();
    }

    expectKind(kind: string): Token {
        if (this.token.kind !== kind) this.fail(`expected ${kind}`);
        return this.advance();
    }

    identifier(): string {
        const token = this.token;
        // Keywords like `type` and `default` are fine as names of fields and parameters
        if (token.kind !== "identifier" && token.kind !== "keyword") this.fail("expected a name");
        this.index += 1;
        return token.value;
    }

    fail(message: string): never {
        const token = this.token;
        const found = token.value || "the end";
        throw new ParseError(`${this.path}:${token.line + 1}:${token.character + 1}: ${message}, found ${pyStrRepr(found)}`);
    }

    node<T extends ast.Node>(node: T, token: Token): T {
        node.at = [this.path, token.line + 1];
        return node;
    }

    // Top level

    program(): ast.Program {
        const start = this.token;
        const declarations: ast.Declaration[] = [];
        if (this.accept("FeatureScript")) {
            this.expectKind("number");
            this.expect(";");
        }
        while (this.token.kind !== "eof") {
            const declaration = this.topLevel();
            if (declaration !== undefined) declarations.push(declaration);
        }
        return this.node(new ast.Program(this.path, declarations), start);
    }

    topLevel(): ast.Declaration | undefined {
        const start = this.token;
        if (this.accept(";")) return undefined;
        if (this.check("annotation")) {
            this.annotation();
            return undefined;
        }
        const exported = this.accept("export");
        if (this.check("import")) return this.node(this.importDecl(exported, undefined), start);
        if (this.token.kind === "identifier" && this.peek().value === "::" && this.peek(2).value === "import") {
            const namespace = this.advance().value;
            this.advance();
            return this.node(this.importDecl(exported, namespace), start);
        }
        if (this.accept("const")) {
            const name = this.identifier();
            const type = this.accept("is") ? this.typeRef() : undefined;
            this.expect("=");
            const value = this.expression();
            this.expect(";");
            return this.node(new ast.ConstDecl(name, type, value, exported), start);
        }
        if (this.check("function") || this.check("predicate")) {
            const kind = this.advance().value;
            const name = this.identifier();
            return this.node(this.functionRest(kind, name, exported), start);
        }
        if (this.accept("operator")) {
            const operator = this.advance().value;
            // `operator[]`-style operators span tokens; FeatureScript only overloads single-token ones
            return this.node(this.functionRest("operator", operator, exported), start);
        }
        if (this.accept("enum")) return this.node(this.enumDecl(exported), start);
        if (this.accept("type")) {
            const name = this.identifier();
            this.expect("typecheck");
            const typecheck = this.postfix();
            this.expect(";");
            return this.node(new ast.TypeDecl(name, typecheck, exported), start);
        }
        this.fail("expected a declaration");
    }

    importDecl(exported: boolean, namespace: string | undefined): ast.Import {
        this.expect("import");
        this.expect("(");
        const fields = new Map<string, string>();
        while (!this.check(")")) {
            const key = this.identifier();
            this.expect(":");
            fields.set(key, unquote(this.expectKind("string").value));
            if (!this.accept(",")) break;
        }
        this.expect(")");
        this.expect(";");
        return new ast.Import(fields.get("path") ?? "", exported, namespace);
    }

    annotation(): void {
        this.expect("annotation");
        this.mapLiteral(this.token);
    }

    enumDecl(exported: boolean): ast.EnumDecl {
        const name = this.identifier();
        this.expect("{");
        const members: string[] = [];
        while (!this.check("}")) {
            if (this.check("annotation")) {
                this.annotation();
                continue;
            }
            members.push(this.identifier());
            if (!this.accept(",")) break;
        }
        this.expect("}");
        return new ast.EnumDecl(name, members, exported);
    }

    functionRest(kind: string, name: string, exported: boolean): ast.FunctionDecl {
        const params = this.params();
        const returns = this.accept("returns") ? this.typeRef() : undefined;
        const precondition = this.precondition();
        const body = this.block();
        return new ast.FunctionDecl(kind, name, params, returns, precondition, body, exported);
    }

    params(): ast.Param[] {
        this.expect("(");
        const params: ast.Param[] = [];
        while (!this.check(")")) {
            const name = this.identifier();
            const type = this.accept("is") ? this.typeRef() : undefined;
            params.push(new ast.Param(name, type));
            if (!this.accept(",")) break;
        }
        this.expect(")");
        return params;
    }

    precondition(): ast.Statement | undefined {
        if (!this.accept("precondition")) return undefined;
        if (this.check("{")) return this.block();
        return this.statement();
    }

    typeRef(): ast.TypeRef {
        const start = this.token;
        const name = this.identifier();
        if (this.accept("::")) return this.node(new ast.TypeRef(name, this.identifier()), start);
        return this.node(new ast.TypeRef(undefined, name), start);
    }

    // Statements

    block(): ast.Block {
        const start = this.expect("{");
        const statements: ast.Statement[] = [];
        while (!this.check("}")) {
            if (this.token.kind === "eof") this.fail("expected '}'");
            const statement = this.statement();
            if (statement !== undefined) statements.push(statement);
        }
        this.expect("}");
        return this.node(new ast.Block(statements), start);
    }

    statement(): ast.Statement | undefined {
        const start = this.token;
        const value = start.kind !== "string" && start.kind !== "eof" ? start.value : undefined;
        if (value === ";") {
            this.advance();
            return undefined;
        }
        if (value === "{") return this.block();
        if (value === "annotation" && this.peek().value === "{") {
            this.annotation();
            return undefined;
        }
        if (value === "var" || value === "const") {
            const declaration = this.varDecl();
            this.expect(";");
            return declaration;
        }
        if (value === "if") {
            this.advance();
            this.expect("(");
            const condition = this.expression();
            this.expect(")");
            const then = this.statementOrEmpty();
            const otherwise = this.accept("else") ? this.statementOrEmpty() : undefined;
            return this.node(new ast.If(condition, then, otherwise), start);
        }
        if (value === "for") return this.forStatement();
        if (value === "while") {
            this.advance();
            this.expect("(");
            const condition = this.expression();
            this.expect(")");
            return this.node(new ast.While(condition, this.statementOrEmpty(), false), start);
        }
        if (value === "do") {
            this.advance();
            const body = this.statementOrEmpty();
            this.expect("while");
            this.expect("(");
            const condition = this.expression();
            this.expect(")");
            this.accept(";");
            return this.node(new ast.While(condition, body, true), start);
        }
        if (value === "return") {
            this.advance();
            const result = this.check(";") ? undefined : this.expression();
            this.expect(";");
            return this.node(new ast.Return(result), start);
        }
        if (value === "break") {
            this.advance();
            this.expect(";");
            return this.node(new ast.Break(), start);
        }
        if (value === "continue") {
            this.advance();
            this.expect(";");
            return this.node(new ast.Continue(), start);
        }
        if (value === "throw") {
            this.advance();
            const thrown = this.expression();
            this.expect(";");
            return this.node(new ast.Throw(thrown), start);
        }
        if (
            value === "try" &&
            this.peek().value !== "(" &&
            !(this.peek().value === "silent" && this.peek(2).value === "(")
        ) {
            return this.tryStatement();
        }
        const statement = this.simpleStatement();
        this.expect(";");
        return statement;
    }

    statementOrEmpty(): ast.Statement {
        const start = this.token;
        const statement = this.statement();
        return statement !== undefined ? statement : this.node(new ast.Block([]), start);
    }

    varDecl(): ast.VarDecl {
        const start = this.advance();
        const isConst = start.value === "const";
        const name = this.identifier();
        const type = this.accept("is") ? this.typeRef() : undefined;
        const value = this.accept("=") ? this.expression() : undefined;
        return this.node(new ast.VarDecl(isConst, name, type, value), start);
    }

    /** An expression, or an assignment (which isn't an expression). */
    simpleStatement(): ast.Assign | ast.ExpressionStatement {
        const start = this.token;
        const target = this.expression();
        if (this.token.kind === "operator" && ASSIGNMENT_OPERATORS.has(this.token.value)) {
            const op = this.advance().value;
            return this.node(new ast.Assign(target, op, this.expression()), start);
        }
        return this.node(new ast.ExpressionStatement(target), start);
    }

    forStatement(): ast.Statement {
        const start = this.expect("for");
        this.expect("(");
        // for (var key, value in iterable), or for (var value in iterable)
        const mark = this.index;
        const declared = this.accept("var") || this.accept("const");
        if (this.token.kind === "identifier" || this.token.kind === "keyword") {
            const first = this.identifier();
            let second: string | undefined;
            if (this.accept(",")) second = this.identifier();
            if (this.accept("in")) {
                const iterable = this.expression();
                this.expect(")");
                const body = this.statementOrEmpty();
                if (second === undefined) return this.node(new ast.ForIn(undefined, first, iterable, body, declared), start);
                return this.node(new ast.ForIn(first, second, iterable, body, declared), start);
            }
        }
        this.index = mark;
        let init: ast.Statement | undefined;
        if (!this.check(";")) init = this.check("var") || this.check("const") ? this.varDecl() : this.simpleStatement();
        this.expect(";");
        const condition = this.check(";") ? undefined : this.expression();
        this.expect(";");
        const update = this.check(")") ? undefined : this.simpleStatement();
        this.expect(")");
        return this.node(new ast.For(init, condition, update, this.statementOrEmpty()), start);
    }

    tryStatement(): ast.Try {
        const start = this.expect("try");
        const silent = this.accept("silent");
        const body = this.statementOrEmpty();
        let catchName: string | undefined;
        let catchBody: ast.Statement | undefined;
        if (this.accept("catch")) {
            if (this.accept("(")) {
                catchName = this.identifier();
                this.expect(")");
            }
            catchBody = this.statementOrEmpty();
        }
        return this.node(new ast.Try(body, silent, catchName, catchBody), start);
    }

    // Expressions

    // The ternary is left-associative, as in Onshape: `a ? b : c ? d : e` is `(a ? b : c) ? d : e`
    expression(): ast.Expression {
        const start = this.token;
        let expression = this.binary(0);
        while (this.accept("?")) {
            const then = this.expression();
            this.expect(":");
            const otherwise = this.binary(0);
            expression = this.node(new ast.Ternary(expression, then, otherwise), start);
        }
        return expression;
    }

    binary(level: number): ast.Expression {
        if (level === BINARY_LEVELS.length) return this.unary();
        const start = this.token;
        let left = this.binary(level + 1);
        const operators = BINARY_LEVELS[level]!;
        while (this.token.kind === "operator" && operators.includes(this.token.value)) {
            const op = this.advance().value;
            const right = this.binary(level + 1);
            const node = LOGICAL.has(op) ? new ast.Logical(op, left, right) : new ast.Binary(op, left, right);
            left = this.node(node, start);
        }
        return left;
    }

    unary(): ast.Expression {
        const start = this.token;
        if (start.kind === "operator" && (start.value === "-" || start.value === "!" || start.value === "+")) {
            this.advance();
            const operand = this.unary();
            if (start.value === "+") return operand;
            return this.node(new ast.Unary(start.value, operand), start);
        }
        return this.power();
    }

    power(): ast.Expression {
        const start = this.token;
        const base = this.postfix();
        if (this.check("^")) {
            this.advance();
            // Right associative, and binds its exponent's unary minus: 2^-1
            return this.node(new ast.Binary("^", base, this.unary()), start);
        }
        return base;
    }

    postfix(): ast.Expression {
        const start = this.token;
        let node = this.primary();
        for (;;) {
            const token = this.token;
            const value = token.kind !== "string" && token.kind !== "eof" ? token.value : undefined;
            if (value === ".") {
                this.advance();
                node = this.node(new ast.Member(node, this.identifier(), false), start);
            } else if (value === "?.") {
                this.advance();
                node = this.node(new ast.Member(node, this.identifier(), true), start);
            } else if (value === "[" || value === "?[") {
                this.advance();
                const safe = value === "?[";
                if (this.accept("]")) {
                    node = this.node(new ast.BoxGet(node, safe), start);
                } else {
                    const index = this.expression();
                    this.expect("]");
                    node = this.node(new ast.Index(node, index, safe), start);
                }
            } else if (value === "?[]") {
                this.advance();
                node = this.node(new ast.BoxGet(node, true), start);
            } else if (value === "(") {
                node = this.node(new ast.Call(node, this.args()), start);
            } else if (value === "->") {
                this.advance();
                const func = this.primaryName();
                const args = this.args();
                node = this.node(new ast.Call(func, [node, ...args]), start);
            } else if (value === "is") {
                this.advance();
                node = this.node(new ast.Is(node, this.typeRef()), start);
            } else if (value === "as") {
                this.advance();
                node = this.node(new ast.As(node, this.typeRef()), start);
            } else {
                return node;
            }
        }
    }

    args(): ast.Expression[] {
        this.expect("(");
        const args: ast.Expression[] = [];
        while (!this.check(")")) {
            args.push(this.expression());
            if (!this.accept(",")) break;
        }
        this.expect(")");
        return args;
    }

    primaryName(): ast.Name | ast.NamespaceName {
        const start = this.token;
        const name = this.identifier();
        if (this.accept("::")) return this.node(new ast.NamespaceName(name, this.identifier()), start);
        return this.node(new ast.Name(name), start);
    }

    primary(): ast.Expression {
        const start = this.token;
        const kind = start.kind;
        const value = start.value;
        if (kind === "number") {
            this.advance();
            return this.node(new ast.Literal(Number(value)), start);
        }
        if (kind === "string") {
            this.advance();
            return this.node(new ast.Literal(unquote(value)), start);
        }
        if (kind === "atIdentifier") {
            this.advance();
            return this.node(new ast.BuiltinCall(value.slice(1), this.args()), start);
        }
        if (kind === "keyword") {
            if (value === "true" || value === "false") {
                this.advance();
                return this.node(new ast.Literal(value === "true"), start);
            }
            if (value === "undefined") {
                this.advance();
                return this.node(new ast.Literal(undefined), start);
            }
            if (value === "inf") {
                this.advance();
                return this.node(new ast.Literal(Infinity), start);
            }
            if (value === "function") {
                this.advance();
                const params = this.params();
                const returns = this.accept("returns") ? this.typeRef() : undefined;
                const precondition = this.precondition();
                const body = this.block();
                return this.node(new ast.Lambda(params, returns, precondition, body, false), start);
            }
            if (value === "new") {
                this.advance();
                if (this.identifier() !== "box") this.fail("expected box");
                this.expect("(");
                const boxed = this.expression();
                this.expect(")");
                return this.node(new ast.NewBox(boxed), start);
            }
            if (value === "switch") {
                this.advance();
                this.expect("(");
                const subject = this.expression();
                this.expect(")");
                this.expect("{");
                const entries: [ast.Expression, ast.Expression][] = [];
                while (!this.check("}")) {
                    const key = this.expression();
                    this.expect(":");
                    entries.push([key, this.expression()]);
                    if (!this.accept(",")) break;
                }
                this.expect("}");
                return this.node(new ast.Switch(subject, entries), start);
            }
            if (value === "try") {
                this.advance();
                const silent = this.accept("silent");
                this.expect("(");
                const tried = this.expression();
                this.expect(")");
                return this.node(new ast.TryExpression(tried, silent), start);
            }
        }
        if (kind === "identifier" || kind === "keyword") {
            // A one-parameter arrow function: x => expression
            if (this.peek().value === "=>") {
                const name = this.identifier();
                this.advance();
                return this.arrowBody([new ast.Param(name, undefined)], undefined, start);
            }
            return this.primaryName();
        }
        if (value === "(") {
            if (this.isArrowParams()) {
                const params = this.params();
                const returns = this.accept("returns") ? this.typeRef() : undefined;
                this.expect("=>");
                return this.arrowBody(params, returns, start);
            }
            this.advance();
            const inner = this.expression();
            this.expect(")");
            return inner;
        }
        if (value === "[") {
            this.advance();
            const items: ast.Expression[] = [];
            while (!this.check("]")) {
                items.push(this.expression());
                if (!this.accept(",")) break;
            }
            this.expect("]");
            return this.node(new ast.ArrayLiteral(items), start);
        }
        if (value === "{") return this.mapLiteral(start);
        this.fail("expected an expression");
    }

    /** Whether the `(` here starts an arrow function's parameters: `(a, b) => ...`. */
    isArrowParams(): boolean {
        let depth = 0;
        for (let i = this.index; i < this.tokens.length; i++) {
            const token = this.tokens[i]!;
            if (token.kind === "eof") return false;
            if (token.value === "(" && token.kind === "punctuation") depth += 1;
            else if (token.value === ")" && token.kind === "punctuation") {
                depth -= 1;
                if (depth === 0) {
                    const next = this.tokens[i + 1]!.value;
                    return next === "=>" || next === "returns";
                }
            }
        }
        return false;
    }

    /** An arrow function's body: a block, or an expression (which may be a map). */
    arrowBody(params: ast.Param[], returns: ast.TypeRef | undefined, start: Token): ast.Lambda {
        if (this.check("{") && !this.looksLikeMap()) {
            return this.node(new ast.Lambda(params, returns, undefined, this.block(), false), start);
        }
        return this.node(new ast.Lambda(params, returns, undefined, this.expression(), true), start);
    }

    /** Whether the `{` here starts a map literal (`{}`, or a first key and a colon) rather than a block. */
    looksLikeMap(): boolean {
        const following = this.peek();
        if (following.value === "}" && following.kind === "punctuation") return true;
        if (
            (following.kind === "string" ||
                following.kind === "number" ||
                following.kind === "identifier" ||
                following.kind === "keyword") &&
            this.peek(2).value === ":"
        ) {
            return true;
        }
        return following.value === "(" && following.kind === "punctuation" && this.closingThenColon(this.index + 1);
    }

    private closingThenColon(openIndex: number): boolean {
        let depth = 0;
        for (let i = openIndex; i < this.tokens.length; i++) {
            const token = this.tokens[i]!;
            if (token.kind === "punctuation" && "([{".includes(token.value)) depth += 1;
            else if (token.kind === "punctuation" && ")]}".includes(token.value)) {
                depth -= 1;
                if (depth === 0) return this.tokens[i + 1]!.value === ":";
            }
        }
        return false;
    }

    mapLiteral(start: Token): ast.MapLiteral {
        this.expect("{");
        const entries: [ast.Expression, ast.Expression][] = [];
        while (!this.check("}")) {
            const keyToken = this.token;
            let key: ast.Expression;
            if ((keyToken.kind === "identifier" || keyToken.kind === "keyword") && this.peek().value === ":") {
                // A bare name is a string key
                this.advance();
                key = this.node(new ast.Literal(keyToken.value), keyToken);
            } else if ((keyToken.kind === "string" || keyToken.kind === "number") && this.peek().value === ":") {
                this.advance();
                const literal = keyToken.kind === "string" ? unquote(keyToken.value) : Number(keyToken.value);
                key = this.node(new ast.Literal(literal), keyToken);
            } else {
                key = this.expression();
            }
            this.expect(":");
            entries.push([key, this.expression()]);
            if (!this.accept(",")) break;
        }
        this.expect("}");
        return this.node(new ast.MapLiteral(entries), start);
    }
}
