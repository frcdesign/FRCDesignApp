/** Which of an assembly's mechanisms are still block CAD, where only the layout is checked. */
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { AssemblyFile } from "./file.ts";
import type { Assembly } from "./load.ts";
import type { CheckId, Finding, Report } from "./report.ts";

export type Stage = NonNullable<AssemblyFile["stage"]>;

/** What decides whether a layout works. */
const IN_BLOCKS: ReadonlySet<string> = new Set<CheckId>([
    "accept",
    "balance",
    "battery-access",
    "bumper-gap",
    "check-script",
    "ground-clearance",
    "game-piece",
    "imported",
    "mass",
    "on-the-way",
    "outside-frame",
    "overlap",
    "piece-gap",
    "piece-path",
    "piece-squeeze",
    "reach",
    "size",
    "slide-overlap",
    "unused-travel",
    "stage",
    "starting-configuration"
]);

const FILE_END = ".assembly.json";

/** The stage of the assembly at a path: its own, or that of every assembly beside it that it's in. */
export function stageAt(
    path: string,
    { stage }: Pick<AssemblyFile, "stage">
): Stage {
    if (stage) return stage;
    const folder = dirname(path);
    const texts = readdirSync(folder)
        .filter((name) => name.endsWith(FILE_END) && name !== basename(path))
        .map((name) => {
            const file = join(folder, name);
            return { file, text: readFileSync(file, "utf-8") };
        });
    // Most folders have none, and an import's files are large
    if (!texts.some(({ text }) => /"stage"\s*:\s*"block"/.test(text))) {
        return "detailed";
    }
    const files = texts.flatMap(({ file, text }) => {
        const { stage, parts } = parsed(text);
        const inside = Object.values(parts ?? {}).flatMap((entry) =>
            entry?.assembly ? [resolve(folder, entry.assembly)] : []
        );
        return [{ file, stage, inside }];
    });
    const stageOf = (each: string, seen: readonly string[]): Stage => {
        const own = files.find(({ file }) => file === each)?.stage;
        if (own) return own;
        const around = files.filter(
            ({ file, inside }) => inside.includes(each) && !seen.includes(file)
        );
        return around.length &&
            around.every(
                ({ file }) => stageOf(file, [...seen, each]) === "block"
            )
            ? "block"
            : "detailed";
    };
    return stageOf(path, []);
}

/** What a file being written says so far. */
function parsed(text: string): {
    stage?: Stage;
    parts?: Record<string, { assembly?: string } | undefined>;
} {
    try {
        return (JSON.parse(text) ?? {}) as ReturnType<typeof parsed>;
    } catch {
        return {};
    }
}

/** Says what's still block CAD in an assembly. */
export class Stages {
    private readonly byId: Map<string, Stage>;

    constructor(private readonly assembly: Assembly) {
        this.byId = new Map([["", assembly.stage]]);
        const outerFirst = assembly.assemblies.toSorted(
            (a, b) => a.id.split("/").length - b.id.split("/").length
        );
        for (const { id, file } of outerFirst) {
            this.byId.set(id, file.stage ?? this.of(outside(id)));
        }
    }

    /** The stage of a part or an assembly. */
    of(id: string): Stage {
        return this.byId.get(id) ?? this.of(outside(id));
    }

    /** Whether a finding is about what's still block CAD, and can wait until it's designed. */
    isWaiting(
        { check, parts }: Finding,
        alsoInBlocks: ReadonlySet<string>
    ): boolean {
        if (IN_BLOCKS.has(check) || alsoInBlocks.has(check)) return false;
        return (parts.length ? parts : [""]).some(
            (id) => this.of(id) === "block"
        );
    }

    /** What a report says of it, where there's any. */
    get report(): Report["blockCad"] {
        const { stage } = this.assembly;
        const others = [...this.byId].flatMap(([id, own]) =>
            id && own !== stage && this.of(outside(id)) === stage ? [id] : []
        );
        if (stage === "detailed" && !others.length) return undefined;
        return { isWhole: stage === "block", others };
    }
}

/** What a part or an assembly is in: `""` for the top. */
function outside(id: string): string {
    return id.split("/").slice(0, -1).join("/");
}
