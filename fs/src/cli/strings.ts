/**
 * Each FeatureScript's strings file (`robotShaft.strings.txt`, beside `robotShaft.fs`): every string its features show,
 * to review their wording as a diff, but for part sets' messages (`Project.isPart`). `fs gen` writes them, and `fs check` reports one which is out of date.
 */

import { featureAnnotation, featurePrecondition, type Project } from "../lsp/project.ts";
import type { Module } from "../lsp/module.ts";
import { type DialogItem, FeatureReader, type FeatureStrings, type Message, pieceText, variants } from "../lsp/user-strings.ts";
import { basename, dirname, join } from "../util/path.ts";
import { parseStdErrors } from "./parse-std-errors.ts";

const SUFFIX = ".strings.txt";
const MAX_LINE = 120;

export interface StringsFile {
    module: Module;
    path: string;
    text: string;
    changed: boolean;
}

/** The strings files of the features `modules` declare. */
export function stringsFiles(project: Project, modules: Module[]): StringsFile[] {
    return project.snapshot(() => {
        const reader = new FeatureReader(project, stdMessages(project));
        return modules.flatMap((module) => {
            const features = module.path.endsWith(".local.fs")
                ? []
                : module.parsed.nodes.filter((node) => node.type === "FeatureDeclaration");
            const read = features.flatMap((feature) => {
                const annotation = featureAnnotation(module, feature);
                return annotation ? [reader.feature(module, feature, annotation, featurePrecondition(module, feature))] : [];
            });
            if (!read.length) return [];
            const path = module.path.slice(0, -".fs".length) + SUFFIX;
            const text = stringsText(module, project.isPart(module.path) ? read.map((each) => ({ ...each, messages: [] })) : read);
            const old = project.files.stat(path)?.isFile ? project.files.readText(path).replace(/\r\n?/g, "\n") : null;
            return [{ module, path, text, changed: text !== old }];
        });
    });
}

/**
 * The messages the writeups beside modules list (their tables whose first column is Message) which nothing in the module
 * shows, as when one's been reworded: each writeup's path, line and message.
 */
export function unknownWriteupMessages(project: Project, modules: Module[]): { path: string; line: number; message: string }[] {
    return project.snapshot(() => {
        const reader = new FeatureReader(project, stdMessages(project));
        return modules.flatMap((module) => {
            const path = module.path.slice(0, -".fs".length) + ".md";
            if (project.isPart(module.path) || !project.files.stat(path)?.isFile) return [];
            const writeup = project.files.readText(path);
            const listed = writeupMessages(writeup);
            if (!listed.length) return [];
            // Those its title names too: `# Linear stock (`linearStock.fs`, `cutStock.fs`)`
            const others = [...writeup.split("\n", 1)[0]!.matchAll(/`([\w.]+\.fs)`/g)]
                .map(([, name]) => project.module(join(dirname(module.path), name!)))
                .filter((other) => other !== null && other !== module) as Module[];
            const shown = [module, ...others].flatMap((each) => reader.messages(each));
            const texts = new Set(shown.flatMap(({ pieces }) => [pieceText(pieces), ...variants(pieces)]).map(comparable));
            return listed.filter(({ message }) => !texts.has(comparable(message))).map((each) => ({ path, ...each }));
        });
    });
}

/** Each message in a writeup's message tables: those sharing a row are separated by ` / `, and std's are named instead. */
function writeupMessages(text: string): { line: number; message: string }[] {
    let inTable = false;
    return text.split(/\r?\n/).flatMap((row, index) => {
        if (!row.startsWith("|")) inTable = false;
        else if (/^\| Message \|/.test(row)) inTable = true;
        else if (inTable && !/^\| -/.test(row)) {
            const cell = row.split(/(?<!\\)\|/)[1]!.trim();
            if (!/^(?:std's|`core\/)/.test(cell)) return cell.split(" / ").map((message) => ({ line: index + 1, message }));
        }
        return [];
    });
}

/** A message with whatever its values are called. */
function comparable(message: string): string {
    return message.replace(/`/g, "").replace(/<br>/g, " ").replace(/<[^<>]*>/g, "<>").replace(/\s+/g, " ").trim();
}

/** The strings files in the code folder besides `strings`, every feature's. */
export function orphanedStrings(project: Project, strings: StringsFile[]): string[] {
    const features = new Set(strings.map((each) => project.files.resolve(each.path)));
    return project.files.walk(project.codeDir, SUFFIX).filter((path) => !features.has(project.files.resolve(path)));
}

function stdMessages(project: Project): Map<string, string> {
    const path = project.stdDir && join(project.stdDir, "errorstringenum.gen.fs");
    return path && project.files.stat(path)?.isFile ? parseStdErrors(project.files.readText(path)) : new Map();
}

export function stringsText(module: Module, features: FeatureStrings[]): string {
    const lines = [`Generated from ${basename(module.path)} by \`fs gen\` -- DO NOT EDIT`];
    for (const feature of features) {
        lines.push("", feature.name, "=".repeat(feature.name.length));
        if (feature.description) lines.push(...feature.description.split(/<br>/).filter(Boolean));
        if (feature.template) lines.push(`Named in the feature list: ${feature.template}`);
        if (feature.dialog.length) lines.push("", "Dialog", ...dialogLines(feature.dialog, 1));
        // Its own file's first, then the shared ones it uses
        const files = [...new Set(feature.messages.map((message) => message.module))].sort((a, b) =>
            a === module ? -1 : b === module ? 1 : a.relative < b.relative ? -1 : 1
        );
        for (const file of files) {
            const messages = feature.messages.filter((message) => message.module === file).flatMap(messageLines);
            lines.push("", file === module ? "Messages" : `Messages from ${file.relative}`, ...new Set(messages));
        }
    }
    return lines.join("\n") + "\n";
}

function dialogLines(items: DialogItem[], depth: number): string[] {
    const indent = "    ".repeat(depth);
    return items.flatMap((item) => {
        const label = indent + (item.type === "group" ? `[${item.label}]` : item.label);
        const options = `: ${item.options.join(" | ")}`;
        // A line each for many options, so that adding one shows alone in a diff
        const long = label.length + options.length > MAX_LINE;
        return [
            label + (long ? ":" : item.options.length ? options : ""),
            ...(long ? item.options.map((option) => `${indent}    | ${option}`) : []),
            ...(item.description ? [`${indent}    "${item.description}"`] : []),
            ...(item.column ? [`${indent}    Column: ${item.column}`] : []),
            ...(item.item ? [`${indent}    Each item: ${item.item}`] : []),
            ...dialogLines(item.children, depth + 1)
        ];
    });
}

function messageLines(message: Message): string[] {
    return message.texts.map((text) => {
        const line = text.replace(/<br>|\n/g, " ").trim();
        return `    ${`${message.kind}:`.padEnd(9)}${line}${message.std ? "  (Onshape's)" : ""}`;
    });
}
