/** `Files` on Node's file system. */

import * as fs from "node:fs";
import * as nodePath from "node:path";
import type { FileStat, Files } from "./files.ts";
import { toPosix } from "./path.ts";

export class NodeFiles implements Files {
    resolve(path: string): string {
        const absolute = nodePath.resolve(path);
        try {
            return toPosix(fs.realpathSync.native(absolute));
        } catch {
            return toPosix(absolute);
        }
    }

    stat(path: string): FileStat | null {
        try {
            const stat = fs.statSync(path, { bigint: true });
            return {
                key: `${stat.mtimeNs}:${stat.size}`,
                isFile: stat.isFile(),
                isDirectory: stat.isDirectory()
            };
        } catch {
            return null;
        }
    }

    readText(path: string): string {
        return new TextDecoder("utf-8", { fatal: false }).decode(fs.readFileSync(path));
    }

    readPng(path: string): Uint8Array {
        return new Uint8Array(fs.readFileSync(path));
    }

    walk(dir: string, suffix: string): string[] {
        const found: string[] = [];
        const visit = (current: string): void => {
            let entries: fs.Dirent[];
            try {
                entries = fs.readdirSync(current, { withFileTypes: true });
            } catch {
                return;
            }
            for (const entry of entries) {
                const path = `${current}/${entry.name}`;
                if (entry.isDirectory()) visit(path);
                else if (entry.name.endsWith(suffix)) {
                    if (entry.isFile() || this.stat(path)?.isFile) found.push(toPosix(path));
                }
            }
        };
        visit(toPosix(nodePath.resolve(dir)));
        return found;
    }
}

export const nodeFiles = new NodeFiles();
