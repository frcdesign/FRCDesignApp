/** Finds which of the library's parts another CAD program's could be, by its name. */
import { find } from "../find.ts";
import type { PartLibrary, PartRecord } from "../library.ts";
import { RENUMBERED } from "./renumbered.ts";

export interface Named {
    part: string;
    record: PartRecord;
    /** Whether CAD often has only its outline, or a whole assembly of it: a motor or controller, and not hardware. */
    isDevice: boolean;
}

/** Says a model is only a part's outline, or how it was made, and not what it is. */
const EXTRA =
    /^(simplified|simple|block|assembly|assy|model|mockup|placeholder|shrinkwrap|full|default|configurable|config|copy|rev\d*|v\d+|\d{1,2}|inch|in|mm|the|for|of|and|with|part)$/;

/** Says a shape is only one piece of what it's named after. */
const PIECE = /\b(pcba?|board|housing|enclosure|cover|case|shell)\b/gi;

/** What names leave in that a description of the library's doesn't have. */
const FILLER = /^(cap|bolt|hex|drive|lg|chain|thread|no|rev\d*)$/i;

/** How many parts of one description to try the shape of. */
const MOST_DESCRIBED = 40;

/** The library's parts, by what CAD calls them. */
export class Matcher {
    private readonly numbered = new Map<string, Named[]>();
    private readonly devices: { named: Named; words: Set<string> }[] = [];

    constructor(private readonly library: PartLibrary) {
        for (const [part, { set, records, isBlock }] of Object.entries(
            library.parts
        )) {
            for (const record of records) {
                const isDevice =
                    isBlock || set === "Electronics" || set === "Sensors";
                const named = { part, record, isDevice };
                // AndyMark's end in a color their CAD leaves out, and some in a note
                const number = record.partNumber
                    ?.toLowerCase()
                    .replace(/(_[a-z]+| \(.*\))$/, "");
                for (const key of [plain(record.name), number]) {
                    if (!key) continue;
                    const known = this.numbered.get(key);
                    if (known) known.push(named);
                    else this.numbered.set(key, [named]);
                }
                if (isDevice) {
                    const words = new Set([
                        ...wordsOf(record.name),
                        ...wordsOf(record.vendor ?? ""),
                        ...idWords(part)
                    ]);
                    this.devices.push({ named, words });
                }
            }
        }
    }

    /** Those of this name, or of a part number in it. */
    named(name: string): Named[] {
        const words = name.toLowerCase().split(/[^a-z0-9-]+/);
        const now = words.flatMap((word) => RENUMBERED[word] ?? []);
        const all = [plain(name), ...words, ...now].flatMap(
            (each) => this.numbered.get(each.toLowerCase()) ?? []
        );
        return [...new Set(all)];
    }

    /** Devices of a part number in the name, or that all of it could be said of, such as `Simplified PDH`. */
    devicesCalled(name: string): Named[] {
        const numbered = this.named(name).filter(({ isDevice }) => isDevice);
        const words = wordsOf(name).filter((word) => !EXTRA.test(word));
        if (numbered.length || !words.some((each) => /[a-z]{3}/.test(each))) {
            return numbered;
        }
        return this.devices
            .filter((device) => words.every((word) => device.words.has(word)))
            .map(({ named }) => named);
    }

    /** What a piece named so could be one of: a device, or what its number's start is, as in `WCP-0897-001`. */
    wholes(name: string): Named[] {
        const whole = name.replace(/\b([a-z]{2,4}-\d{4})-\d{3}\b/i, "$1");
        const found =
            whole === name
                ? this.devicesCalled(name.replace(PIECE, " "))
                : this.named(whole);
        // A detailed model over an outline of the same thing
        const [detailed, outlines] = [true, false].map((isNumbered) =>
            found.filter(
                ({ record }) => Boolean(record.partNumber) === isNumbered
            )
        );
        return [...detailed, ...outlines];
    }

    /**
     * Those everything in the name describes, such as `BOLT BHCS 10-32 2.500`, and otherwise those most of it does. The
     * shape says which, since a name rarely has every size.
     */
    described(name: string): { named: Named[]; isWhole: boolean } {
        let words = name
            // A part number was looked for already
            .replace(/\([^()]*\d{3}[^()]*\)|\b\d{4,5}[A-Z]\d{2,4}\b/g, " ")
            .replace(/(\d)in\b/g, "$1")
            .replace(/\bx(?=\d)/gi, "x ")
            // Onshape's own button and flat head screws
            .replace(/\bsocket button head cap\b/gi, "button head")
            .replace(/\bsocket countersunk head cap\b/gi, "flat head")
            .replace(/[()_",#']/g, " ")
            .split(/\s+/)
            .filter(
                (word) =>
                    /[a-z0-9]/i.test(word) && !/^(part|mockup)$/i.test(word)
            );
        const most = words.length / 2;
        let dropped = 0;
        let isWhole = true;
        // A number alone could be anything's
        while (words.some((word) => /[a-z]{3}/i.test(word))) {
            const found = find(this.library, words.join(" "), {
                program: "FRC",
                limit: MOST_DESCRIBED
            });
            const { unmatched } = found;
            if (unmatched) {
                const lost = unmatched.filter((word) => !FILLER.test(word));
                dropped += lost.length;
                if (dropped >= most) break;
                isWhole &&= !lost.length;
                words = words.filter((word) => !unmatched.includes(word));
                continue;
            }
            const named = found.results.flatMap(({ part, offers }) =>
                offers.flatMap(({ choices }) => {
                    const { records } = this.library.parts[part];
                    const record = records.find(
                        ({ values }) => values === choices
                    );
                    return record ? [{ part, record, isDevice: false }] : [];
                })
            );
            isWhole &&=
                words.some((word) => /\d/.test(word)) &&
                found.total <= MOST_DESCRIBED;
            // One word, such as `Plate`, says little of which
            if (words.length < 2) break;
            return { named: named.slice(0, MOST_DESCRIBED), isWhole };
        }
        return { named: [], isWhole: false };
    }

    /** Parts made to choices rather than listed, such as a swerve module, whose name is in this one. */
    chosen(name: string): string[] {
        const words = new Set(wordsOf(name));
        return Object.entries(this.library.parts)
            .filter(
                ([part, { records }]) =>
                    !records.length &&
                    idWords(part.split("/")[1]).every((word) => words.has(word))
            )
            .map(([part]) => part);
    }
}

function idWords(id: string): string[] {
    return wordsOf(id.replace(/([a-z])([A-Z])/g, "$1 $2"));
}

function wordsOf(name: string): string[] {
    return name.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function plain(name: string): string {
    return name.toLowerCase().replace(/\s+/g, " ").trim();
}
