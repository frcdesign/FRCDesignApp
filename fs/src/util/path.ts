/**
 * Posix-style path helpers. Paths are strings with forward slashes everywhere (Windows paths become
 * `C:/Users/...`), so the same code runs in Node, a Worker, and the browser.
 */

export function toPosix(path: string): string {
    return path.replace(/\\/g, "/");
}

/** Collapses `.`, `..`, and repeated slashes, keeping a leading `/` or drive (`C:/`). */
export function normalize(path: string): string {
    path = toPosix(path);
    const match = /^([A-Za-z]:)?(\/)?/.exec(path)!;
    const root = (match[1] ?? "") + (match[2] ?? "");
    const parts: string[] = [];
    for (const part of path.slice(match[0].length).split("/")) {
        if (part === "" || part === ".") continue;
        if (part === "..") {
            if (parts.length && parts[parts.length - 1] !== "..") parts.pop();
            else if (!root) parts.push("..");
            continue;
        }
        parts.push(part);
    }
    const joined = root + parts.join("/");
    return joined || ".";
}

export function isAbsolute(path: string): boolean {
    return /^([A-Za-z]:)?\//.test(toPosix(path));
}

export function join(...parts: string[]): string {
    let result = "";
    for (const part of parts) {
        if (!part) continue;
        if (isAbsolute(part) || !result) result = toPosix(part);
        else result = result.replace(/\/+$/, "") + "/" + toPosix(part);
    }
    return normalize(result || ".");
}

export function basename(path: string): string {
    const normalized = toPosix(path).replace(/\/+$/, "");
    return normalized.slice(normalized.lastIndexOf("/") + 1);
}

export function dirname(path: string): string {
    const normalized = normalize(path);
    const index = normalized.lastIndexOf("/");
    if (index < 0) return ".";
    if (index === 0) return "/";
    if (/^[A-Za-z]:$/.test(normalized.slice(0, index))) return normalized.slice(0, index + 1);
    return normalized.slice(0, index);
}

/** The file's extension with its dot (`.fs`), as Python's `suffix`. */
export function extname(path: string): string {
    const name = basename(path);
    const index = name.lastIndexOf(".");
    return index > 0 ? name.slice(index) : "";
}

/** The file's name without its last extension, as Python's `stem`. */
export function stem(path: string): string {
    const name = basename(path);
    const index = name.lastIndexOf(".");
    return index > 0 ? name.slice(0, index) : name;
}

export function withSuffix(path: string, suffix: string): string {
    const name = basename(path);
    const index = name.lastIndexOf(".");
    const base = index > 0 ? name.slice(0, index) : name;
    const dir = toPosix(path).slice(0, toPosix(path).length - name.length);
    return dir + base + suffix;
}

/** Whether `parent` strictly contains `path`. Both should be normalized. */
export function isInside(parent: string, path: string): boolean {
    const prefix = parent.endsWith("/") ? parent : parent + "/";
    return path !== parent && path.startsWith(prefix);
}

/** The path relative to `from`, as Python's `relative_to` (it must be inside or equal). */
export function relativeTo(path: string, from: string): string {
    path = normalize(path);
    from = normalize(from);
    if (path === from) return ".";
    if (!isInside(from, path)) throw new Error(`${path} is not in the subpath of ${from}`);
    return path.slice(from.endsWith("/") ? from.length : from.length + 1);
}

/** A relative path from `from` to `to`, allowing `..`, as Node's `path.relative`. */
export function relative(from: string, to: string): string {
    const a = normalize(from).split("/").filter(Boolean);
    const b = normalize(to).split("/").filter(Boolean);
    let common = 0;
    while (common < a.length && common < b.length && a[common] === b[common]) common++;
    return [...a.slice(common).map(() => ".."), ...b.slice(common)].join("/");
}

export function parts(path: string): string[] {
    return normalize(path).split("/").filter(Boolean);
}

/** Compares paths as Python compares PurePosixPaths: part by part. */
export function comparePaths(a: string, b: string): number {
    const x = parts(a);
    const y = parts(b);
    const length = Math.min(x.length, y.length);
    for (let i = 0; i < length; i++) {
        if (x[i]! < y[i]!) return -1;
        if (x[i]! > y[i]!) return 1;
    }
    return x.length - y.length;
}

/** Python's `PurePath.match`-style glob of a file name (`*.fs`). */
export function matchName(name: string, pattern: string): boolean {
    const regex = new RegExp(
        "^" +
            pattern
                .split("")
                .map((char) =>
                    char === "*" ? "[^/]*" : char === "?" ? "[^/]" : char.replace(/[.+^${}()|[\]\\]/g, "\\$&")
                )
                .join("") +
            "$"
    );
    return regex.test(name);
}
