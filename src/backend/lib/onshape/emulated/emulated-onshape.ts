/**
 * Answers every Onshape call naming the emulated document, in place of
 * Onshape. The Worker's entry sets it outside production (`setOnshapeEmulator`).
 * See docs/architecture/environments.md, "Emulating Onshape".
 */
import { HttpStatus } from "http-status-ts";
import { handledError } from "../../api-error";
import { endpointOf, type OnshapeCall, type OnshapeEmulator } from "../client";
import { type ElementPath, type InstancePath } from "../path";
import {
    type EmulatedDocument,
    type EmulatedTab,
    findDocument
} from "./document";
import * as endpoints from "./endpoints";
import { type Answer } from "./endpoints";
import { namesEmulatedDocument } from "./ids";
import { OnshapeElementType } from "../types";

const ID = "[0-9a-f]{24}";
const INSTANCE = `d/(?<documentId>${ID})/(?<instanceType>[wvm])/(?<instanceId>${ID})`;
const ELEMENT = `${INSTANCE}/e/(?<elementId>${ID})`;

type Groups = Record<string, string>;

interface Route {
    method: string;
    pattern: RegExp;
    answer: (call: OnshapeCall, groups: Groups) => Answer | undefined;
}

function json(value: unknown): Answer {
    return { json: value };
}

const NOT_FOUND: Answer = { status: HttpStatus.NOT_FOUND };

function toInstance(groups: Groups): InstancePath {
    return {
        documentId: groups.documentId,
        instanceType: groups.instanceType as InstancePath["instanceType"],
        instanceId: groups.instanceId
    };
}

function toElement(groups: Groups): ElementPath {
    return { ...toInstance(groups), elementId: groups.elementId };
}

/** Answered only for an emulated document. */
function onDocument(
    answer: (
        document: EmulatedDocument,
        call: OnshapeCall,
        groups: Groups
    ) => Answer
): Route["answer"] {
    return (call, groups) => {
        const document = findDocument(groups.documentId);
        return document ? answer(document, call, groups) : NOT_FOUND;
    };
}

/** Answered only for an emulated document's instances. */
function onInstance(
    answer: (
        document: EmulatedDocument,
        call: OnshapeCall,
        path: InstancePath
    ) => Answer | undefined
): Route["answer"] {
    return (call, groups) => {
        const path = toInstance(groups);
        const document = endpoints.findInstance(path);
        return document ? answer(document, call, path) : NOT_FOUND;
    };
}

/** Answered only for one of an emulated document's tabs, of the type given. */
function onTab(
    elementType: OnshapeElementType | undefined,
    answer: (call: OnshapeCall, tab: EmulatedTab) => Answer | undefined
): Route["answer"] {
    return (call, groups) => {
        const tab = endpoints.findTab(toElement(groups));
        if (!tab || (elementType && tab.elementType !== elementType)) {
            return NOT_FOUND;
        }
        return answer(call, tab);
    };
}

function route(
    method: string,
    pattern: string,
    answer: Route["answer"]
): Route {
    return { method, pattern: new RegExp(`^${pattern}$`), answer };
}

const { ASSEMBLY, PART_STUDIO: STUDIO } = OnshapeElementType;

const ROUTES: Route[] = [
    route(
        "GET",
        `/documents/(?<documentId>${ID})`,
        onDocument((document) => json(endpoints.getDocument(document)))
    ),
    route(
        "GET",
        `/documents/(?<documentId>${ID})/permissionset`,
        onDocument(() => json(endpoints.getPermissions()))
    ),
    route(
        "GET",
        `/documents/d/(?<documentId>${ID})/workspaces`,
        onDocument((document) => json(endpoints.getWorkspaces(document)))
    ),
    route(
        "GET",
        `/documents/d/(?<documentId>${ID})/versions`,
        onDocument((document) => json(endpoints.getVersions(document)))
    ),
    route(
        "GET",
        `/documents/d/(?<documentId>${ID})/versions/(?<versionId>${ID})`,
        onDocument((document, _call, groups) =>
            endpoints.getVersion(document, groups.versionId)
        )
    ),
    route(
        "POST",
        `/documents/d/(?<documentId>${ID})/versions`,
        onDocument((document, call) =>
            json(endpoints.createVersion(document, call))
        )
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/elements`,
        onInstance((document, call) =>
            json(endpoints.getElements(document, call))
        )
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/contents`,
        onInstance((document) => json(endpoints.getContents(document)))
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/unitinfo`,
        onInstance(() => json(endpoints.getUnitInfo()))
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/insertables`,
        onInstance((document, call, path) =>
            json(endpoints.getInsertables(document, call, path))
        )
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/externalreferences`,
        onInstance(() => json(endpoints.getExternalReferences()))
    ),
    route(
        "POST",
        `/elements/${ELEMENT}/updatereferences`,
        onTab(undefined, () => json({}))
    ),
    route(
        "GET",
        `/elements/${ELEMENT}/configuration`,
        onTab(undefined, (_call, tab) => json(endpoints.getConfiguration(tab)))
    ),
    route(
        "GET",
        `/metadata/${ELEMENT}`,
        onTab(undefined, (_call, tab) => json(endpoints.getMetadata(tab)))
    ),
    route(
        "GET",
        `/parts/${ELEMENT}`,
        onTab(STUDIO, (call) => json(endpoints.getParts(call)))
    ),
    route(
        "GET",
        `/partstudios/${ELEMENT}/features`,
        onTab(STUDIO, () => json(endpoints.getPartStudioFeatures()))
    ),
    route(
        "POST",
        `/partstudios/${ELEMENT}/features`,
        onTab(STUDIO, (call) => json(endpoints.addFeature(call)))
    ),
    route(
        "POST",
        `/partstudios/${ELEMENT}/featurescript`,
        onTab(STUDIO, (call) => endpoints.evaluateFeatureScript(call))
    ),
    route(
        "GET",
        `/assemblies/${ELEMENT}`,
        onTab(ASSEMBLY, () => json(endpoints.getAssembly()))
    ),
    route(
        "GET",
        `/assemblies/${ELEMENT}/bom`,
        onTab(ASSEMBLY, () => json(endpoints.getBom()))
    ),
    route(
        "GET",
        `/assemblies/${ELEMENT}/boundingboxes`,
        onTab(ASSEMBLY, () => json(endpoints.getBoundingBox()))
    ),
    route(
        "POST",
        `/assemblies/${ELEMENT}/transformedinstances`,
        onTab(ASSEMBLY, (call) => json(endpoints.insertInstances(call)))
    ),
    route(
        "GET",
        `/assemblies/${ELEMENT}/features`,
        onTab(ASSEMBLY, () => json(endpoints.getAssemblyFeatures()))
    ),
    route(
        "POST",
        `/assemblies/${ELEMENT}/features`,
        onTab(ASSEMBLY, (call) => json(endpoints.addFeature(call)))
    ),
    route(
        "DELETE",
        `/assemblies/${ELEMENT}/features/featureid/[^/]+`,
        onTab(ASSEMBLY, () => json({}))
    ),
    route(
        "POST",
        `/assemblies/${ELEMENT}/modify`,
        onTab(ASSEMBLY, () => json({}))
    ),
    // The emulated documents have no thumbnails, so their rows show the placeholder.
    route(
        "GET",
        `/thumbnails/${INSTANCE}/s/[^/]+`,
        onInstance(() => NOT_FOUND)
    ),
    route("POST", "/webhooks", (call) => json(endpoints.createWebhook(call))),
    route("GET", `/webhooks/${ID}`, () => json(endpoints.getWebhook())),
    route("DELETE", `/webhooks/${ID}`, () => json({}))
];

function toResponse(answer: Answer): Response {
    return "json" in answer
        ? Response.json(answer.json)
        : Response.json(
              { message: "Not found", status: answer.status },
              {
                  status: answer.status
              }
          );
}

/** Never sends a call: one naming the emulated document is answered, or refused when nothing covers it. */
export class EmulatedOnshape implements OnshapeEmulator {
    answer(call: OnshapeCall): Response | undefined {
        const body = call.body === undefined ? "" : JSON.stringify(call.body);
        if (
            !namesEmulatedDocument(
                `${call.path}?${call.query.toString()}${body}`
            )
        ) {
            return undefined;
        }
        for (const each of ROUTES) {
            if (each.method !== call.method) continue;
            const match = each.pattern.exec(call.path);
            if (!match) continue;
            const answer = each.answer(call, match.groups ?? {});
            if (answer) return toResponse(answer);
            break;
        }
        throw handledError(
            `Emulated Onshape has no answer for ${call.method} ${endpointOf(call.path)}`,
            HttpStatus.NOT_IMPLEMENTED
        );
    }
}
