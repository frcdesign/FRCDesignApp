import { PartsError } from "../library.ts";
import { answersFor, factsOf } from "./check-facts.ts";
import { knownOf } from "./checks.ts";
import type { Assembly } from "./load.ts";
import { runInSandbox, ScriptError } from "./sandbox.ts";

/** What a query can name: what a team's check is given, but `report`, and `touching`. */
const GIVEN = [
    "name",
    "kind",
    "units",
    "poses",
    "frameMm",
    "standsOnMm",
    "parts",
    "shafts",
    "bearings",
    "fasteners",
    "runs",
    "springs",
    "joints",
    "meshes",
    "inPose",
    "centerOfMass",
    "hits",
    "touching",
    "canSlide",
    "length",
    "listed"
].join(", ");
/** The most letters in an answer, so that one doesn't fill what an agent can read. */
const MOST = 12_000;

export interface Queried {
    answer: unknown;
    /** How many of a list were left out. */
    notShown?: number;
}

/**
 * What JavaScript makes of an assembly: an expression, or a body with a `return`. It runs in the sandbox a team's checks
 * do, so the assembly is all it can reach. A part in the answer is its id.
 */
export function query(whole: Assembly, script: string): Queried {
    const known = knownOf(whole);
    const answers = answersFor(known);
    const run = (made: string) =>
        runInSandbox({
            path: "query",
            source: `export default { check: ({ ${GIVEN} }) => ${made} };`,
            code: `${whole.checks.setup}\nstart(module, JSON.parse(facts), {}, true)`,
            given: { facts: JSON.stringify(factsOf(known)) },
            ask: (name, args) => {
                if (!Object.hasOwn(answers, name)) {
                    throw new Error(`There's no ${name}`);
                }
                return answers[name](...(args as never[]));
            }
        });
    try {
        return shortEnough(rounded(runEither(script, run)));
    } catch (error) {
        if (error instanceof ScriptError) throw new PartsError(error.message);
        throw error;
    }
}

/** Runs it as an expression, or as a body where it isn't one. */
function runEither(script: string, run: (made: string) => string): string {
    // On its own lines, since it can end with a comment
    try {
        return run(`(\n${script}\n)`);
    } catch (error) {
        const isBody =
            error instanceof ScriptError &&
            error.message.startsWith("SyntaxError");
        if (!isBody) throw error;
        return run(`{\n${script}\n}`);
    }
}

function shortEnough(answer: unknown): Queried {
    const size = JSON.stringify(answer).length;
    if (size <= MOST) return { answer };
    if (!Array.isArray(answer)) {
        throw new PartsError(
            `That answers with ${size} letters, and the most is ${MOST}. Ask for less, such as only names, or a count`
        );
    }
    let used = 2;
    const end = answer.findIndex(
        (each) => (used += JSON.stringify(each).length + 1) > MOST
    );
    return { answer: answer.slice(0, end), notShown: answer.length - end };
}

function rounded(json: string): unknown {
    return JSON.parse(json, (_, each: unknown) =>
        typeof each === "number" ? Number(each.toFixed(3)) : each
    );
}
