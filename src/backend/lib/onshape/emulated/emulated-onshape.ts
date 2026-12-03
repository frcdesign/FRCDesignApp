/**
 * Answers every Onshape call naming the emulated document, in place of
 * Onshape. The Worker's entry sets it outside production (`setOnshapeEmulator`).
 * See docs/architecture/environments.md, "Emulating Onshape".
 */
import { HttpStatus } from "http-status-ts";
import { handledError } from "../../api-error";
import { endpointOf, type OnshapeCall, type OnshapeEmulator } from "../client";
import { type ElementPath, type InstancePath } from "../path";
import { type EmulatedTab } from "./document";
import * as endpoints from "./endpoints";
import { type Answer } from "./endpoints";
import { EMULATED_DOCUMENT, namesEmulatedDocument } from "./ids";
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

/** Answered only for the emulated document. */
function onDocument(answer: () => Answer): Route["answer"] {
    return (_call, groups) =>
        groups.documentId === EMULATED_DOCUMENT.documentId
            ? answer()
            : NOT_FOUND;
}

/** Answered only for the emulated document's instances. */
function onInstance(
    answer: (call: OnshapeCall, path: InstancePath) => Answer | undefined
): Route["answer"] {
    return (call, groups) => {
        const path = toInstance(groups);
        return endpoints.isInstance(path) ? answer(call, path) : NOT_FOUND;
    };
}

/** Answered only for one of the emulated document's tabs, of the type given. */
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
        onDocument(() => json(endpoints.getDocument()))
    ),
    route(
        "GET",
        `/documents/(?<documentId>${ID})/permissionset`,
        onDocument(() => json(endpoints.getPermissions()))
    ),
    route(
        "GET",
        `/documents/d/(?<documentId>${ID})/workspaces`,
        onDocument(() => json(endpoints.getWorkspaces()))
    ),
    route(
        "GET",
        `/documents/d/(?<documentId>${ID})/versions`,
        onDocument(() => json(endpoints.getVersions()))
    ),
    route(
        "GET",
        `/documents/d/(?<documentId>${ID})/versions/(?<versionId>${ID})`,
        (_call, groups) =>
            groups.documentId === EMULATED_DOCUMENT.documentId
                ? endpoints.getVersion(groups.versionId)
                : NOT_FOUND
    ),
    route(
        "POST",
        `/documents/d/(?<documentId>${ID})/versions`,
        (call, groups) =>
            groups.documentId === EMULATED_DOCUMENT.documentId
                ? json(endpoints.createVersion(call))
                : NOT_FOUND
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/elements`,
        onInstance((call) => json(endpoints.getElements(call)))
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/contents`,
        onInstance(() => json(endpoints.getContents()))
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/unitinfo`,
        onInstance(() => json(endpoints.getUnitInfo()))
    ),
    route(
        "GET",
        `/documents/${INSTANCE}/insertables`,
        onInstance((call, path) => json(endpoints.getInsertables(call, path)))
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
