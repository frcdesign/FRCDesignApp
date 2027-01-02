/** `RELEASE_TOKEN`, which `fs` and CI send what they did with. */
import { HttpStatus } from "http-status-ts";
import { forbiddenError, handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";

/** Unset, the environment takes nothing from `fs`. */
export async function checkReleaseToken(c: AppContext): Promise<void> {
    const token = c.env.RELEASE_TOKEN;
    if (!token) {
        throw handledError(
            "Releases aren't set up",
            HttpStatus.SERVICE_UNAVAILABLE
        );
    }
    const header = c.req.header("Authorization") ?? "";
    const sent = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!(await sameToken(sent, token))) {
        throw forbiddenError("Unrecognized release token");
    }
}

/** Compared as hashes, so the comparison's time says nothing of the token or its length. */
async function sameToken(sent: string, token: string): Promise<boolean> {
    const hash = async (text: string) =>
        crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    const [a, b] = (await Promise.all([hash(sent), hash(token)])).map(
        (digest) => new Uint8Array(digest)
    );
    let difference = 0;
    a.forEach((byte, index) => (difference |= byte ^ b[index]));
    return difference === 0;
}
