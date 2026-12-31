/** Finds which of the library's parts another CAD program's could be, by its name. */
import { type Indexed, indexAll, score } from "../find.ts";
import type { PartLibrary, PartRecord } from "../library.ts";
import { bearingNumber, wordsToFind } from "./part-names.ts";
import { RENUMBERED } from "./renumbered.ts";

export interface Named {
    part: string;
    record: PartRecord;
    /** Whether CAD often has only its outline, or a whole assembly of it: a motor or controller, and not hardware. */
    isDevice: boolean;
    /** How much of the name it leaves out, and says that the name doesn't. */
    doubt?: number;
}

/** Says a model is only a part's outline, or how it was made, and not what it is. */
const EXTRA =
    /^(simplified|simple|block|assembly|assy|model|mockup|placeholder|shrinkwrap|full|default|configurable|config|copy|rev\d*|v\d+|\d{1,2}|inch|in|mm|the|for|of|and|with|part|ctre|powered|by|talonfx)$/;

const BEARING = "bearings/bearing";

/** Says a shape is only one piece of what it's named after. */
const PIECE = /\b(pcba?|board|housing|enclosure|cover|case|shell)\b/gi;

const PIECE_NUMBER = /\b([a-z]{2,4}-\d{4}|217-\d{4})-\d{3}\b/i;

/** What names leave in that a description of the library's doesn't have. */
const FILLER =
    /^(cap|bolt|hex|drive|lg|chain|thread|no|rev\d*|bore|od|id|wide|thick|tapped|long|l|spacing|htd\d?)$/i;

/** How many parts of one description to try the shape of. */
const MOST_DESCRIBED = 40;
/** As many where the name says too little for its shape to be worth so many tries. */
const MOST_VAGUE = 16;
/** Those quick to make, and so many of that a name is seldom all of it. */
const QUICK = new Set(["Fasteners", "Bearings", "Bushings", "Spacers"]);
const MOST_QUICK = 200;
/** What changes a part's shape, and most names say if it is. */
const SHAPED =
    /\b(hex|rounded|flanged|pocketed|stretch|keyed?|thin|low profile|countersunk|double|plate|star|left|standoff|spool)\b/gi;
/** What it's made of, which its shape doesn't say. */
const FINISH =
    /,? ?\b(\d\dA( durometer)?|(stainless |zinc plated )?steel|aluminum|zinc plated|black|sealed|open|nylon|brass)\b/gi;

/** How much of a name has to describe a part for its shape to be tried. */
const LEAST_DESCRIBED = 0.5;
/** What a word no part has counts for, beside the logarithm of how few parts have each other. */
const UNKNOWN = 3;

export interface Described {
    named: Named[];
    /** Whether everything in the name describes them, and so no others. */
    isWhole: boolean;
    /** Those that most of it does, one of each shape, for a shape that's just theirs. */
    close: Named[];
}

interface Word {
    /** How well it describes each part. */
    scores: Float32Array;
    count: number;
    weight: number;
}

const NONE: Described = { named: [], isWhole: false, close: [] };

/** The library's parts, by what CAD calls them. */
export class Matcher {
    private readonly numbered = new Map<string, Named[]>();
    private readonly devices: { named: Named; words: Set<string> }[] = [];
    private readonly words = new Map<string, Word>();
    private indexed?: { part: string; record: PartRecord; indexed: Indexed }[];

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
                const bearing =
                    part === BEARING && number && bearingNumber(number);
                for (const key of [
                    plain(record.name),
                    number,
                    bearing && `bearing ${bearing}`
                ]) {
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

    /** Those a part with a number such as `WCP-0897-001` is one piece of, or the only one. */
    numberedPiece(name: string): Named[] {
        const whole = name.replace(PIECE_NUMBER, "$1");
        return whole === name ? [] : this.named(whole);
    }

    /** Those of this name, or of a part number in it. */
    named(name: string): Named[] {
        const words = name.toLowerCase().split(/[^a-z0-9-]+/);
        const now = words.flatMap((word) => RENUMBERED[word] ?? []);
        // `Bearing, 688` is one, and a 688 alone could be anything
        const bearings = /\bbearing\b/i.test(name)
            ? words.flatMap((word) => {
                  const number = bearingNumber(word);
                  return number ? [`bearing ${number}`] : [];
              })
            : [];
        const all = [plain(name), ...words, ...now, ...bearings].flatMap(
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
        const found = PIECE_NUMBER.test(name)
            ? this.numberedPiece(name)
            : this.devicesCalled(name.replace(PIECE, " "));
        // A detailed model over an outline of the same thing
        const [detailed, outlines] = [true, false].map((isNumbered) =>
            found.filter(
                ({ record }) => Boolean(record.partNumber) === isNumbered
            )
        );
        return [...detailed, ...outlines];
    }

    /** Those most of the name describes, the most first. The shape says which, since a name rarely has every size. */
    described(name: string): Described {
        const words = [...new Set(wordsToFind(name))];
        // A number alone could be anything's
        if (!words.some((word) => /[a-z]{3}/i.test(word))) return NONE;
        const all = (this.indexed ??= indexAll(this.library, "FRC"));
        const known = words
            .map((word) => ({ word, ...this.wordIn(word) }))
            .filter(({ word, count }) => count || !FILLER.test(word));
        const most = known.reduce((sum, { weight }) => sum + weight, 0);
        const found: { at: number; share: number; exact: number }[] = [];
        for (let at = 0; at < all.length; at++) {
            let [share, exact] = [0, 0];
            let isWhole = true;
            for (const { word, weight, scores } of known) {
                if (scores[at]) {
                    share += weight;
                    exact += scores[at];
                } else if (!FILLER.test(word)) isWhole = false;
            }
            share = isWhole ? 1 : share / most;
            if (share >= LEAST_DESCRIBED) found.push({ at, share, exact });
        }
        found.sort((a, b) => b.share - a.share || b.exact - a.exact);
        if (!found.length) return NONE;
        const isWhole =
            found[0].share === 1 &&
            words.length > 1 &&
            words.some((word) => /\d/.test(word));
        const said = new Set(shapedIn(words.join(" ")));
        const named = found
            .slice(0, MOST_QUICK * 5)
            .map(({ at, share }) => {
                const { part, record } = all[at];
                const unsaid = shapedIn(record.name).filter(
                    (each) => !said.has(each)
                );
                const doubt = 1 - share + 0.1 * unsaid.length;
                return { share, part, record, isDevice: false, doubt };
            })
            .sort((a, b) => a.doubt - b.doubt);
        const whole = named.filter(({ share }) => share === 1);
        return {
            // One word, such as `Plate`, says little of which
            named:
                words.length < 2
                    ? []
                    : (isWhole ? whole : named).slice(0, MOST_DESCRIBED),
            isWhole: isWhole && whole.length <= MOST_DESCRIBED,
            close: this.few(
                named.filter(({ record }) => !isOfAnother(name, record))
            )
        };
    }

    /** One of each shape, unless there are too many to say which it could be. */
    private few(named: readonly Named[]): Named[] {
        const shapes = new Map<string, Named>();
        for (const each of named) {
            const { part, record } = each;
            const key = `${part} ${record.name.replace(FINISH, "")}`;
            if (!shapes.has(key)) shapes.set(key, each);
        }
        const all = [...shapes.values()];
        const isQuick = ({ part }: Named) =>
            QUICK.has(this.library.parts[part].set);
        return [
            ...firstOf(all.filter(isQuick), MOST_QUICK),
            ...firstOf(
                all.filter((each) => !isQuick(each)),
                MOST_VAGUE
            )
        ];
    }

    /** Which parts a word describes, and how much it says: the fewer there are, the more. */
    private wordIn(word: string): Word {
        const known = this.words.get(word);
        if (known) return known;
        const all = this.indexed!;
        const scores = Float32Array.from(all, ({ indexed }) =>
            score(indexed, word.toLowerCase())
        );
        const count = scores.reduce((sum, each) => sum + (each ? 1 : 0), 0);
        const weight = count ? Math.log(1 + all.length / count) : UNKNOWN;
        const found = { scores, count, weight };
        this.words.set(word, found);
        return found;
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

/** The likeliest, unless too many are as likely. */
function firstOf(named: readonly Named[], most: number): Named[] {
    const alike = named.filter(({ doubt }) => doubt === named[0].doubt);
    return alike.length > most ? [] : named.slice(0, most);
}

/** Whether a name says it's made of something this isn't. */
function isOfAnother(name: string, { name: own }: PartRecord): boolean {
    const [said, is] = [name, own].map(
        (each) => /\b(steel|alumi?num|nylon|brass|bronze)\b/i.exec(each)?.[1]
    );
    return Boolean(said && is) && said!.toLowerCase() !== is!.toLowerCase();
}

function shapedIn(name: string): string[] {
    return (name.match(SHAPED) ?? []).map((each) => each.toLowerCase());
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
