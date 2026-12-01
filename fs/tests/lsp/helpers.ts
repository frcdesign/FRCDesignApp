import * as fs from "node:fs";
import * as os from "node:os";
import * as nodePath from "node:path";
import { fileURLToPath } from "node:url";
import { toPosix } from "../../src/util/path.ts";

export const REPO_ROOT = toPosix(nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), "../../.."));
export const STD = `${REPO_ROOT}/fs/std`;
export const FIXTURES = `${REPO_ROOT}/fs/tests/lsp/fixtures`;

/** Python's `textwrap.dedent`. */
export function dedent(text: string): string {
    const lines = text.split("\n");
    let margin: string | null = null;
    for (const line of lines) {
        if (!line.trim()) continue;
        const indent = /^[ \t]*/.exec(line)![0];
        if (margin === null || !indent.startsWith(margin)) {
            margin = margin === null ? indent : commonPrefix(margin, indent);
        }
    }
    return lines.map((line) => (line.trim() ? line.slice(margin?.length ?? 0) : line.replace(/^[ \t]+$/, ""))).join("\n");
}

function commonPrefix(a: string, b: string): string {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return a.slice(0, i);
}

/** A new empty directory, as pytest's `tmp_path`. */
export function tmpPath(): string {
    return toPosix(fs.realpathSync.native(fs.mkdtempSync(nodePath.join(os.tmpdir(), "fs-lsp-"))));
}

/** Writes a file, making its folder, with `\n` line endings. */
export function writeText(path: string, text: string): void {
    fs.mkdirSync(nodePath.dirname(path), { recursive: true });
    fs.writeFileSync(path, text, "utf-8");
}

export const BACKEND_CONFIG =
    'documents.backend = { role = "backend", url = "https://cad.onshape.com/documents/d/w/w" }\n';
