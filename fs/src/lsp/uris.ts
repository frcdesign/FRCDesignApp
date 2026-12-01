/** Paths and `file:` URIs, as VS Code writes them (`file:///c%3A/Users/...`). */

/** The file a `file:` URI names, as a posix-style path; null for other schemes. */
export function uriToPath(uri: string): string | null {
    const match = /^file:\/\/([^/]*)(\/.*)?$/i.exec(uri);
    if (match === null) return null;
    let path = decodeURIComponent(match[2] ?? "/");
    // VS Code writes drive letters in lower case; resolved paths have them in upper case, even for missing files
    if (/^\/[A-Za-z]:/.test(path)) path = path[1]!.toUpperCase() + path.slice(2);
    if (match[1]) path = `//${match[1]}${path}`;
    return path;
}

export function pathToUri(path: string): string {
    path = path.replace(/\\/g, "/");
    const drive = /^([A-Za-z]):/.exec(path);
    if (drive) path = `/${drive[1]!.toLowerCase()}:${path.slice(2)}`;
    else if (!path.startsWith("/")) path = "/" + path;
    const encoded = path
        .split("/")
        .map((part) => encodeURIComponent(part).replace(/[!'()*]/g, (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase()))
        .join("/");
    return "file://" + encoded;
}
