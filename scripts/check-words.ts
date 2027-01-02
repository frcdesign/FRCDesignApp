/**
 * Lists what every check says, and the limits it goes by, for the page where admins review them. Read out of the checks'
 * own source, so that none has to say it twice. What a check only knows once it has looked is in brackets.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";
import type {
    CheckLimit,
    CheckWords,
    SaidFinding
} from "../src/backend/features/aster/checks-contract.ts";

const CHECKS = new URL("../skill/src/assembly/", import.meta.url);
const SCRIPTS = new URL("../skill/checks/ours/", import.meta.url);
const OUT = new URL(
    "../src/backend/features/aster/check-words.gen.ts",
    import.meta.url
);

/** What a finding is worded by is passed on to whatever adds it under these names. */
const PASSED_ON = ["check", "severity", "message", "fix"];
/** More ways to say one thing than this only repeat themselves. */
const MOST_VARIANTS = 8;

/** One way a text can come out, and what has to hold for it to. */
interface Variant {
    /** Undefined where nothing is said. */
    text: string | undefined;
    when: Map<string, string>;
}

/** What a function was called with, by its parameters' names. */
type Given = Map<string, { node: ts.Expression; given: Given }>;

const NOTHING: Given = new Map();

const says = (text: string | undefined): Variant[] => [
    { text, when: new Map() }
];

function unwrapped(node: ts.Expression): ts.Expression {
    return ts.isParenthesizedExpression(node) ||
        ts.isNonNullExpression(node) ||
        ts.isAsExpression(node) ||
        ts.isSatisfiesExpression(node)
        ? unwrapped(node.expression)
        : node;
}

/** Both, where they can hold at once. */
function joined(one: Variant, other: Variant): Variant | undefined {
    for (const [key, value] of other.when) {
        if ((one.when.get(key) ?? value) !== value) return undefined;
    }
    return {
        text: (one.text ?? "") + (other.text ?? ""),
        when: new Map([...one.when, ...other.when])
    };
}

function product(all: Variant[][]): Variant[] {
    return all.reduce(
        (sofar, next) =>
            sofar.flatMap((one) =>
                next.flatMap((other) => joined(one, other) ?? [])
            ),
        says("")
    );
}

/** Longer than this, two branches differ in more than a word's form. */
const LONGEST_FORM = 15;

/** Which branch to read where the two only differ in number, units or naming the pose: many, inches, and no pose. */
function plainBranch(node: ts.ConditionalExpression): boolean | undefined {
    const condition = node.condition.getText();
    if (/=== "start"$|[iI]sInch|=== "in"$/.test(condition)) return true;
    if (/=== "mm"$|[iI]sMetric$/.test(condition)) return false;
    const isForm = [node.whenTrue, node.whenFalse].every((each) => {
        const branch = unwrapped(each);
        return (
            ts.isStringLiteralLike(branch) && branch.text.length <= LONGEST_FORM
        );
    });
    if (!isForm) return undefined;
    if (/(length|size) > 1$|^isMany$/.test(condition)) return true;
    return condition.endsWith("=== 1") ? false : undefined;
}

/** The value of a name, as the source around it gives it. */
type Found =
    | { kind: "value"; node: ts.Expression }
    | { kind: "table"; node: ts.ElementAccessExpression; property: string }
    | { kind: "function"; node: ts.FunctionLikeDeclaration }
    | { kind: "parameter" }
    | undefined;

function find(name: string, from: ts.Node): Found {
    for (let scope = from.parent; scope; scope = scope.parent) {
        if (ts.isFunctionLike(scope)) {
            const isParameter = scope.parameters.some((each) =>
                namesIn(each.name).includes(name)
            );
            if (isParameter) return { kind: "parameter" };
        }
        if (!ts.isBlock(scope) && !ts.isSourceFile(scope)) continue;
        for (const statement of scope.statements) {
            if (
                ts.isFunctionDeclaration(statement) &&
                statement.name?.text === name
            ) {
                return { kind: "function", node: statement };
            }
            if (!ts.isVariableStatement(statement)) continue;
            for (const each of statement.declarationList.declarations) {
                if (!each.initializer) continue;
                const value = unwrapped(each.initializer);
                if (ts.isIdentifier(each.name)) {
                    if (each.name.text !== name) continue;
                    return ts.isArrowFunction(value)
                        ? { kind: "function", node: value }
                        : { kind: "value", node: value };
                }
                if (
                    namesIn(each.name).includes(name) &&
                    ts.isElementAccessExpression(value)
                ) {
                    return { kind: "table", node: value, property: name };
                }
            }
        }
    }
    return undefined;
}

function namesIn(name: ts.BindingName): string[] {
    if (ts.isIdentifier(name)) return [name.text];
    return name.elements.flatMap((each) =>
        ts.isBindingElement(each) ? namesIn(each.name) : []
    );
}

function propertyOf(
    node: ts.ObjectLiteralExpression,
    name: string
): ts.Expression | undefined {
    for (const each of node.properties) {
        if (!each.name || each.name.getText() !== name) continue;
        if (ts.isPropertyAssignment(each)) return each.initializer;
        if (ts.isShorthandPropertyAssignment(each)) return each.name;
    }
    return undefined;
}

function returnedBy(node: ts.FunctionLikeDeclaration) {
    const body = node.body;
    if (!body) return undefined;
    if (!ts.isBlock(body)) return body;
    const [only, ...others] = body.statements;
    return only && !others.length && ts.isReturnStatement(only)
        ? only.expression
        : undefined;
}

/** Every way a text can come out. */
function read(node: ts.Expression | undefined, given: Given): Variant[] {
    if (!node) return says(undefined);
    node = unwrapped(node);
    if (ts.isStringLiteralLike(node)) return says(node.text);
    if (ts.isNumericLiteral(node)) return says(node.text);
    if (ts.isTemplateExpression(node)) {
        return product([
            says(node.head.text),
            ...node.templateSpans.flatMap(({ expression, literal }) => [
                read(expression, given),
                says(literal.text)
            ])
        ]);
    }
    if (ts.isConditionalExpression(node)) {
        const condition = node.condition.getText();
        const plain = plainBranch(node);
        if (plain !== undefined) {
            return read(plain ? node.whenTrue : node.whenFalse, given);
        }
        const { whenTrue, whenFalse } = node;
        const asked = unwrapped(node.condition);
        if (ts.isIdentifier(asked)) {
            // Where it's known to be nothing, only the other branch is
            const values = readName(asked, given);
            const isNothing = ({ text }: Variant) => !text || text === "0";
            if (values.some(isNothing)) {
                return values.flatMap((value) =>
                    product([
                        [{ ...value, text: "" }],
                        read(isNothing(value) ? whenFalse : whenTrue, given)
                    ])
                );
            }
        }
        const isNot = condition.startsWith("!");
        const key = isNot ? condition.slice(1) : condition;
        return [
            ...product([
                [{ text: "", when: new Map([[key, `${!isNot}`]]) }],
                read(whenTrue, given)
            ]),
            ...product([
                [{ text: "", when: new Map([[key, `${isNot}`]]) }],
                read(whenFalse, given)
            ])
        ];
    }
    if (ts.isIdentifier(node)) return readName(node, given);
    if (
        ts.isElementAccessExpression(node) &&
        ts.isIdentifier(node.expression)
    ) {
        const table = find(node.expression.text, node);
        if (
            table?.kind === "value" &&
            ts.isObjectLiteralExpression(table.node)
        ) {
            const key = node.argumentExpression.getText();
            return table.node.properties.flatMap((each) =>
                ts.isPropertyAssignment(each)
                    ? read(each.initializer, given).map(({ text, when }) => ({
                          text,
                          when: new Map([...when, [key, each.name.getText()]])
                      }))
                    : []
            );
        }
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const called = find(node.expression.text, node);
        const answer =
            called?.kind === "function" ? returnedBy(called.node) : undefined;
        if (answer && called?.kind === "function" && isText(answer)) {
            const own: Given = new Map();
            called.node.parameters.forEach(({ name }, i) => {
                const argument = node.arguments[i];
                if (argument && ts.isIdentifier(name)) {
                    own.set(name.text, { node: argument, given });
                }
            });
            return read(answer, own);
        }
    }
    return says(`[${nameFor(node, given)}]`);
}

function readName(node: ts.Identifier, given: Given): Variant[] {
    const name = node.text;
    if (name === "undefined") return says(undefined);
    const passed = given.get(name);
    if (passed) return read(passed.node, passed.given);
    const found = find(name, node);
    if (found?.kind === "value" && isText(found.node)) {
        return read(found.node, given);
    }
    if (found?.kind === "table") {
        const table = unwrapped(found.node.expression);
        if (ts.isObjectLiteralExpression(table)) {
            const key = found.node.argumentExpression.getText();
            return table.properties.flatMap((each) => {
                if (!ts.isPropertyAssignment(each)) return [];
                const row = unwrapped(each.initializer);
                if (!ts.isObjectLiteralExpression(row)) return [];
                return read(propertyOf(row, found.property), given).map(
                    ({ text, when }) => ({
                        text,
                        when: new Map([...when, [key, each.name.getText()]])
                    })
                );
            });
        }
    }
    return says(`[${nameFor(node, given)}]`);
}

function isText(node: ts.Expression): boolean {
    node = unwrapped(node);
    if (ts.isConditionalExpression(node)) {
        return isText(node.whenTrue) || isText(node.whenFalse);
    }
    return (
        ts.isStringLiteralLike(node) ||
        ts.isTemplateExpression(node) ||
        ts.isNumericLiteral(node)
    );
}

/** What to call what a source has only a short name for. */
const PLAIN_NAMES = new Map(
    Object.entries({
        part: "a b entry first id inline nearest on only own tallest what",
        parts: "against dark hanging ids loads low names unsaid",
        robot: "file",
        length: "apart by depth depthOfTip end engaged furthest major offset",
        diameter: "across widest",
        limit: "highest most perimeter",
        number: "added amps links more saved share teeth turned turns USUAL_AMPS",
        angle: "open tilt woundBy wrap",
        torque: "bend driven twist",
        devices: "missing needed"
    }).flatMap(([plain, names]) =>
        names.split(" ").map((name): [string, string] => [name, plain])
    )
);

/** What fills a gap, in the words its source has for it. */
function nameFor(node: ts.Expression, given: Given): string {
    node = unwrapped(node);
    if (ts.isIdentifier(node)) {
        const passed = given.get(node.text);
        if (passed) return nameFor(passed.node, passed.given);
        const plain = PLAIN_NAMES.get(node.text);
        if (plain) return plain;
        return node.text
            .replace(/_/g, " ")
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .toLowerCase();
    }
    if (ts.isPropertyAccessExpression(node)) {
        if (["length", "size"].includes(node.name.text)) return "number";
        return ["id", "name", "part", "entry"].includes(node.name.text)
            ? nameFor(node.expression, given)
            : nameFor(node.name, NOTHING);
    }
    if (ts.isElementAccessExpression(node)) {
        // One of what something goes around
        return node.expression.getText() === "around"
            ? "part"
            : nameFor(node.expression, given);
    }
    if (ts.isCallExpression(node)) {
        const called = node.expression.getText();
        if (called === "length") return "length";
        const [first] = node.arguments;
        if (ts.isPropertyAccessExpression(node.expression)) {
            return called.startsWith("Math.") && first
                ? nameFor(first, given)
                : nameFor(node.expression.expression, given);
        }
        return first ? nameFor(first, given) : called;
    }
    if (ts.isBinaryExpression(node)) return nameFor(node.left, given);
    return "…";
}

/** Where it's only known later, what it's set to then. */
function messageOf(
    node: ts.ObjectLiteralExpression
): ts.Expression | undefined {
    const message = propertyOf(node, "message");
    if (!message || !ts.isStringLiteral(message) || message.text) {
        return message;
    }
    let later: ts.Expression | undefined;
    const look = (each: ts.Node) => {
        if (
            ts.isBinaryExpression(each) &&
            ts.isPropertyAccessExpression(each.left) &&
            each.left.name.text === "message"
        ) {
            later = each.right;
        }
        ts.forEachChild(each, look);
    };
    look(topOf(node));
    return later;
}

/** What a file holds it in. */
function topOf(node: ts.Node): ts.Node {
    let top = node;
    while (!ts.isSourceFile(top.parent)) top = top.parent;
    return top;
}

interface Said extends SaidFinding {
    check: string;
    guide?: string;
    limits: CheckLimit[];
}

/** What a finding says, once for each way it can come out. */
function findingsOf(
    node: ts.ObjectLiteralExpression,
    given: Given,
    checkOf: (node: ts.ObjectLiteralExpression) => ts.Expression | undefined,
    script?: string
): Omit<Said, "limits">[] {
    const checks = script ? says(script) : read(checkOf(node), given);
    const severity = propertyOf(node, "severity");
    const severities = severity ? read(severity, given) : says("consideration");
    const variants = product([
        checks,
        says("\n"),
        severities,
        says("\n"),
        read(messageOf(node), given),
        says("\n"),
        read(propertyOf(node, "fix"), given)
    ]);
    const guide = propertyOf(node, "guide");
    return variants.slice(0, MOST_VARIANTS).flatMap(({ text, when }) => {
        const [check, severity, message, fix] = text!.split("\n");
        if (!message) return [];
        return [
            {
                check,
                // Where the code works it out, what it's filled from says
                severity: (severity === "[severity]"
                    ? when.get("severity")
                    : severity) as SaidFinding["severity"],
                message,
                ...(fix && { fix }),
                ...(guide && { guide: read(guide, given)[0].text })
            }
        ];
    });
}

/** Each way the function around a finding is called, where that's what words it. */
function callsAround(
    node: ts.ObjectLiteralExpression,
    source: ts.SourceFile
): Given[] {
    const passed = PASSED_ON.filter((property) => {
        const value = propertyOf(node, property);
        if (!value) return false;
        let isPassed = false;
        const look = (each: ts.Node) => {
            if (
                ts.isIdentifier(each) &&
                PASSED_ON.includes(each.text) &&
                find(each.text, each)?.kind === "parameter"
            ) {
                isPassed = true;
            }
            ts.forEachChild(each, look);
        };
        look(value);
        return isPassed;
    });
    if (!passed.length) return [NOTHING];
    let around: ts.Node = node;
    while (!ts.isFunctionLike(around)) around = around.parent;
    const name = ts.isFunctionDeclaration(around)
        ? around.name?.text
        : ts.isVariableDeclaration(around.parent)
          ? around.parent.name.getText()
          : undefined;
    const { parameters } = around;
    const calls: Given[] = [];
    const look = (each: ts.Node) => {
        if (
            ts.isCallExpression(each) &&
            ts.isIdentifier(each.expression) &&
            each.expression.text === name &&
            isSame(find(name, each), around)
        ) {
            calls.push(
                new Map(
                    parameters.flatMap((parameter, i) =>
                        ts.isIdentifier(parameter.name)
                            ? [
                                  [
                                      parameter.name.text,
                                      {
                                          node:
                                              each.arguments[i] ??
                                              ts.factory.createIdentifier(
                                                  "undefined"
                                              ),
                                          given: NOTHING
                                      }
                                  ]
                              ]
                            : []
                    )
                )
            );
        }
        ts.forEachChild(each, look);
    };
    look(source);
    return calls;
}

function isSame(found: Found, node: ts.Node): boolean {
    return found?.kind === "function" && found.node === node;
}

/** The numbers a file names and explains, by name. */
function limitsIn(source: ts.SourceFile): Map<string, CheckLimit> {
    const limits = new Map<string, CheckLimit>();
    let last: { about: string; end: number } | undefined;
    for (const statement of source.statements) {
        if (!ts.isVariableStatement(statement)) continue;
        for (const { name, initializer } of statement.declarationList
            .declarations) {
            if (!initializer || !/^[A-Z][A-Z0-9_]*$/.test(name.getText())) {
                continue;
            }
            const value = unwrapped(initializer).getText();
            if (!/^[-\d.\s*/()[\],]+$/.test(value)) continue;
            const own = ts
                .getJSDocCommentsAndTags(statement)
                .map(({ comment }) => ts.getTextOfJSDocComment(comment) ?? "")
                .join(" ")
                .replace(/\s+/g, " ")
                .trim();
            // Two that go together are explained once
            const isNext =
                last &&
                !source.text.slice(last.end, statement.getStart()).trim();
            const about = own || (isNext ? last!.about : "");
            last = about ? { about, end: statement.end } : undefined;
            if (about) limits.set(name.getText(), { value, about });
        }
    }
    return limits;
}

/** The limits that a finding's function goes by, or those it calls. */
function limitsOf(
    node: ts.Node,
    source: ts.SourceFile,
    limits: Map<string, CheckLimit>
): CheckLimit[] {
    const functions = new Map(
        source.statements
            .filter(ts.isFunctionDeclaration)
            .map((each) => [each.name?.text, each])
    );
    const seen = new Set<ts.Node>();
    const used = new Set<string>();
    const look = (each: ts.Node) => {
        if (ts.isIdentifier(each) && limits.has(each.text)) {
            used.add(each.text);
        }
        if (ts.isCallExpression(each) && ts.isIdentifier(each.expression)) {
            const called = functions.get(each.expression.text);
            if (called && !seen.has(called)) {
                seen.add(called);
                look(called);
            }
        }
        ts.forEachChild(each, look);
    };
    const top = topOf(node);
    seen.add(top);
    look(top);
    return [...limits].flatMap(([name, limit]) =>
        used.has(name) ? [limit] : []
    );
}

function readFile(url: URL, name: string, script?: string): Said[] {
    const source = ts.createSourceFile(
        name,
        readFileSync(url, "utf8"),
        ts.ScriptTarget.Latest,
        true
    );
    const limits = limitsIn(source);
    const guide = script && scriptGuide(source);
    const checkOf = (node: ts.ObjectLiteralExpression) => {
        const own = propertyOf(node, "check");
        if (own) return own;
        // What several findings share is spread into each
        for (const each of node.properties) {
            if (!ts.isSpreadAssignment(each)) continue;
            if (!ts.isIdentifier(each.expression)) continue;
            const found = find(each.expression.text, each);
            if (
                found?.kind === "value" &&
                ts.isObjectLiteralExpression(found.node)
            ) {
                return propertyOf(found.node, "check");
            }
        }
        return undefined;
    };
    const all: Said[] = [];
    const look = (node: ts.Node) => {
        if (
            ts.isObjectLiteralExpression(node) &&
            propertyOf(node, "message") &&
            (script ?? checkOf(node))
        ) {
            const own = limitsOf(node, source, limits);
            for (const given of callsAround(node, source)) {
                for (const said of findingsOf(node, given, checkOf, script)) {
                    all.push({
                        ...said,
                        ...(guide && { guide }),
                        limits: own
                    });
                }
            }
        }
        ts.forEachChild(node, look);
    };
    look(source);
    return all;
}

function scriptGuide(source: ts.SourceFile): string | undefined {
    const main = source.statements.find(ts.isExportAssignment);
    const about = main && unwrapped(main.expression);
    const guide =
        about &&
        ts.isObjectLiteralExpression(about) &&
        propertyOf(about, "guide");
    return guide ? read(guide, NOTHING)[0].text : undefined;
}

function uniqueBy<T>(all: T[], key: (each: T) => string): T[] {
    return [...new Map(all.map((each) => [key(each), each])).values()];
}

const said = [
    ...readdirSync(CHECKS)
        .filter((name) => /^[a-z-]+\.ts$/.test(name))
        .sort()
        .flatMap((name) => readFile(new URL(name, CHECKS), name)),
    ...readdirSync(SCRIPTS)
        .sort()
        .flatMap((name) =>
            readFile(new URL(name, SCRIPTS), name, name.replace(/\.js$/, ""))
        )
];
const words: Record<string, CheckWords> = {};
for (const [check, findings] of Map.groupBy(said, ({ check }) => check)) {
    const guide = findings.find(({ guide }) => guide)?.guide;
    words[check] = {
        findings: uniqueBy(
            findings.map(({ severity, message, fix }) => ({
                severity,
                message,
                fix
            })),
            (each) => JSON.stringify(each)
        ),
        limits: uniqueBy(
            findings.flatMap(({ limits }) => limits),
            ({ about, value }) => about + value
        ),
        ...(guide && { guide: guide as CheckWords["guide"] })
    };
}
writeFileSync(
    OUT,
    `import type { CheckWords } from "./checks-contract.ts";\n\nexport const CHECK_WORDS: Record<string, CheckWords | undefined> = ${JSON.stringify(words, null, 4)};\n`
);
