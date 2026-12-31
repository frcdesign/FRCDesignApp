import { existsSync, readFileSync } from "node:fs";
import { PartsError } from "../library.ts";
import { answersFor, factsOf } from "./check-facts.ts";
import { check, knownOf } from "./checks.ts";
import type { Assembly } from "./load.ts";
import { runInSandbox, ScriptError } from "./sandbox.ts";

/** What a query can name, as a team's check is given. */
const GIVEN =
    "name, kind, units, poses, frameMm, parts, shafts, bearings, fasteners, runs, springs, joints, meshes, inPose, centerOfMass, hits, touching, canSlide, length, listed";
/** The most characters an answer can have, so that one doesn't fill what an agent can read. */
const MOST = 12_000;

/** What a query's JavaScript makes of an assembly. A part in the answer is its id. */
export function query(whole: Assembly, script: string): object {
    const body =
        script.endsWith(".js") && existsSync(script)
            ? readFileSync(script, "utf8")
            : script;
    const made = /\breturn\b/.test(body) ? `{\n${body}\n}` : `(\n${body}\n)`;
    const answer = run(whole, `({ ${GIVEN} }) => ${made}`);
    const size = JSON.stringify(answer).length;
    if (size <= MOST) return { answer };
    if (!Array.isArray(answer)) {
        throw new PartsError(
            `That answers with ${size} characters, and the most is ${MOST}. Ask for less, such as only names, or a count`
        );
    }
    let used = 0;
    const some = answer.filter(
        (each) => (used += JSON.stringify(each).length + 1) <= MOST
    );
    return { answer: some, shown: some.length, of: answer.length };
}

/** What a part is, and what's around it: what holds it, what it touches, and what it turns with. */
export function nearPart(whole: Assembly, name: string): object {
    return run(
        whole,
        NEAR.replace("NAME", () => JSON.stringify(name))
    ) as object;
}

function run(whole: Assembly, look: string): unknown {
    const known = knownOf(whole);
    const answers = answersFor(known);
    let answer: unknown;
    try {
        runInSandbox({
            path: "query",
            source: `const look = ${look};\nexport default { check: (given) => given.answer(look(given)) };`,
            code: `${whole.checks.setup}\nstart(module, JSON.parse(facts), {})`,
            given: { facts: JSON.stringify(factsOf(known)) },
            ask: (name, args) => {
                if (name !== "answer")
                    return answers[name](...(args as never[]));
                answer = rounded(args[0]);
                return undefined;
            }
        });
    } catch (error) {
        if (error instanceof ScriptError) throw new PartsError(error.message);
        throw error;
    }
    return answer;
}

function rounded(value: unknown): unknown {
    return JSON.parse(
        JSON.stringify(value, (_, each: unknown) =>
            typeof each === "number" ? Number(each.toFixed(3)) : each
        )
    );
}

const NEAR = `({ parts, fasteners, runs, meshes, joints, touching, length }) => {
    const name = NAME;
    const named = parts.filter((each) => each.id === name || each.entry === name);
    const found = named.length
        ? named
        : parts.filter((each) => each.id.toLowerCase().includes(name.toLowerCase()));
    if (!found.length) throw new Error("There's no part named " + name);
    if (found.length > 1 && !named.length) {
        return { called: found.slice(0, 40), of: found.length };
    }
    const part = found[0];
    const size = (box) => box[1].map((value, i) => value - box[0][i]);
    const touches = touching(part);
    const screws = fasteners.filter((each) => each.holds?.includes(part) || each.nuts?.includes(part));
    const byWhat = {};
    for (const screw of screws) {
        const others = screw.holds.filter((each) => each !== part);
        const key = others.map((each) => each.id).join(" + ") || "nothing else";
        (byWhat[key] ??= []).push(screw);
    }
    const held = new Set(screws.flatMap((each) => [each, ...each.holds, ...each.nuts]));
    const about = (each) => ({
        part: each,
        is: each.acts ?? each.fastener ?? each.shape ?? each.category
    });
    return {
        part,
        copies: named.length > 1 ? named.length : undefined,
        library: part.library,
        partNumber: part.partNumber,
        category: part.category,
        material: part.material,
        massGrams: part.massGrams,
        teeth: part.teeth,
        thickness: part.thicknessMm && length(part.thicknessMm),
        size: part.sizeMm.map((each) => length(each)),
        middle: part.middleMm.map((each) => length(each)),
        screwedTo: Object.entries(byWhat).map(([to, by]) => ({ to, by })),
        holds: part.holds?.length ? part.holds : undefined,
        nuts: part.nuts?.length ? part.nuts : undefined,
        seat: part.seat,
        alsoTouches: touches.filter((each) => !held.has(each)).map(about),
        meshes: meshes
            .filter((mesh) => mesh.parts.includes(part))
            .map((mesh) => ({ with: mesh.parts.filter((each) => each !== part), teeth: mesh.teeth })),
        runs: runs
            .filter((run) => [...run.around, ...run.fixedTo, run.tensioner].includes(part))
            .map((run) => ({ run: run.id, around: run.around })),
        movesWith: joints.filter((joint) => joint.carries?.includes(part)).map((joint) => joint.id)
    };
}`;

/** Only what a check finds about some parts. */
export function checkOn(assembly: Assembly, names: readonly string[]): object {
    const isOn = (part: string) =>
        names.some((name) => part === name || part.endsWith(`/${name}`));
    const { findings, guidance } = check(assembly);
    const about = (some: typeof findings) =>
        some.filter(({ parts }) => parts.some(isOn));
    return {
        findings: about(findings),
        guidance: about(guidance),
        others: findings.length + guidance.length
    };
}
