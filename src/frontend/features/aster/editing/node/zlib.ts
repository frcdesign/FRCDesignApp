/** Stands in for `node:zlib` in the browser. */
import { gzipSync as gzip } from "fflate";

export function gzipSync(bytes: Uint8Array): Uint8Array {
    // Without a time, so that the same bytes have the same hash
    return gzip(bytes, { mtime: 0 });
}
