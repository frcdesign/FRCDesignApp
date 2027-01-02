/** Arithmetic with named sizes, such as `height - 4` or `max(width, 2 * (depth + 1))`. A leaf, which runs nothing but this. */
import { PartsError } from "../library.ts";

const inRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** What each takes, and gives. Angles are in degrees, as they are in a file. */
const FUNCTIONS: Record<
    string,
    { takes: [number, number]; of: (...values: number[]) => number }
> = {
    min: { takes: [1, 20], of: Math.min },
    max: { takes: [1, 20], of: Math.max },
    abs: { takes: [1, 1], of: Math.abs },
    sqrt: { takes: [1, 1], of: Math.sqrt },
    sin: { takes: [1, 1], of: (angle) => Math.sin(inRadians(angle)) },
    cos: { takes: [1, 1], of: (angle) => Math.cos(inRadians(angle)) },
    tan: { takes: [1, 1], of: (angle) => Math.tan(inRadians(angle)) },
    // To the nearest, or the next up or down, of every `step`
    round: { takes: [1, 2], of: (x, step = 1) => toStep(Math.round, x, step) },
    up: { takes: [1, 2], of: (x, step = 1) => toStep(Math.ceil, x, step) },
    down: { takes: [1, 2], of: (x, step = 1) => toStep(Math.floor, x, step) }
};

/** Decimals that are only just past a step, such as 0.1 + 0.2, are at it. */
function toStep(
    round: (value: number) => number,
    value: number,
    step: number
): number {
    return round(Number((value / step).toFixed(9))) * step;
}

const LONGEST = 300;
const TOKEN = /\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z]\w*)|([-+*/(),]))/y;

type Token =
    | { type: "number"; value: number }
    | { type: "name"; name: string }
    | { type: "sign"; sign: string };

function tokensOf(formula: string): Token[] {
    if (formula.length > LONGEST) {
        throw new PartsError(
            `A formula is at most ${LONGEST} letters. Give part of it a size of its own`
        );
    }
    const tokens: Token[] = [];
    let at = 0;
    while (formula.slice(at).trim()) {
        TOKEN.lastIndex = at;
        const found = TOKEN.exec(formula);
        if (!found) {
            throw new PartsError(
                `=${formula} can't have ${formula.slice(at).trim()[0]} in it. A formula has numbers, sizes, + - * / and ( )`
            );
        }
        const [, number, name, sign] = found;
        if (number !== undefined) {
            tokens.push({ type: "number", value: Number(number) });
        } else if (name !== undefined) tokens.push({ type: "name", name });
        else tokens.push({ type: "sign", sign });
        at = TOKEN.lastIndex;
    }
    return tokens;
}

/** The sizes a formula uses, each once. */
export function namesIn(formula: string): string[] {
    const names = tokensOf(formula).flatMap((token) =>
        token.type === "name" && !Object.hasOwn(FUNCTIONS, token.name)
            ? [token.name]
            : []
    );
    return [...new Set(names)];
}

export function calculate(
    formula: string,
    valueOf: (name: string) => number
): number {
    const tokens = tokensOf(formula);
    let next = 0;
    const takes = (...signs: string[]): string | undefined => {
        const token = tokens.at(next);
        if (token?.type !== "sign" || !signs.includes(token.sign)) {
            return undefined;
        }
        next++;
        return token.sign;
    };
    const broken = (): never => {
        const token = tokens.at(next);
        const found =
            token === undefined
                ? "ends too soon"
                : `doesn't make sense at ${token.type === "number" ? token.value : token.type === "name" ? token.name : token.sign}`;
        throw new PartsError(`=${formula} ${found}`);
    };
    const closed = <T>(value: T): T => (takes(")") ? value : broken());

    const sum = (): number => {
        let total = product();
        for (;;) {
            const sign = takes("+", "-");
            if (!sign) return total;
            const by = product();
            total = sign === "+" ? total + by : total - by;
        }
    };
    const product = (): number => {
        let total = single();
        for (;;) {
            const sign = takes("*", "/");
            if (!sign) return total;
            const by = single();
            total = sign === "*" ? total * by : total / by;
        }
    };
    const single = (): number => {
        if (takes("-")) return -single();
        if (takes("(")) return closed(sum());
        const token = tokens.at(next);
        if (token === undefined || token.type === "sign") return broken();
        next++;
        if (token.type === "number") return token.value;
        if (!Object.hasOwn(FUNCTIONS, token.name)) return valueOf(token.name);
        const {
            takes: [least, most],
            of
        } = FUNCTIONS[token.name];
        if (!takes("(")) return broken();
        const values = [sum()];
        while (takes(",")) values.push(sum());
        closed(values);
        if (values.length < least || values.length > most) {
            throw new PartsError(
                `=${formula} gives ${token.name} ${values.length} numbers, and it takes ${most}`
            );
        }
        return of(...values);
    };
    const value = sum();
    if (next < tokens.length) return broken();
    if (!Number.isFinite(value)) {
        throw new PartsError(`=${formula} doesn't come to a number`);
    }
    return value;
}
