/** As much of Node's `path` as the plugin's code uses in a browser, where every path starts at `/`. */
export const sep = "/";

export function resolve(...parts: string[]): string {
    const names: string[] = [];
    for (const part of parts) {
        if (part.startsWith("/")) names.length = 0;
        for (const name of part.split("/")) {
            if (name === "..") names.pop();
            else if (name && name !== ".") names.push(name);
        }
    }
    return `/${names.join("/")}`;
}

export function join(...parts: string[]): string {
    const path = resolve(...parts.map((part) => part.replace(/^\/+/, "")));
    return parts[0].startsWith("/") ? path : path.slice(1);
}

export function dirname(path: string): string {
    return path.slice(0, path.lastIndexOf("/")) || "/";
}

export function basename(path: string, end = ""): string {
    const name = path.slice(path.lastIndexOf("/") + 1);
    return end && name.endsWith(end) ? name.slice(0, -end.length) : name;
}

export function extname(path: string): string {
    return /[^/](\.[^./]*)$/.exec(path)?.[1] ?? "";
}

export function relative(from: string, to: string): string {
    const [a, b] = [from, to].map((path) =>
        resolve(path).split("/").filter(Boolean)
    );
    let same = 0;
    while (same < a.length && a[same] === b[same]) same++;
    return [...a.slice(same).map(() => ".."), ...b.slice(same)].join("/");
}

export function parse(): { root: string } {
    return { root: "/" };
}
