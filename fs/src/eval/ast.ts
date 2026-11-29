/**
 * The syntax tree `parser.ts` builds: plain nodes, each with the source position it starts at (`at`, a
 * (path, line) pair, for error messages). Nodes are never changed once parsed, so a program can be shared.
 */

export type At = readonly [path: string, line: number];

export abstract class Node {
    at!: At;
}

// Expressions

export class Literal extends Node {
    readonly kind = "Literal";
    constructor(public value: string | number | boolean | undefined) {
        super();
    }
}

export class Name extends Node {
    readonly kind = "Name";
    constructor(public name: string) {
        super();
    }
}

/** `Namespace::name`. */
export class NamespaceName extends Node {
    readonly kind = "NamespaceName";
    constructor(
        public namespace: string,
        public name: string
    ) {
        super();
    }
}

export class Member extends Node {
    readonly kind = "Member";
    constructor(
        public target: Expression,
        public name: string,
        public safe: boolean
    ) {
        super();
    }
}

export class Index extends Node {
    readonly kind = "Index";
    constructor(
        public target: Expression,
        public index: Expression,
        public safe: boolean
    ) {
        super();
    }
}

/** `box[]`. */
export class BoxGet extends Node {
    readonly kind = "BoxGet";
    constructor(
        public target: Expression,
        public safe: boolean
    ) {
        super();
    }
}

export class Call extends Node {
    readonly kind = "Call";
    constructor(
        public func: Expression,
        public args: Expression[]
    ) {
        super();
    }
}

/** `@name(args)`. */
export class BuiltinCall extends Node {
    readonly kind = "BuiltinCall";
    constructor(
        public name: string,
        public args: Expression[]
    ) {
        super();
    }
}

export class Unary extends Node {
    readonly kind = "Unary";
    constructor(
        public op: string,
        public operand: Expression
    ) {
        super();
    }
}

export class Binary extends Node {
    readonly kind = "Binary";
    constructor(
        public op: string,
        public left: Expression,
        public right: Expression
    ) {
        super();
    }
}

/** `&&`, `||`, and `??`, which don't evaluate their right side unless they need it. */
export class Logical extends Node {
    readonly kind = "Logical";
    constructor(
        public op: string,
        public left: Expression,
        public right: Expression
    ) {
        super();
    }
}

export class Ternary extends Node {
    readonly kind = "Ternary";
    constructor(
        public condition: Expression,
        public then: Expression,
        public otherwise: Expression
    ) {
        super();
    }
}

/** A type, as written after `is` or `as`: a name, maybe in a namespace. */
export class TypeRef extends Node {
    readonly kind = "TypeRef";
    constructor(
        public namespace: string | undefined,
        public name: string
    ) {
        super();
    }
}

export class Is extends Node {
    readonly kind = "Is";
    constructor(
        public value: Expression,
        public type: TypeRef
    ) {
        super();
    }
}

export class As extends Node {
    readonly kind = "As";
    constructor(
        public value: Expression,
        public type: TypeRef
    ) {
        super();
    }
}

/** Entries are (key, value): a key is a `Literal` (a bare name's string, too) or an expression. */
export class MapLiteral extends Node {
    readonly kind = "MapLiteral";
    constructor(public entries: [Expression, Expression][]) {
        super();
    }
}

export class ArrayLiteral extends Node {
    readonly kind = "ArrayLiteral";
    constructor(public items: Expression[]) {
        super();
    }
}

export class Param {
    constructor(
        public name: string,
        public type: TypeRef | undefined
    ) {}
}

/**
 * A function expression: `function(params) { ... }`, or `(params) => expression` (whose body is an
 * expression, not a block).
 */
export class Lambda extends Node {
    readonly kind = "Lambda";
    constructor(
        public params: Param[],
        public returns: TypeRef | undefined,
        public precondition: Statement | undefined,
        public body: Statement | Expression,
        public expression: boolean
    ) {
        super();
    }
}

export class NewBox extends Node {
    readonly kind = "NewBox";
    constructor(public value: Expression) {
        super();
    }
}

/**
 * `switch (subject) { key : value, ... }`: the value of the first key equal to the subject (only it's
 * evaluated), or undefined.
 */
export class Switch extends Node {
    readonly kind = "Switch";
    constructor(
        public subject: Expression,
        public entries: [Expression, Expression][]
    ) {
        super();
    }
}

/** `try(expression)`: its value, or undefined if it throws. */
export class TryExpression extends Node {
    readonly kind = "TryExpression";
    constructor(
        public value: Expression,
        public silent: boolean
    ) {
        super();
    }
}

// Statements

export class Block extends Node {
    readonly kind = "Block";
    constructor(public statements: Statement[]) {
        super();
    }
}

export class VarDecl extends Node {
    readonly kind = "VarDecl";
    constructor(
        public isConst: boolean,
        public name: string,
        public type: TypeRef | undefined,
        public value: Expression | undefined
    ) {
        super();
    }
}

/** `target op value`, where op is `=` or a compound assignment like `+=`. */
export class Assign extends Node {
    readonly kind = "Assign";
    constructor(
        public target: Expression,
        public op: string,
        public value: Expression
    ) {
        super();
    }
}

export class ExpressionStatement extends Node {
    readonly kind = "ExpressionStatement";
    constructor(public value: Expression) {
        super();
    }
}

export class If extends Node {
    readonly kind = "If";
    constructor(
        public condition: Expression,
        public then: Statement,
        public otherwise: Statement | undefined
    ) {
        super();
    }
}

export class For extends Node {
    readonly kind = "For";
    constructor(
        public init: Statement | undefined,
        public condition: Expression | undefined,
        public update: Statement | undefined,
        public body: Statement
    ) {
        super();
    }
}

/**
 * `for (var value in iterable)`, or `for (var key, value in iterable)` (an array's index and item, or a
 * map's key and value; one name over a map gets `{ key, value }` entries).
 */
export class ForIn extends Node {
    readonly kind = "ForIn";
    constructor(
        public key: string | undefined,
        public value: string,
        public iterable: Expression,
        public body: Statement,
        public declared: boolean
    ) {
        super();
    }
}

export class While extends Node {
    readonly kind = "While";
    constructor(
        public condition: Expression,
        public body: Statement,
        public isDo: boolean
    ) {
        super();
    }
}

export class Return extends Node {
    readonly kind = "Return";
    constructor(public value: Expression | undefined) {
        super();
    }
}

export class Break extends Node {
    readonly kind = "Break";
}

export class Continue extends Node {
    readonly kind = "Continue";
}

export class Throw extends Node {
    readonly kind = "Throw";
    constructor(public value: Expression) {
        super();
    }
}

export class Try extends Node {
    readonly kind = "Try";
    constructor(
        public body: Statement,
        public silent: boolean,
        public catchName: string | undefined,
        public catchBody: Statement | undefined
    ) {
        super();
    }
}

// Top level

export class Import extends Node {
    readonly kind = "Import";
    constructor(
        public path: string,
        public exported: boolean,
        public namespace: string | undefined
    ) {
        super();
    }
}

/** A function, predicate, or operator (whose name is its operator, like `+`). */
export class FunctionDecl extends Node {
    readonly kind = "FunctionDecl";
    constructor(
        public functionKind: string,
        public name: string,
        public params: Param[],
        public returns: TypeRef | undefined,
        public precondition: Statement | undefined,
        public body: Block,
        public exported: boolean
    ) {
        super();
    }
}

export class ConstDecl extends Node {
    readonly kind = "ConstDecl";
    constructor(
        public name: string,
        public type: TypeRef | undefined,
        public value: Expression,
        public exported: boolean
    ) {
        super();
    }
}

export class EnumDecl extends Node {
    readonly kind = "EnumDecl";
    constructor(
        public name: string,
        public members: string[],
        public exported: boolean
    ) {
        super();
    }
}

export class TypeDecl extends Node {
    readonly kind = "TypeDecl";
    constructor(
        public name: string,
        public typecheck: Expression,
        public exported: boolean
    ) {
        super();
    }
}

export class Program extends Node {
    readonly kind = "Program";
    constructor(
        public path: string,
        public declarations: Declaration[]
    ) {
        super();
    }
}

export type Expression =
    | Literal
    | Name
    | NamespaceName
    | Member
    | Index
    | BoxGet
    | Call
    | BuiltinCall
    | Unary
    | Binary
    | Logical
    | Ternary
    | Is
    | As
    | MapLiteral
    | ArrayLiteral
    | Lambda
    | NewBox
    | Switch
    | TryExpression;

export type Statement =
    | Block
    | VarDecl
    | Assign
    | ExpressionStatement
    | If
    | For
    | ForIn
    | While
    | Return
    | Break
    | Continue
    | Throw
    | Try;

export type Declaration = Import | FunctionDecl | ConstDecl | EnumDecl | TypeDecl;
