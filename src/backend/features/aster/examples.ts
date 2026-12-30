/** The example robots, which `scripts/aster-examples.ts` puts among the app's static files. */
import type { AppContext } from "../../lib/context";
import { AccessLevel, isWithinAccessLevel } from "../auth/access-level";
import { isSignedIn } from "../auth/request-auth";
import { DEFAULT_LIBRARY } from "../library/library-id";
import { getRequiredParam } from "../teams/guards";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    type DesignExample,
    type DesignOut,
    type DesignSummary
} from "./contract";
import { filesOf } from "./files";
import { publishedOf } from "./store";

/** None in a build made without them, whose fallback answers with `index.html`. */
export async function getExamples(c: AppContext): Promise<DesignExample[]> {
    const found = await fetchAsset(c, EXAMPLES_PATH);
    const isJson = found.headers
        .get("Content-Type")
        ?.startsWith("application/json");
    return found.ok && isJson ? found.json() : [];
}

async function getExample(
    c: AppContext,
    id: string
): Promise<DesignExample | undefined> {
    return (await getExamples(c)).find((example) => example.id === id);
}

/** The one a route names, if it names one. */
export function namedExample(
    c: AppContext
): Promise<DesignExample | undefined> {
    return getExample(c, getRequiredParam(c, "designId"));
}

export function toExampleSummary(example: DesignExample): DesignSummary {
    const { id, name, record, manifest } = example;
    return {
        id,
        name,
        record,
        isExample: true,
        isPublic: true,
        published: publishedOf(manifest)
    };
}

/** The owner and the main library's admins, since an example has no team. */
export async function canCommentOnExamples(c: AppContext): Promise<boolean> {
    const level = await c.var.getAccessLevel(DEFAULT_LIBRARY);
    return isWithinAccessLevel(AccessLevel.ADMIN, level);
}

export async function toExampleOut(
    c: AppContext,
    example: DesignExample
): Promise<DesignOut> {
    return {
        ...toExampleSummary(example),
        documents: example.manifest.documents,
        canComment: (await isSignedIn(c)) && (await canCommentOnExamples(c))
    };
}

export async function openExampleFile(
    c: AppContext,
    example: DesignExample,
    hash: string
): Promise<ReadableStream | undefined> {
    if (!filesOf(example.manifest).has(hash)) return undefined;
    const found = await fetchAsset(c, exampleFilePath(hash));
    return found.ok ? (found.body ?? undefined) : undefined;
}

function fetchAsset(c: AppContext, path: string): Promise<Response> {
    return c.env.ASSETS.fetch(new URL(path, c.req.url));
}
