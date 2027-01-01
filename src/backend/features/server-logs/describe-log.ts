import { describeError } from "../../lib/error-text";

const MAX_MESSAGE = 1000;
const MAX_DETAIL = 4000;

/** Drizzle quotes a failed query's values, which can be anyone's email address or a token's hash. */
const QUERY_VALUES = /\nparams: [\s\S]*?(?= <- |\n\s+at |$)/g;

/** What `console` was given, as a line to read and what was logged with it. */
export function describeLog(args: unknown[]): {
    message: string;
    detail?: string;
} {
    const [first = "", ...rest] = args.map(describe);
    const detail = rest
        // Most say the error in their own words too, so only its stack is new.
        .map((text) => text.split("\n").filter((line) => !first.includes(line)))
        .flat()
        .join("\n")
        .slice(0, MAX_DETAIL);
    return {
        message: first.slice(0, MAX_MESSAGE),
        detail: detail || undefined
    };
}

function describe(value: unknown): string {
    return textOf(value).replace(QUERY_VALUES, "\nparams: (left out)");
}

function textOf(value: unknown): string {
    if (typeof value === "string") return value;
    if (value instanceof Error) {
        const frames = value.stack?.match(/^\s+at .*$/gm) ?? [];
        return [describeError(value), ...frames].join("\n");
    }
    try {
        return JSON.stringify(value) ?? String(value);
    } catch {
        return String(value);
    }
}
