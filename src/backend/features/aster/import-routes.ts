/** Has Onshape write an assembly as a STEP file, for the browser or an admin's agent to make a robot of; see docs/architecture/aster.md. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { handledError } from "../../lib/api-error";
import type { MiddlewareHandler } from "hono";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { OnshapeApiError } from "../../lib/onshape/client";
import { ElementType } from "../../lib/onshape/element-type";
import { isOpenToAnyone } from "../../lib/onshape/endpoints/documents";
import {
    downloadExternalData,
    getTranslation,
    OnshapeTranslationState,
    startStepExport
} from "../../lib/onshape/endpoints/translations";
import { validate } from "../../lib/validate";
import { requireAgentOnshapeMiddleware } from "../agents/onshape-access";
import { requireOnshapeSessionMiddleware } from "../auth/guards";
import type { StepExportStatus } from "../download/contract";
import { toExportState } from "../download/routes";
import { getRequiredParam } from "../teams/guards";
import type { ImportStarted, OnshapeImportIn } from "./contract";

const idType = z.string().regex(/^[0-9a-f]{24}$/i);

const importType: z.ZodType<OnshapeImportIn> = z.object({
    documentId: idType,
    instanceType: z.enum(["w", "v"]),
    instanceId: idType,
    elementId: idType
});

type CheckDocument = (documentId: string) => Promise<void>;

/** POST {base}, GET {base}/:translationId, and its /file. */
function assemblyExportRoutes(
    base: string,
    guard: MiddlewareHandler<AppContextEnv>,
    checkDocument: CheckDocument = () => Promise.resolve()
) {
    const routes = getApp();

    // Onshape shows a translation only to whoever started it
    const readTranslation = async (c: AppContext) => {
        const translation = await getTranslation(
            await c.var.getOnshapeApi(),
            getRequiredParam(c, "translationId")
        );
        await checkDocument(translation.documentId);
        return translation;
    };

    routes.post(base, guard, validate("json", importType), async (c) => {
        const path = c.req.valid("json");
        await checkDocument(path.documentId);
        try {
            const { id } = await startStepExport(
                await c.var.getOnshapeApi(),
                path,
                ElementType.ASSEMBLY,
                { configuration: "", destinationName: "robot" }
            );
            return c.json({ translationId: id } satisfies ImportStarted);
        } catch (error) {
            const isNotOne =
                error instanceof OnshapeApiError &&
                [HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND].includes(
                    error.status
                );
            if (!isNotOne) throw error;
            throw handledError(
                "Onshape has no assembly at that link that you can open.",
                HttpStatus.BAD_REQUEST
            );
        }
    });

    routes.get(`${base}/:translationId`, guard, async (c) =>
        c.json({
            state: toExportState(await readTranslation(c))
        } satisfies StepExportStatus)
    );

    routes.get(`${base}/:translationId/file`, guard, async (c) => {
        const { requestState, documentId, resultExternalDataIds } =
            await readTranslation(c);
        const [file] = resultExternalDataIds ?? [];
        if (requestState !== OnshapeTranslationState.DONE || !file) {
            throw handledError(
                "Onshape hasn't finished the file.",
                HttpStatus.CONFLICT
            );
        }
        const { body } = await downloadExternalData(
            await c.var.getOnshapeApi(),
            documentId,
            file
        );
        return new Response(body, {
            headers: {
                "Content-Type": "model/step",
                "Cache-Control": "private, no-store"
            }
        });
    });
    return routes;
}

/** Keeps an agent from the private documents of whoever connected it. */
const requireOpenToAnyone: CheckDocument = async (documentId) => {
    if (!(await isOpenToAnyone({ documentId }))) {
        throw handledError(
            "An agent can only export a document that anyone can open.",
            HttpStatus.FORBIDDEN
        );
    }
};

export const asterImportRoutes = getApp();
asterImportRoutes.route(
    "/",
    assemblyExportRoutes("/aster-import", requireOnshapeSessionMiddleware)
);
asterImportRoutes.route(
    "/",
    assemblyExportRoutes(
        "/agent/assembly-export",
        requireAgentOnshapeMiddleware,
        requireOpenToAnyone
    )
);
