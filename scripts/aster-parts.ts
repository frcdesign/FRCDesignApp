/** The library's parts that take longest to build, made ahead for browsers to download; see docs/architecture/aster.md. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { build } from "vite";
import {
    drawnKey,
    type KeptParts,
    libraryKey,
    type Loader
} from "../skill/src/assembly/load.ts";
import { writePart } from "../skill/src/assembly/part-file.ts";
import { chosen } from "../skill/src/get.ts";
import { findPart, type PartLibrary, rowsOf } from "../skill/src/library.ts";

/** What's quicker to build isn't worth downloading. */
const SLOW_MS = 100;

/** One library part, with every choice it's made with. */
export interface LibraryChoice {
    part: string;
    choices: Record<string, string>;
}

/** Everything of these is made ahead. */
const WHOLE_SETS = ["electronics", "sensors", "motors"];
/** These come in too many ways, so only the default with one of these changed, for each hand. */
const SWERVES = "swerves";
const HAND = "moduleType";
const STEER = "steerMotor";
const SWERVE_INPUTS = ["driveMotor", "driveWiring", "lPlate"];
const LEFT_OFF = "NONE";

/** A hash of all that decides what a part comes out as: the code that builds it, its kernel, and the library. */
export async function whatMakesParts(
    root: string,
    library: PartLibrary
): Promise<string> {
    const code = await build({
        root,
        configFile: false,
        logLevel: "warn",
        publicDir: false,
        ssr: { noExternal: true },
        build: {
            ssr: true,
            write: false,
            minify: true,
            rolldownOptions: {
                input: [
                    join(root, "skill/src/assembly/load.ts"),
                    join(root, "skill/src/assembly/part-file.ts")
                ],
                output: { entryFileNames: "[name].js" }
            }
        }
    });
    const hash = createHash("sha256");
    const texts = [code]
        .flat()
        .flatMap((each) => ("output" in each ? each.output : []))
        .map((file) => (file.type === "chunk" ? file.code : ""));
    for (const text of texts.sort()) hash.update(text);
    const kernel = dirname(
        createRequire(import.meta.url).resolve("brepkit-wasm")
    );
    hash.update(readFileSync(join(kernel, "brepkit_wasm_bg.wasm")));
    const { files, parts } = library;
    return hash
        .update(JSON.stringify({ files, parts }))
        .digest("hex")
        .slice(0, 16);
}

/** The parts most robots have. */
export function commonParts(library: PartLibrary): LibraryChoice[] {
    return Object.keys(library.parts).flatMap((id): LibraryChoice[] => {
        const [set] = id.split("/");
        const part = findPart(library, id);
        if (WHOLE_SETS.includes(set)) {
            return rowsOf(part).map((choices) => ({ part: id, choices }));
        }
        if (set !== SWERVES) return [];
        const optionsOf = (name: string) =>
            part.studio.inputs
                .filter((input) => input.id === name)
                .flatMap((input) => input.options.map((option) => option.id));
        const hands = optionsOf(HAND).map((hand) => ({ [HAND]: hand }));
        return (hands.length ? hands : [{}]).flatMap((hand) =>
            SWERVE_INPUTS.flatMap((name) =>
                optionsOf(name)
                    .filter((option) => option !== LEFT_OFF)
                    .map((option) => ({
                        part: id,
                        choices: {
                            ...hand,
                            [name]: option,
                            // Most teams steer and drive with one kind of motor
                            ...(name === "driveMotor" &&
                                optionsOf(STEER).includes(option) && {
                                    [STEER]: option
                                })
                        }
                    }))
            )
        );
    });
}

/** A part's key with all its choices, so that each is only made once. */
export function keyOf(
    library: PartLibrary,
    { part, choices }: LibraryChoice
): string {
    const { combination } = chosen(findPart(library, part), choices);
    return libraryKey(part, combination);
}

/** A part's two files, if it's slow enough to want them. */
export function filesOf(
    loader: Loader,
    kept: KeptParts,
    choice: LibraryChoice,
    key: string
): { measured: Uint8Array; drawn: Uint8Array } | undefined {
    if (!loader.modelOf(choice)) return undefined;
    const part = kept.get(drawnKey(key));
    if (!part || part.tookMs < SLOW_MS) return undefined;
    const { model, tookMs } = part;
    return { measured: writePart({ model, tookMs }), drawn: writePart(part) };
}
