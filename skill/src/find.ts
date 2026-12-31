import {
    nameSpans,
    partNumberSpans,
    type TermSpan
} from "../../src/backend/features/search/tokenize";
import {
    findPart,
    type LibraryPart,
    type PartLibrary,
    type PartRecord,
    PartsError
} from "./library.ts";

export interface FindOptions {
    program: LibraryPart["program"];
    vendor?: string;
    /** Whose parts come first, of those matching as well. */
    prefer?: string;
    limit: number;
}

/** A part, and each vendor's configuration making it. */
export interface Found {
    part: string;
    name: string;
    common?: true;
    offers: {
        vendor?: string;
        partNumber?: string;
        choices: Record<string, string>;
    }[];
}

export interface FindAnswer {
    total: number;
    results: Found[];
    /** The words no part matches; `results` is then empty. */
    unmatched?: string[];
    /** The parts the other words do match. */
    without?: string[];
}

/** One thing a word says, spelled each way it could be. */
type Piece = string[];

const SYNONYMS: Readonly<Record<string, string>> = {
    bolt: "screw",
    bolts: "screw",
    shcs: "socket",
    bhcs: "button",
    locknut: "nylock",
    module: "swerve",
    modules: "swerve"
};

/** `10-32` says two things; `1/2` says one, spelled two ways. */
function pieces(word: string): Piece[] {
    const wholes: { span: TermSpan; terms: string[] }[] = [];
    for (const span of nameSpans(SYNONYMS[word.toLowerCase()] ?? word)) {
        const whole = wholes.find(
            (each) => each.span.start <= span.start && each.span.end >= span.end
        );
        if (whole) whole.terms.push(span.term);
        else wholes.push({ span, terms: [span.term] });
    }
    return wholes.map((whole) => whole.terms);
}

/** 2 for a term itself, 1 for its start, 0 for neither. A number is never the start of another. */
function matches(terms: ReadonlySet<string>, sought: string): number {
    if (terms.has(sought)) return 2;
    if (sought.length < 3 || /^[\d.]+$/.test(sought)) return 0;
    for (const term of terms) if (term.startsWith(sought)) return 1;
    return 0;
}

export interface Indexed {
    terms: ReadonlySet<string>;
    numbers: ReadonlySet<string>;
}

/** How well a word matches; 0 when it doesn't. */
export function score(indexed: Indexed, word: string): number {
    if (indexed.numbers.has(word.toLowerCase())) return 10;
    const sought = pieces(word);
    if (!sought.length) return 1;
    let total = 0;
    for (const piece of sought) {
        const best = Math.max(
            ...piece.map((term) => matches(indexed.terms, term))
        );
        if (best === 0) return 0;
        total += best;
    }
    return total / sought.length;
}

/** Each configuration of a program's parts, with what it's found by. */
export function indexAll(
    library: PartLibrary,
    program: LibraryPart["program"]
): { part: string; record: PartRecord; indexed: Indexed }[] {
    return Object.entries(library.parts)
        .filter(([, entry]) => entry.program === program)
        .flatMap(([part, entry]) => {
            const { studio } = findPart(library, part);
            const optionNames = optionNamesOf(studio);
            return entry.records.map((record) => ({
                part,
                record,
                indexed: index(entry, studio.tabName, record, optionNames)
            }));
        });
}

/** The parts every word of `query` describes, best first. */
export function find(
    library: PartLibrary,
    query: string,
    options: FindOptions
): FindAnswer {
    const words = query
        .split(/\s+/)
        .filter((word) => word && !["in", "x", "a", "for"].includes(word));
    if (!words.length) throw new PartsError("Say what to find");
    const matched = new Set<string>();
    const found = new Map<
        string,
        Found & { score: number; isPreferred: boolean }
    >();
    for (const [id, entry] of Object.entries(library.parts)) {
        if (entry.program !== options.program) continue;
        const { studio } = findPart(library, id);
        const optionNames = optionNamesOf(studio);
        // A part with no records is found by its name and any of its options
        const isListed = entry.records.length > 0;
        const records: PartRecord[] = isListed
            ? entry.records
            : [{ name: studio.tabName, values: {} }];
        const anyOption = isListed ? "" : [...optionNames.values()].join(" ");
        for (const record of records) {
            if (!isVendor(record, options.vendor)) continue;
            const indexed = index(
                entry,
                `${studio.tabName} ${anyOption}`,
                record,
                optionNames
            );
            const scores = words.map((word) => score(indexed, word));
            words.forEach((word, at) => scores[at] && matched.add(word));
            if (scores.includes(0)) continue;
            const key = `${id}\n${record.name}`;
            const total = scores.reduce((sum, each) => sum + each, 0);
            const known = found.get(key) ?? {
                part: id,
                name: record.name,
                offers: [],
                score: total,
                isPreferred: false
            };
            const isPreferred =
                options.prefer !== undefined &&
                isVendor(record, options.prefer);
            known.isPreferred ||= isPreferred;
            known.score = Math.max(known.score, total);
            if (record.common) known.common = true;
            known.offers[isPreferred ? "unshift" : "push"]({
                vendor: record.vendor,
                partNumber: record.partNumber,
                choices: record.values
            });
            found.set(key, known);
        }
    }
    const unknown = words.filter((word) => !matched.has(word));
    if (unknown.length) {
        const without = matched.size
            ? find(library, [...matched].join(" "), {
                  ...options,
                  limit: Infinity
              }).results.map((each) => each.part)
            : [];
        return {
            total: 0,
            results: [],
            unmatched: unknown,
            without: [...new Set(without)]
        };
    }
    const results = [...found.values()].sort(
        (a, b) =>
            b.score - a.score ||
            Number(b.isPreferred) - Number(a.isPreferred) ||
            Number(b.common ?? false) - Number(a.common ?? false)
    );
    return {
        total: results.length,
        results: results.slice(0, options.limit).map((each) => ({
            part: each.part,
            name: each.name,
            ...(each.common && { common: each.common }),
            offers: each.offers
        }))
    };
}

function optionNamesOf({
    inputs
}: ReturnType<typeof findPart>["studio"]): Map<string, string> {
    return new Map(
        inputs.flatMap((input) =>
            input.options.map((option): [string, string] => [
                `${input.id}=${option.id}`,
                option.name
            ])
        )
    );
}

function isVendor(record: PartRecord, vendor: string | undefined): boolean {
    if (vendor === undefined) return true;
    const sought = vendor.toLowerCase();
    return (
        record.values.vendor?.toLowerCase() === sought ||
        (record.partNumber?.toLowerCase().startsWith(`${sought}-`) ?? false) ||
        (record.vendor?.toLowerCase().includes(sought) ?? false)
    );
}

function index(
    entry: LibraryPart,
    title: string,
    record: PartRecord,
    optionNames: ReadonlyMap<string, string>
): Indexed {
    const chosen = Object.entries({ ...record.locked, ...record.values }).map(
        ([input, option]) => optionNames.get(`${input}=${option}`) ?? ""
    );
    const text = [
        record.name,
        title,
        entry.set,
        record.vendor ?? "",
        record.material ?? "",
        ...chosen
    ].join(" ");
    return {
        // `20 DP` is found as `20DP` too
        terms: new Set(
            [text, text.replace(/(\d) (?=(?:dp|mm|t)\b)/gi, "$1")]
                .flatMap((each) => nameSpans(each))
                .map((span) => span.term)
        ),
        numbers: new Set(
            partNumberSpans(record.partNumber ?? "")
                .filter((span) => /\d{3}/.test(span.term))
                .map((span) => span.term)
        )
    };
}

/** The part and choices a vendor's part number names. */
export function byPartNumber(
    library: PartLibrary,
    partNumber: string
): { part: string; choices: Record<string, string> } {
    const plain = (number = "") =>
        number.toLowerCase().replace(/ \(discontinued\)$/, "");
    const sought = plain(partNumber);
    const found = Object.entries(library.parts).flatMap(([part, entry]) =>
        entry.records
            .filter((record) => plain(record.partNumber) === sought)
            .map((record) => ({
                part,
                name: record.name,
                choices: record.values
            }))
    );
    if (!found.length) {
        throw new PartsError(
            `${JSON.stringify(partNumber)} is neither a part nor a part number in the library`
        );
    }
    if (found.length > 1) {
        const each = found.map(
            ({ part, name, choices }) =>
                `  ${part} ${choiceArguments(choices)}  (${name})`
        );
        throw new PartsError(
            `${partNumber} is ${found.length} configurations. Get one of:\n${each.join("\n")}`
        );
    }
    return { part: found[0].part, choices: found[0].choices };
}

export function choiceArguments(choices: Record<string, string>): string {
    return Object.entries(choices)
        .map(([input, option]) => `${input}=${option}`)
        .join(" ");
}
