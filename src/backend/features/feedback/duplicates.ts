import { kvStore, putQuietly } from "../../lib/kv-store";
import { type FeedbackIn, FeedbackSource } from "./contract";

/** A crash many people hit is one thread a day; a new build's is a new one. */
const WINDOW_SECONDS = 24 * 60 * 60;

/** The id of the report posted for each error, by its signature. */
const postedErrors = kvStore<string>("feedback-error", {
    ttlSeconds: WINDOW_SECONDS
});

/**
 * What makes an untyped error report the same as another's; undefined for any
 * report someone wrote in. The error's detail is left out, since it can carry
 * a per-request id.
 */
export async function errorSignature(
    body: FeedbackIn
): Promise<string | undefined> {
    if (body.source !== FeedbackSource.ERROR || body.message.trim() !== "") {
        return undefined;
    }
    const text = [
        body.topic,
        body.title,
        body.diagnostics.build ?? "",
        body.part?.insertableId ?? "",
        body.featureScript?.featureScriptId ?? ""
    ].join("\n");
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(text)
    );
    return [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

/** The report already posted for this error, if one was in the last day. */
export function findPostedError(
    kv: KVNamespace,
    signature: string
): Promise<string | undefined> {
    return postedErrors.get(kv, signature);
}

/** A failed write costs a second thread later, never the report. */
export function rememberPostedError(
    kv: KVNamespace,
    signature: string,
    reportId: string
): Promise<void> {
    return putQuietly(postedErrors, kv, signature, reportId);
}
