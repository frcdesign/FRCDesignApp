/** Reads `ErrorStringEnum`'s messages (see std-errors.ts), with no Node modules. */

const ENTRY = /\/\*\s*(?<message>[\s\S]*?)\s*\*\/\s*(?<name>[A-Z][A-Z0-9_]*)\s*,?/g;

/** Each std error's name, and its message, from errorstringenum.gen.fs's source. */
export function parseStdErrors(source: string): Map<string, string> {
    let body = source.slice(indexOf(source, "export enum ErrorStringEnum"));
    body = body.slice(indexOf(body, "{") + 1, body.lastIndexOf("}"));
    const errors = new Map<string, string>();
    for (const match of body.matchAll(ENTRY)) {
        errors.set(match.groups!.name!, match.groups!.message!.split(/\s+/).filter(Boolean).join(" "));
    }
    return errors;
}

function indexOf(text: string, search: string): number {
    const index = text.indexOf(search);
    if (index < 0) throw new Error("substring not found");
    return index;
}
