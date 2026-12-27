import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";
import { PartsError } from "../library.ts";

/** What a team keeps the same across its assemblies, in its project's folder. */
const NAME = "frcdesign.json";

/** Ways of making a part that a team uses only if it says so. */
const PROCESSES = ["pocketed", "billet", "lathe"] as const;
export type Process = (typeof PROCESSES)[number];

const settings = z.strictObject({
    format: z.literal(1),
    allow: z.array(z.enum(PROCESSES)).default([]),
    prefer: z.enum(["WCP", "REV"]).optional()
});

export interface Settings {
    /** The file, if there is one. */
    path?: string;
    allow: Process[];
    /** Whose parts a team mostly builds with. Searches list theirs first, and leave nobody's out. */
    prefer?: "WCP" | "REV";
}

/** The nearest settings above a folder, looking no further than its repository. */
export function readSettings(folder: string): Settings {
    const path = join(folder, NAME);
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
            const { allow, prefer } = parsed.data;
            return { path, allow, prefer };
        }
        const issues = parsed.error.issues.map(
            (issue) =>
                `  ${issue.path.join(".") || "the file"}: ${issue.message}`
        );
        throw new PartsError(`${path} isn't valid:\n${issues.join("\n")}`);
    }
    const above = dirname(folder);
    return above === folder || existsSync(join(folder, ".git"))
        ? { allow: [] }
        : readSettings(above);
}
