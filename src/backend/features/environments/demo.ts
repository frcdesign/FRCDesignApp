/** Demo document mode's document, from the environment: never in production. */
import type { DemoDocument } from "./contract";
import { EnvironmentKind, toEnvironmentKind } from "./environment";

interface DemoBindings {
    ENVIRONMENT?: string;
    DEMO_DOCUMENT_ID?: string;
    DEMO_WORKSPACE_ID?: string;
    DEMO_PART_STUDIO_ID?: string;
    DEMO_ASSEMBLY_ID?: string;
}

const ID = /^[0-9a-f]{24}$/;

/** Undefined in production and the seed, or until every id is set. */
export function demoDocumentOf(env: DemoBindings): DemoDocument | undefined {
    switch (toEnvironmentKind(env.ENVIRONMENT)) {
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.SEED:
            return undefined;
        case EnvironmentKind.STAGING:
        case EnvironmentKind.PR:
        case EnvironmentKind.DEVELOPMENT:
            break;
    }
    const demo = {
        documentId: env.DEMO_DOCUMENT_ID ?? "",
        workspaceId: env.DEMO_WORKSPACE_ID ?? "",
        partStudioId: env.DEMO_PART_STUDIO_ID ?? "",
        assemblyId: env.DEMO_ASSEMBLY_ID ?? ""
    };
    return Object.values(demo).every((id) => ID.test(id)) ? demo : undefined;
}
