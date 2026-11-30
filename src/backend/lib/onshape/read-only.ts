/**
 * Demo document mode's guard: every Onshape call passes it (`OnshapeApi._call`),
 * and a call that would change the demo document is refused before it's sent.
 * See docs/architecture/environments.md, "Demo document mode".
 */
import { HttpStatus } from "http-status-ts";
import { handledError } from "../api-error";

/** POSTs naming a document that only read it: evaluating FeatureScript, and exporting a translation. */
const READ_ONLY_POSTS = [/\/featurescript$/, /\/translations$/];

let resolveReadOnlyDocument: () => string | undefined = () => undefined;

/** Set once, by the Worker's entry, from its environment; unset, nothing is refused. */
export function setReadOnlyDocument(resolve: () => string | undefined): void {
    resolveReadOnlyDocument = resolve;
}

export const DEMO_READ_ONLY = "The demo document is read-only";

/** Throws a handled error for a call that would change the read-only document. */
export function refuseReadOnlyWrite(method: string, path: string): void {
    const documentId = resolveReadOnlyDocument();
    if (!documentId || !path.includes(`/d/${documentId}/`)) return;
    if (method === "GET") return;
    if (
        method === "POST" &&
        READ_ONLY_POSTS.some((pattern) => pattern.test(path))
    ) {
        return;
    }
    throw handledError(DEMO_READ_ONLY, HttpStatus.FORBIDDEN);
}
