import type { At } from "./ast.ts";
import { Box, EnumValue, FSArray, FSMap, Tagged, formatNumber, untag, type Value } from "./values.ts";

/**
 * A FeatureScript error: a thrown value (`throw regenError(...)`), or an error of the language's own (like a failed
 * precondition), whose value is its message. `trace` is where it happened, innermost last. `message` is without the
 * trace; `toString()` has it.
 */
export class FSError extends Error {
    override name = "FSError";
    value: Value;
    trace: string[];
    /** The calls it's come through so far, innermost first */
    calls: string[] = [];
    /** Whether the language or a built-in threw it, not FeatureScript */
    internal = false;

    constructor(value: Value, trace: string[] = []) {
        super(fsErrorMessage(value));
        this.value = value;
        this.trace = trace;
    }

    override toString(): string {
        const where = [...this.trace]
            .reverse()
            .map((frame) => `\n  at ${frame}`)
            .join("");
        return this.message + where;
    }
}

function fsErrorMessage(value: Value): string {
    if (value instanceof FSMap) {
        const custom = value.getStr("customMessage");
        if (custom !== undefined) return untag(custom) as string;
        const message = value.getStr("message");
        if (message instanceof EnumValue) return message.name;
    }
    if (typeof value === "string") return value;
    return toDisplay(value);
}

export function error(message: string, at?: At): FSError {
    const made = new FSError(message, at ? [`${at[0]}:${at[1]}`] : []);
    made.internal = true;
    return made;
}

/** A value as `~` makes it a string. */
export function toDisplay(value: Value): string {
    switch (typeof value) {
        case "string":
            return value;
        case "number":
            return formatNumber(value);
        case "boolean":
            return value ? "true" : "false";
        case "undefined":
            return "undefined";
    }
    if (value instanceof Tagged) return toDisplay(value.value);
    if (value instanceof EnumValue) return value.name;
    if (value instanceof FSArray) return "[" + value.items.map((item) => ` ${toDisplay(item)} `).join(",") + "]";
    if (value instanceof FSMap) {
        if (value.tag !== undefined && value.tag.name === "ValueWithUnits") {
            let text = toDisplay(value.getStr("value"));
            for (const [unit, exponent] of (value.getStr("unit") as FSMap).sortedItems()) {
                text += " " + (unit as string) + (exponent === 1 ? "" : "^" + toDisplay(exponent));
            }
            return text;
        }
        return "{" + value.sortedItems().map(([k, v]) => ` ${toDisplay(k)} : ${toDisplay(v)} `).join(",") + "}";
    }
    if (value instanceof Box) return "box(" + toDisplay(value.value) + ")";
    return String(value);
}
