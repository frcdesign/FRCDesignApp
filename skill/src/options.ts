import { inputShows } from "../../fs/src/cli/configured-studios.ts";
import {
    checkChoices,
    type Part,
    PartsError,
    type Row,
    rowsOf
} from "./library.ts";

export interface InputOptions {
    input: string;
    name: string;
    /** The options made with the choices so far, each id with its name. */
    options?: Record<string, string>;
    /** What a typed input takes. */
    takes?: string;
    default?: string;
}

export interface PartOptions {
    part: string;
    /** How many configurations the choices leave, not counting typed inputs. */
    configurations: number;
    /** What the choices leave only one of. */
    settled: Record<string, string>;
    open: InputOptions[];
}

/** What's left to choose of a part, given `choices`. */
export function options(part: Part, choices: Row): PartOptions {
    checkChoices(part, choices);
    const { studio } = part;
    const listed = Object.entries(choices).filter(([id]) =>
        studio.inputs.some((input) => input.id === id && !input.typed)
    );
    const rows = rowsOf(part).filter((row) =>
        listed.every(([id, option]) => row[id] === option)
    );
    if (!rows.length) {
        throw new PartsError(
            `${part.id} isn't made with ${listed.map((choice) => choice.join("=")).join(" ")}`
        );
    }
    const settled: Record<string, string> = {};
    const open: InputOptions[] = [];
    for (const input of studio.configuredInputs()) {
        if (input.typed) {
            if (!rows.some((row) => inputShows(input, row))) continue;
            const value = choices[input.id];
            if (value !== undefined) settled[input.id] = input.spelled(value);
            else {
                open.push({
                    input: input.id,
                    name: input.name,
                    takes: input.takesWhat(),
                    default: input.defaultOption
                });
            }
            continue;
        }
        const made = new Set(rows.flatMap((row) => row[input.id] ?? []));
        if (!made.size) continue;
        const [only] = made;
        if (made.size === 1) {
            settled[input.id] = only;
            continue;
        }
        open.push({
            input: input.id,
            name: input.name,
            options:
                input.kind === "boolean"
                    ? { false: "No", true: "Yes" }
                    : Object.fromEntries(
                          input.options
                              .filter((option) => made.has(option.id))
                              .map((option) => [option.id, option.name])
                      )
        });
    }
    return { part: part.id, configurations: rows.length, settled, open };
}
