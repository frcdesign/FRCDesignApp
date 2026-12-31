import { z } from "zod";
import { answersFor, factsOf, type Known } from "./check-facts.ts";
import { type Guide, type GuideId, GUIDES } from "./guides.ts";
import type { Assembly } from "./load.ts";
import {
    CHECK_IDS,
    type CheckId,
    type CheckName,
    type Finding,
    titleOf
} from "./report.ts";
import { runInSandbox, ScriptError } from "./sandbox.ts";

/** The checks' own, which nobody can turn off: what they say is that others aren't working. */
const ALWAYS: readonly CheckId[] = ["accept", "check-script"];

/** What a script says of itself, beside its `check`. */
const about = z.strictObject({
    api: z.literal(1, {
        error: ({ input }) =>
            typeof input === "number" && input > 1
                ? "needs a newer version of this plugin"
                : "has to be 1"
    }),
    /** Why the team has it, which goes with everything it finds. */
    why: z.string().min(1).optional(),
    guide: z
        .union([
            z.enum(Object.keys(GUIDES) as GuideId[]),
            z.strictObject({
                title: z.string().min(1),
                points: z.array(z.string().min(1))
            })
        ])
        .optional(),
    /** The check of ours it's in place of. */
    replaces: z.string().optional(),
    /** Whether it's looked for in block CAD too. */
    inBlocks: z.boolean().optional()
});
type About = z.infer<typeof about>;

/** Everything but its parts, which are places in the list. */
const reported = z.strictObject({
    parts: z.array(z.number()),
    message: z.string().min(1),
    severity: z
        .enum(["error", "warning", "consideration"])
        .default("consideration"),
    fix: z.string().optional(),
    inFile: z.string().optional(),
    atMm: z.tuple([z.number(), z.number(), z.number()]).optional(),
    pose: z.string().optional()
});

/** A check that's a script, ready to run. */
interface Ready {
    check: CheckName;
    path: string;
    source: string;
    about: About;
    isOurs: boolean;
}

export interface Scripts {
    ready: Ready[];
    /** The checks of ours that a team turned off, or has its own in place of. */
    without: ReadonlySet<string>;
    /** What a team turned off, and why. */
    off: { check: CheckId; why: string }[];
    /** A team's own that go for block CAD too. */
    inBlocks: ReadonlySet<string>;
    /** A team's own checks' guides, which start with why the team has each. */
    guides: Map<string, Guide>;
    /** What's wrong with the scripts and settings themselves. */
    findings: Finding[];
}

/** An assembly's checks that are scripts: ours, and its team's. */
export function scriptsFor({ settings, checks }: Assembly): Scripts {
    const findings: Finding[] = [];
    const guides = new Map<string, Guide>();
    const off: Scripts["off"] = [];
    for (const [check, why] of Object.entries(settings.off)) {
        if (isOurs(check) && !ALWAYS.includes(check)) {
            off.push({ check, why });
            continue;
        }
        const instead =
            checks.retired[check] ??
            `Checks that can be: ${CHECK_IDS.filter((each) => !ALWAYS.includes(each)).join(", ")}`;
        findings.push({
            check: "check-script",
            severity: "warning",
            parts: [],
            message: `Your team turned off "${titleOf(check)}", which isn't a check that can be.`,
            inFile: `off in frcdesign.json lists ${check}. ${instead}`
        });
    }
    const team: Ready[] = [];
    for (const { name, path, source } of settings.scripts) {
        try {
            const about = aboutOf(source, path);
            if (!about.why)
                throw new ScriptError("why has to say why you have it");
            const { replaces } = about;
            if (replaces !== undefined && !isOurs(replaces)) {
                throw new ScriptError(
                    `replaces names ${replaces}, which isn't a check of ours. ${checks.retired[replaces] ?? ""}`.trim()
                );
            }
            const check = replaces ?? (`team/${name}` as const);
            team.push({ check, path, source, about, isOurs: false });
            const { guide } = about;
            const { title = titleOf(check), points = [] } =
                typeof guide === "string" ? GUIDES[guide] : (guide ?? {});
            guides.set(check, { title, points: [about.why, ...points] });
        } catch (error) {
            findings.push(broken(path, name, error));
        }
    }
    const without = new Set<string>([
        ...off.map(({ check }) => check),
        ...team.map(({ check }) => check)
    ]);
    const ours = Object.entries(checks.ours)
        .filter(([check]) => !without.has(check))
        .map(([check, source]): Ready => {
            const path = `${check}.js`;
            return {
                check: check as CheckId,
                path,
                source,
                about: aboutOf(source, path),
                isOurs: true
            };
        });
    const inBlocks = new Set(
        team.filter(({ about }) => about.inBlocks).map(({ check }) => check)
    );
    return {
        ready: [...ours, ...team],
        without,
        off,
        inBlocks,
        guides,
        findings
    };
}

/** What each script finds, and which don't work. */
export function runScripts(
    { ready }: Scripts,
    { checks }: Assembly,
    known: Known
): Finding[] {
    const facts = JSON.stringify(factsOf(known));
    const answers = answersFor(known);
    return ready.flatMap(({ check, path, source, about, isOurs }) => {
        const findings: Finding[] = [];
        const report = (value: unknown) => {
            const parsed = reported.safeParse(value);
            if (!parsed.success) throw new Error(problemOf(parsed.error));
            const { parts, pose, ...rest } = parsed.data;
            if (pose !== undefined && !known.assembly.poses.includes(pose)) {
                throw new Error(`There's no pose ${pose}`);
            }
            findings.push({
                check,
                ...rest,
                parts: parts.map((i) => known.worlds[i].part.id),
                ...(pose !== undefined && pose !== "start" && { pose }),
                ...(isOurs
                    ? { guide: about.guide as GuideId | undefined }
                    : { guide: check })
            });
        };
        try {
            const noted = runInSandbox({
                path,
                source,
                code: `${checks.setup}\nstart(module, JSON.parse(facts), JSON.parse(retired))`,
                given: { facts, retired: JSON.stringify(checks.retired) },
                ask: (name, args) => {
                    if (name === "report") return report(args[0]);
                    if (!Object.hasOwn(answers, name)) {
                        throw new Error(`There's no ${name}`);
                    }
                    return answers[name](...(args as never[]));
                }
            });
            const used = JSON.parse(noted) as string[];
            if (!used.length) return findings;
            const uses = used.map((each) => `${each}: ${checks.retired[each]}`);
            findings.push({
                check: "check-script",
                severity: "warning",
                parts: [],
                message: `Your team's check "${titleOf(check)}" needs an update.`,
                fix: "It still works, but something it uses is going away.",
                inFile: `${path} uses ${uses.join(". ")}`
            });
            return findings;
        } catch (error) {
            if (isOurs) throw error;
            return [broken(path, check, error)];
        }
    });
}

export function isOurs(check: string): check is CheckId {
    return (CHECK_IDS as readonly string[]).includes(check);
}

const abouts = new Map<string, About>();

function aboutOf(source: string, path: string): About {
    const known = abouts.get(source);
    if (known) return known;
    const said = runInSandbox({
        path,
        source,
        code: `(() => {
            const made = module.default;
            if (typeof made !== "object" || made === null) {
                throw new TypeError("It needs an export default, with api, why and check");
            }
            const { check, ...about } = made;
            if (typeof check !== "function") throw new TypeError("It needs a check function");
            return JSON.stringify(about);
        })()`
    });
    const parsed = about.safeParse(JSON.parse(said));
    if (!parsed.success) throw new ScriptError(problemOf(parsed.error));
    abouts.set(source, parsed.data);
    return parsed.data;
}

function problemOf({ issues }: z.ZodError): string {
    return issues
        .map(({ path, message }) =>
            [path.join("."), message].filter(Boolean).join(": ")
        )
        .join(". ");
}

function broken(path: string, name: string, error: unknown): Finding {
    if (!(error instanceof ScriptError)) throw error;
    const { line, message } = error;
    return {
        check: "check-script",
        severity: "warning",
        parts: [],
        message: `Your team's check "${titleOf(name)}" doesn't work.`,
        fix: "Nothing has looked for what it finds.",
        inFile: `${path}${line === undefined ? "" : ` line ${line}`}: ${message}`
    };
}
