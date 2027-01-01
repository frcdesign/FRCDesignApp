/** The example robots as they were last built, used again while all they were made from is the same. */
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    writeFileSync
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { build } from "vite";
import type { DesignExample } from "../src/backend/features/aster/contract.ts";
import type { LibraryChoice } from "./aster-parts.ts";

export interface Built {
    example: DesignExample;
    /** The library's parts in it. */
    parts: LibraryChoice[];
    /** The files it's drawn from, by their hashes. */
    files: string[];
    /** Every file it was read from. */
    sources: string[];
}

const hashOf = (...texts: (string | Uint8Array)[]) => {
    const hash = createHash("sha256");
    for (const text of texts) hash.update(text).update("\0");
    return hash.digest("hex").slice(0, 16);
};

/** A hash of all the code that what's exported here runs, and its kernel. Nothing else in the same modules counts. */
export async function hashOfCode(root: string, code: string): Promise<string> {
    const ENTRY = "\0entry";
    const built = await build({
        root,
        configFile: false,
        logLevel: "warn",
        publicDir: false,
        ssr: { noExternal: true },
        plugins: [
            {
                name: "entry",
                enforce: "pre",
                resolveId: (id, from) =>
                    id === ENTRY
                        ? ENTRY
                        : from === ENTRY
                          ? join(root, id)
                          : undefined,
                load: (id) => (id === ENTRY ? code : undefined)
            }
        ],
        build: {
            ssr: true,
            write: false,
            minify: true,
            rolldownOptions: {
                input: { entry: ENTRY },
                output: { entryFileNames: "[name].js" }
            }
        }
    });
    const texts = [built]
        .flat()
        .flatMap((each) => ("output" in each ? each.output : []))
        .map((file) => (file.type === "chunk" ? file.code : ""));
    const kernel = dirname(
        createRequire(import.meta.url).resolve("brepkit-wasm")
    );
    return hashOf(
        ...texts.sort(),
        readFileSync(join(kernel, "brepkit_wasm_bg.wasm"))
    );
}

/** What `files` hold, wherever the checkout is. */
function hashOfFiles(root: string, files: string[]): string {
    return hashOf(
        ...[...new Set(files)]
            .sort()
            .flatMap((file) => [
                relative(root, file),
                existsSync(file) ? readFileSync(file) : ""
            ])
    );
}

const filesIn = (folder: string) =>
    readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((each) => each.isFile())
        .map((each) => join(each.parentPath, each.name));

/** This build's, then those of staging's last, which CI puts beside them. */
export const KEPT_IN = [".aster-robots", ".aster-robots-staging"] as const;

/** What was made of robots, by what it was made with. Any of it can be lost. */
export class KeptRobots<Made extends { sources: string[] }> {
    constructor(
        private readonly root: string,
        /** What they're kept as: `drawn`, say. */
        private readonly kind: string,
        /** That each file it's made from is there. */
        private readonly isWhole: (made: Made) => boolean = () => true
    ) {}

    /** `madeWith` is everything but its files that decides what comes out. */
    get(id: string, file: string, madeWith: string): Made | undefined {
        for (const folder of KEPT_IN) {
            try {
                const text = readFileSync(this.fileOf(id, folder), "utf8");
                const { key, made } = JSON.parse(text) as {
                    key: string;
                    made: Made;
                };
                if (key !== this.keyOf(file, madeWith, made.sources)) continue;
                if (!this.isWhole(made)) continue;
                this.write(id, text);
                return made;
            } catch {
                continue;
            }
        }
    }

    set(id: string, file: string, madeWith: string, made: Made): void {
        const sources = made.sources.map((each) => relative(this.root, each));
        const key = this.keyOf(file, madeWith, sources);
        this.write(id, JSON.stringify({ key, made: { ...made, sources } }));
    }

    private write(id: string, text: string): void {
        const path = this.fileOf(id, KEPT_IN[0]);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, text);
    }

    /** Its folder counts whole, as settings and scripts can be added to it, and so does what it read outside that. */
    private keyOf(file: string, madeWith: string, sources: string[]): string {
        const folder = dirname(join(this.root, file));
        return hashOf(
            file,
            madeWith,
            hashOfFiles(this.root, [
                ...filesIn(folder),
                ...sources.map((each) => join(this.root, each))
            ])
        );
    }

    private fileOf(id: string, folder: string): string {
        return join(this.root, folder, this.kind, `${id}.json`);
    }
}
