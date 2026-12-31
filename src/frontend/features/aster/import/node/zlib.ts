import { gunzipSync as gunzip, gzipSync as gzip } from "fflate";

export function gzipSync(content: string | Uint8Array): Uint8Array {
    return gzip(
        typeof content === "string"
            ? new TextEncoder().encode(content)
            : content,
        // As Node's, so the same content is always the same file
        { mtime: 0 }
    );
}

export function gunzipSync(content: Uint8Array): Uint8Array {
    return gunzip(content);
}
