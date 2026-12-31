/** What's different in the words of an article, by where each is. */
export interface ChangedWords {
    at: string;
    before?: string;
    after?: string;
}

function wordsIn(value: unknown, at = ""): [string, string][] {
    if (value === undefined || value === null) return [];
    if (typeof value !== "object")
        return [
            [at, typeof value === "string" ? value : JSON.stringify(value)]
        ];
    return Object.entries(value).flatMap(([key, each]) => {
        // By its id or title where it has one, so that one put in doesn't move the rest
        const { id, title } = (each ?? {}) as { id?: string; title?: string };
        const name = Array.isArray(value) ? (title ?? id ?? key) : key;
        return wordsIn(each, at ? `${at} / ${name}` : name);
    });
}

export function changedWords(before: object, after: object): ChangedWords[] {
    const [old, now] = [before, after].map(
        (each) => new Map(wordsIn({ ...each, version: undefined }))
    );
    return [...new Set([...old.keys(), ...now.keys()])]
        .filter((at) => old.get(at) !== now.get(at))
        .map((at) => ({ at, before: old.get(at), after: now.get(at) }));
}
