import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { z } from "zod";
import { PartsError } from "../library.ts";

/** What a team keeps the same across its assemblies, in its project's folder. */
export const SETTINGS_FILE = "frcdesign.json";
/** Beside it, the folder of the checks a team wrote. */
export const CHECKS_FOLDER = "checks";

/** Ways of making a part that a team uses only if it says so. */
const PROCESSES = ["pocketed", "billet", "lathe"] as const;
export type Process = (typeof PROCESSES)[number];

const settings = z.strictObject({
    format: z.literal(1),
    allow: z.array(z.enum(PROCESSES)).default([]),
    prefer: z.enum(["WCP", "REV"]).optional(),
    threadDepthIn: z.number().positive().optional(),
    off: z.record(z.string(), z.string().min(1, "Say why it's off")).default({})
});

/** A check a team wrote. */
export interface TeamScript {
    name: string;
    /** From the settings' folder. */
    path: string;
    file: string;
    source: string;
}

export interface Settings {
    /** The file, if there is one. */
    path?: string;
    allow: Process[];
    /** Whose parts a team mostly builds with. Searches list theirs first, and leave nobody's out. */
    prefer?: "WCP" | "REV";
    /** How deep its screws go into threads, in inches, where a screw doesn't say. */
    threadDepthIn?: number;
    /** Why the team turned off each check it did. */
    off: Record<string, string>;
    scripts: TeamScript[];
}

/** The nearest settings above a folder, looking no further than its repository. */
export function readSettings(folder: string): Settings {
    const path = join(folder, SETTINGS_FILE);
    if (existsSync(path)) {
        let json: unknown;
        try {
            json = JSON.parse(readFileSync(path, "utf-8"));
        } catch (error) {
            throw new PartsError(
                `${path} isn't JSON: ${(error as Error).message}`
            );
        }
        const parsed = settings.safeParse(json);
        if (parsed.success) {
            return { path, ...parsed.data, scripts: scriptsIn(folder) };
        }
        const issues = parsed.error.issues.map(
            (issue) =>
                `  ${issue.path.join(".") || "the file"}: ${issue.message}`
        );
        throw new PartsError(`${path} isn't valid:\n${issues.join("\n")}`);
    }
    const above = dirname(folder);
    return above === folder || existsSync(join(folder, ".git"))
        ? { allow: [], off: {}, scripts: [] }
        : readSettings(above);
}

function scriptsIn(folder: string): TeamScript[] {
    const checks = join(folder, CHECKS_FOLDER);
    if (!existsSync(checks)) return [];
    return readdirSync(checks)
        .filter((each) => /\.[cm]?[jt]s$/.test(each))
        .sort()
        .map((each) => {
            const name = basename(each, ".js");
            const file = join(checks, each);
            if (
                extname(each) !== ".js" ||
                !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)
            ) {
                throw new PartsError(
                    `Rename ${file} as lowercase words with hyphens and .js, such as long-chain.js`
                );
            }
            return {
                name,
                path: `${CHECKS_FOLDER}/${each}`,
                file,
                source: readFileSync(file, "utf-8")
            };
        });
}
