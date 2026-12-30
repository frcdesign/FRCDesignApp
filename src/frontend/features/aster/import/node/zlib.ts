import { gzipSync as gzip } from "fflate";

export function gzipSync(content: string | Uint8Array): Uint8Array {
    return gzip(
        typeof content === "string"
            ? new TextEncoder().encode(content)
            : content
    );
}
