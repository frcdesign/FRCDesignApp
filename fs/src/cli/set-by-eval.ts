/** "Set By" functions (set-by.ts), run with the evaluator. Runs anywhere the evaluator does: no Node imports. */

import { Evaluator } from "../eval/index.ts";
import { type Entry, FSMap, keyOf, type Value } from "../eval/values.ts";
import type { Files } from "../util/files.ts";
import { dirname } from "../util/path.ts";
import type { PyMap } from "../util/py-values.ts";
import { loadConfig } from "./config.ts";
import { NeedKey, NeedLevel, type SetByLoader, type SetByRuntime } from "./set-by.ts";

/** A map's entries (see `FSMap`), which throw `need(key)` for a key in `open` (not chosen yet) when it's read. */
class Reads extends Map<string, Entry> {
    constructor(
        entries: Iterable<readonly [string, Entry]>,
        public open: ReadonlySet<string>,
        public need: (key: string) => Error
    ) {
        super(entries);
    }

    copied(): Reads {
        return new Reads(this, this.open, this.need);
    }

    private check(key: string): void {
        if (this.open?.has(key) && !super.has(key)) throw this.need(key.slice(1));
    }

    override get(key: string): Entry | undefined {
        this.check(key);
        return super.get(key);
    }

    override has(key: string): boolean {
        this.check(key);
        return super.has(key);
    }
}

// An evaluator for each repo (by its code folder), with the stat keys of the files it's loaded, to reuse while they're
// unchanged: loading std takes a second or two, and the preview renders on every change
const evaluators = new WeakMap<Files, Map<string, [Evaluator, Map<string, string>]>>();

function statKey(files: Files, path: string): string {
    return files.stat(path)?.key ?? "";
}

/** An evaluator for the repo `path` is in, reused if no file it's loaded has changed. */
function evaluatorFor(files: Files, path: string): [Evaluator, Map<string, string>] {
    let cache = evaluators.get(files);
    if (!cache) {
        cache = new Map();
        evaluators.set(files, cache);
    }
    const codeDir = loadConfig(files, dirname(path)).codeDir;
    const cached = cache.get(codeDir);
    if (cached && [...cached[1]].every(([loaded, key]) => statKey(files, loaded) === key)) return cached;
    const fresh: [Evaluator, Map<string, string>] = [new Evaluator(files, dirname(path)), new Map()];
    cache.set(codeDir, fresh);
    return fresh;
}

/** Runs a feature's "Set By" functions with the evaluator, reading the repo's files from `files`. */
export function evaluatorSetBy(files: Files): SetByLoader {
    return (path: string): SetByRuntime => {
        const [evaluator, times] = evaluatorFor(files, path);
        const module = evaluator.module(files.resolve(path));
        for (const loaded of evaluator.interpreter.modules.keys()) {
            if (!times.has(loaded)) times.set(loaded, statKey(files, loaded));
        }
        let pathType: FSMap["tag"];
        return {
            enumValue: (type, value) => evaluator.eval(`${type}.${value}`, module),
            lookupPath: (levels: PyMap) => evaluator.eval("path as LookupTablePath", module, { path: new Map(levels.items()) }),
            partialPath(key, levels, open) {
                pathType ??= (evaluator.eval("{} as LookupTablePath", module) as FSMap).tag;
                const entries: [string, Entry][] = levels.items().map(([level, choice]) => [keyOf(level as Value), [level as Value, choice as Value]]);
                return new FSMap(new Reads(entries, new Set([...open].map((level) => keyOf(level))), () => new NeedLevel(key)), pathType);
            },
            run(fn, chosen, open) {
                const entries: [string, Entry][] = [];
                for (const [key, value] of chosen) if (value !== undefined) entries.push([keyOf(key), [key, value as Value]]);
                const definition = new FSMap(new Reads(entries, new Set([...open].map((key) => keyOf(key))), (key) => new NeedKey(key)));
                return evaluator.eval(`${fn}(definition)`, module, { definition });
            }
        };
    };
}
