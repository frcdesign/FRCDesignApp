import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { type CheckScripts, PartsError } from "../library.ts";
import { CHECK_IDS, type CheckId } from "./report.ts";
import { isOurs } from "./scripts.ts";
import { CHECKS_FOLDER, readSettings, SETTINGS_FILE } from "./settings.ts";

interface CheckList {
    ours: { check: CheckId; canCopy: boolean; off?: string }[];
    /** The team's own, by file. */
    team: string[];
}

/** The checks that run on what's in a folder. */
export function listChecks(checks: CheckScripts, folder: string): CheckList {
    const { off, scripts } = readSettings(resolve(folder));
    return {
        ours: CHECK_IDS.map((check) => ({
            check,
            canCopy: Object.hasOwn(checks.ours, check),
            off: off[check]
        })),
        team: scripts.map(({ file }) => file)
    };
}

/** Puts a check of ours in a team's folder, in place of ours, for them to change. */
export function copyCheck(
    checks: CheckScripts,
    folder: string,
    { check, why }: { check: string; why: string | undefined }
): { file: string; replaces: string } {
    if (!isOurs(check)) {
        throw new PartsError(`There's no check ${check}. See assembly checks`);
    }
    if (!Object.hasOwn(checks.ours, check)) {
        throw new PartsError(
            `${check} can't be copied yet. Those that can be: ${Object.keys(checks.ours).join(", ")}. Turn it off in ${SETTINGS_FILE}, and write your own`
        );
    }
    if (!why) {
        throw new PartsError("Say with --note why the team is changing it");
    }
    const { path } = readSettings(resolve(folder));
    const home = path ? dirname(path) : resolve(folder);
    const file = join(home, CHECKS_FOLDER, `${check}.js`);
    if (existsSync(file)) throw new PartsError(`${file} is there already`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(
        file,
        checks.ours[check].replace(
            /^( *)api: 1,$/m,
            (line, indent: string) =>
                `${line}\n${indent}replaces: ${JSON.stringify(check)},\n${indent}why: ${JSON.stringify(why)},`
        )
    );
    if (!path) {
        writeFileSync(join(home, SETTINGS_FILE), '{ "format": 1 }\n');
    }
    return { file, replaces: check };
}
