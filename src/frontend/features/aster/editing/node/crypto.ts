/** Stands in for `node:crypto` in the browser, whose own hashing can't be done at once. */
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

export function createHash(name: string) {
    if (name !== "sha256") throw new Error(`No ${name} in the browser`);
    const hash = sha256.create();
    const chain = {
        update: (data: string | Uint8Array) => {
            hash.update(typeof data === "string" ? utf8ToBytes(data) : data);
            return chain;
        },
        digest: (encoding: "hex") => {
            if (encoding !== "hex") throw new Error("Only hex here");
            return bytesToHex(hash.digest());
        }
    };
    return chain;
}
