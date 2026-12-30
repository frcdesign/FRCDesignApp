/** Has Onshape write an assembly as a STEP file, for the browser to make a robot of; see docs/architecture/aster.md. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { handledError } from "../../lib/api-error";
import { getApp } from "../../lib/context";
import { OnshapeApiError } from "../../lib/onshape/client";
import { ElementType } from "../../lib/onshape/element-type";
import {
    downloadExternalData,
    getTranslation,
    OnshapeTranslationState,
    startStepExport
} from "../../lib/onshape/endpoints/translations";
import { validate } from "../../lib/validate";
import { requireOnshapeSessionMiddleware } from "../auth/guards";
import type { StepExportStatus } from "../download/contract";
import { toExportState } from "../download/routes";
import { getRequiredParam } from "../teams/guards";
import type { ImportStarted, OnshapeImportIn } from "./contract";

export const asterImportRoutes = getApp();

const idType = z.string().regex(/^[0-9a-f]{24}$/i);

const importType: z.ZodType<OnshapeImportIn> = z.object({
    documentId: idType,
    instanceType: z.enum(["w", "v"]),
    instanceId: idType,
    elementId: idType
});

asterImportRoutes.post(
    "/aster-import",
    requireOnshapeSessionMiddleware,
    validate("json", importType),
    async (c) => {
        const path = c.req.valid("json");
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
    }
);

asterImportRoutes.get(
    "/aster-import/:translationId",
    requireOnshapeSessionMiddleware,
    async (c) => {
        const translation = await getTranslation(
            await c.var.getOnshapeApi(),
            getRequiredParam(c, "translationId")
        );
        return c.json({
            state: toExportState(translation)
        } satisfies StepExportStatus);
    }
);

asterImportRoutes.get(
    "/aster-import/:translationId/file",
    requireOnshapeSessionMiddleware,
    async (c) => {
        const api = await c.var.getOnshapeApi();
        // Onshape shows a translation only to whoever started it
        const { requestState, documentId, resultExternalDataIds } =
            await getTranslation(api, getRequiredParam(c, "translationId"));
        const [file] = resultExternalDataIds ?? [];
        if (requestState !== OnshapeTranslationState.DONE || !file) {
            throw handledError(
                "Onshape hasn't finished the file.",
                HttpStatus.CONFLICT
            );
        }
        const { body } = await downloadExternalData(api, documentId, file);
        return new Response(body, {
            headers: {
                "Content-Type": "model/step",
                "Cache-Control": "private, no-store"
            }
        });
    }
);
