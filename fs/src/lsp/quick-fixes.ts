/**
 * Fixes for `fs check`'s problems which have one right answer: the language server offers them as quick fixes, and
 * `fs check --fix` applies them.
 *
 * - An annotation key Onshape doesn't know, or a click editing logic checks for which isn't a button, with a close
 *   match ("annotation-key", "button"): the match.
 * - An import nothing is used from ("unused-import"): deleted.
 * - A name nothing declares ("undefined") which one file in the project exports: an import of that file, by its path.
 * - Editing logic which doesn't set a "Set By" parameter ("set-by-missing"): the statement setting it, first in its body.
 */

import type { Module, Problem, Project } from "./project.ts";
import { basename } from "../util/path.ts";

const SUGGESTION = /Did you mean "([^"]+)"\?/;

export type Edit = [start: number, end: number, text: string];

export class Fix {
    constructor(
        public title: string,
        public problem: Problem,
        /** Replacements in the module's source */
        public edits: Edit[]
    ) {}
}

export function quickFixes(project: Project, module: Module, problems: Problem[]): Fix[] {
    const fixes: Fix[] = [];
    const source = module.parsed.source;
    for (const problem of problems) {
        const match = SUGGESTION.exec(problem.message);
        if ((problem.code === "annotation-key" || problem.code === "button") && match) {
            fixes.push(new Fix(`Change to "${match[1]}"`, problem, [[problem.start, problem.end, `"${match[1]}"`]]));
        } else if (problem.code === "unused-import") {
            let end = problem.end;
            if (source.slice(end, end + 1) === ";") end += 1;
            // The rest of its line, if nothing else is on it
            const rest = /^[ \t]*(?:\/\/[^\n]*)?\n/.exec(source.slice(end));
            let start = source.lastIndexOf("\n", problem.start - 1) + 1;
            if (problem.start === 0) start = 0;
            if (rest && !source.slice(start, problem.start).trim()) end += rest[0].length;
            else start = problem.start;
            fixes.push(new Fix("Remove the unused import", problem, [[start, end, ""]]));
        } else if (problem.code === "undefined") {
            const name = source.slice(problem.start, problem.end);
            const exporters = exportersOf(project, module, name);
            if (exporters.length === 1) {
                fixes.push(new Fix(`Import ${exporters[0]}`, problem, [importEdit(module, exporters[0]!)]));
            }
        } else if (problem.code === "set-by-missing") {
            const insertion = project.setByInsertion(module, problem);
            if (insertion) {
                const [at, text] = insertion;
                fixes.push(new Fix(`Add ${text.trim()}`, problem, [[at, at, text]]));
            }
        }
    }
    return fixes;
}

/** The code folder paths of the project's files (other than module, and local ones) which export name. */
function exportersOf(project: Project, module: Module, name: string): string[] {
    const found: string[] = [];
    for (const other of project.modules()) {
        if (other.path === module.path || other.relative.startsWith("onshape/") || basename(other.path).includes(".local.")) {
            continue;
        }
        if (other.exports.get(name)?.length) found.push(other.relative);
    }
    return found;
}

/** An import of a file by its path, on the line after the module's last import (or its FeatureScript line). */
function importEdit(module: Module, relative: string): Edit {
    const source = module.parsed.source;
    const text = `import(path : "${relative}", version : "");\n`;
    if (!module.imports.length) {
        const header = /^\s*FeatureScript\s+\d+\s*;[^\n]*\n?/.exec(source);
        const after = header ? header[0].length : 0;
        return [after, after, text];
    }
    const last = Math.max(...module.imports.map((imported) => imported.end));
    // The start of the next line, so it doesn't overlap removing that import
    const newline = source.indexOf("\n", last);
    const after = newline === -1 ? source.length : newline + 1;
    return [after, after, text];
}

/** Source with fixes applied (skipping any which overlap one applied already), and how many were. */
export function applyFixes(source: string, fixes: Fix[]): [string, number] {
    const applied: Edit[] = [];
    let count = 0;
    const same = (a: Edit, b: Edit): boolean => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    for (const fix of fixes) {
        // The same fix for another problem, like a second use of an undefined name
        if (fix.edits.every((edit) => applied.some((other) => same(edit, other)))) continue;
        if (
            fix.edits.every(([start, end]) =>
                applied.every(([otherStart, otherEnd]) => end <= otherStart || start >= otherEnd)
            )
        ) {
            applied.push(...fix.edits);
            count++;
        }
    }
    // Stable, as Python's sorted(reverse=True) keeps equal starts in order
    const ordered = applied.map((edit, index) => ({ edit, index }));
    ordered.sort((a, b) => b.edit[0] - a.edit[0] || a.index - b.index);
    for (const { edit } of ordered) source = source.slice(0, edit[0]) + edit[2] + source.slice(edit[1]);
    return [source, count];
}
