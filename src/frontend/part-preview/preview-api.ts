/** Answers the insert menu's requests from a checkout's part sets, as the Worker would once they're released. */
import { HttpStatus } from "http-status-ts";
import { ApiErrorKind, type ApiErrorBody } from "@backend/lib/api-error";
import { ElementType } from "@backend/lib/onshape/element-type";
import {
    AccessLevel,
    type AccessData
} from "@backend/features/auth/access-level";
import {
    type ConfigurationResult,
    type UnitInfo
} from "@backend/features/configurations/contract";
import { Unit } from "@backend/features/configurations/enums";
import {
    normalizeSelection,
    toSelection
} from "@backend/features/configurations/selection";
import {
    PART_FILE_KINDS,
    RENDERER_VERSION,
    type RenderTicketIn,
    type RenderTicketOut
} from "@backend/features/generated-parts/render-contract";
import { releasedConfiguration } from "@backend/features/generated-parts/records";
import { Hint } from "@backend/features/hints/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import type { SavedPartsData } from "@backend/features/saved-parts/contract";
import { searchRecordsOf } from "@backend/features/search/records";
import type { PreviewStudio } from "../../../fs/src/cli/app-preview-data.ts";
import { toInsertablePath } from "../lib/api-paths";
import { m } from "../paraglide/messages";

const ACCESS: AccessData = {
    maxAccessLevel: AccessLevel.USER,
    signedIn: true,
    seenHints: Object.values(Hint)
};

const NO_SAVED_PARTS: SavedPartsData = { savedParts: {}, order: [] };

const UNITS: UnitInfo = {
    angleUnit: Unit.DEGREE,
    lengthUnit: Unit.INCH,
    lengthPrecision: 3,
    anglePrecision: 3,
    realPrecision: 3,
    massUnit: Unit.POUND,
    massPrecision: 3
};

export interface PreviewPart {
    studio: PreviewStudio;
    insertable: InsertableOut;
    configuration: ConfigurationResult;
}

/** The studio as the library would list and configure it. */
export function toPreviewPart(studio: PreviewStudio): PreviewPart {
    const { set, key, target, record } = studio;
    const { parameters, records, partMetadata, vendors } =
        releasedConfiguration(record, target);
    const id = `${set}.${key}`;
    return {
        studio,
        insertable: {
            id,
            elementId: id,
            groupId: set,
            documentId: set,
            versionId: set,
            path: {
                documentId: set,
                instanceType: "v",
                instanceId: set,
                elementId: id
            },
            name: record.name,
            microversionId: "preview",
            isVisible: true,
            supportsFasten: record.mateConnector !== undefined,
            elementType: ElementType.PART_STUDIO,
            isConfigurable: parameters.length > 0,
            vendors,
            isGenerated: true
        },
        configuration: {
            parameters,
            records: searchRecordsOf({
                parameters,
                records,
                partMetadata,
                vendors
            })
        }
    };
}

function refuse(message: string, status: HttpStatus): Response {
    const body: ApiErrorBody = { kind: ApiErrorKind.HANDLED, message };
    return Response.json(body, { status });
}

/** Every file is missing, so the browser renders it. */
function renderTicket(parts: PreviewPart[], asked: RenderTicketIn): Response {
    const part = parts.find(
        ({ insertable }) => insertable.id === asked.insertableId
    );
    if (part === undefined) {
        return refuse("No such part", HttpStatus.NOT_FOUND);
    }
    const { parameters } = part.configuration;
    return Response.json({
        release: part.studio.set,
        studio: part.studio.key,
        choices: normalizeSelection(
            toSelection(asked.selection ?? {}, parameters),
            parameters
        ),
        rendererVersion: RENDERER_VERSION,
        missing: [...PART_FILE_KINDS],
        meshUrl: "",
        sourceUrl: part.studio.set
    } satisfies RenderTicketOut);
}

/** Stands in for `fetch`: the page it's in has no server. */
export function previewFetch(parts: PreviewPart[]): typeof fetch {
    const answer = (input: RequestInfo | URL, init?: RequestInit): Response => {
        const url = input instanceof Request ? input.url : String(input);
        const path = url.split("?")[0].replace(/^\/api/, "");
        if (init?.method === "POST" || init?.method === "PUT") {
            switch (path) {
                case "/generated-parts/render-ticket":
                    return renderTicket(
                        parts,
                        JSON.parse(init.body as string) as RenderTicketIn
                    );
                case "/generated-parts/render-failure":
                    console.error("Render failed", init.body);
                    return new Response(null, {
                        status: HttpStatus.NO_CONTENT
                    });
                default:
                    return refuse(m.partPreviewOnly(), HttpStatus.FORBIDDEN);
            }
        }
        if (path.startsWith("/access-data")) return Response.json(ACCESS);
        if (path.startsWith("/saved-parts"))
            return Response.json(NO_SAVED_PARTS);
        if (path === "/unit-info") return Response.json(UNITS);
        const part = parts.find(
            ({ insertable }) =>
                path === "/configuration" + toInsertablePath(insertable.id)
        );
        return part
            ? Response.json(part.configuration)
            : refuse(`Not in the preview: ${path}`, HttpStatus.NOT_FOUND);
    };
    return (input, init) => Promise.resolve(answer(input, init));
}
