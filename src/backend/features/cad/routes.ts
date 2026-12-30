/** What the app asks for inside SOLIDWORKS and Fusion; see docs/architecture/cad.md. */
import { HttpStatus } from "http-status-ts";
import { eq } from "drizzle-orm";
import z from "zod";
import { getDb } from "../../db/client";
import { insertables } from "../../db/schema";
import { internalError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { toElementPath } from "../../lib/onshape/path";
import { getInsertableParam, insertableRoute } from "../../lib/route-params";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { trackCadInsert } from "../analytics/tracking";
import { CLIENT_USE_SOURCES, UseSource } from "../analytics/usage";
import { DEFAULT_CONFIGURATION_KEY } from "../configurations/contract";
import { normalizeSelection, toKey } from "../configurations/selection";
import { storedStepFilePath } from "../download/contract";
import { generatedPartOf } from "../generated-parts/generated-part";
import { cachedMetadata } from "../generated-parts/parts-cache";
import {
    readSelection,
    selectionSchema
} from "../library/insertables/read-selection";
import { CadHost, type CadPartOut, toCadPartInfo } from "./contract";

export const cadRoutes = getApp();

cadRoutes.use("/cad-part/*", cacheMiddleware());
cadRoutes.use("/cad-insert/*", cacheMiddleware());

const partBody = z.object({ selection: selectionSchema });

/** POST /api/cad-part/insertable/:insertableId. Open to anyone, as a generated part's download is. */
cadRoutes.post(
    "/cad-part" + insertableRoute(),
    validate("json", partBody),
    async (c) => {
        const insertableId = getInsertableParam(c);
        const db = getDb(c.env.DB);
        const part = await generatedPartOf(db, insertableId);
        if (!part) {
            throw internalError("Not a generated part", HttpStatus.NOT_FOUND);
        }
        const { selection, parameters } = await readSelection(
            db,
            insertableId,
            c.req.valid("json").selection
        );
        const key = selection
            ? toKey(normalizeSelection(selection, parameters), parameters)
            : DEFAULT_CONFIGURATION_KEY;
        const { release, studio, subject } = part;
        const metadata = await cachedMetadata(c.env.PARTS, {
            release,
            studio,
            key
        });
        const hash = await sha256Hex(`${subject.elementId}/${key}`);
        return c.json({
            fileKey: hash.slice(0, 12),
            stepUrl: storedStepFilePath(
                insertableId,
                subject.microversionId,
                key
            ),
            info: metadata && toCadPartInfo(metadata)
        } satisfies CadPartOut);
    }
);

const insertBody = z.object({
    host: z.enum(CadHost),
    /** Made at random by the add-in when it's installed. */
    installId: z.uuid(),
    selection: selectionSchema,
    fromList: z.boolean().default(false),
    source: z.enum(CLIENT_USE_SOURCES).default(UseSource.BROWSE)
});

/** POST /api/cad-insert/insertable/:insertableId, once the add-in says the part is in. */
cadRoutes.post(
    "/cad-insert" + insertableRoute(),
    validate("json", insertBody),
    async (c) => {
        const insertableId = getInsertableParam(c);
        const db = getDb(c.env.DB);
        const row = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, insertableId))
            .get();
        if (!row?.partSet) {
            throw internalError("Not a generated part", HttpStatus.NOT_FOUND);
        }
        const body = c.req.valid("json");
        const { selection, parameters } = await readSelection(
            db,
            insertableId,
            body.selection
        );
        await trackCadInsert(c, {
            host: body.host,
            installId: body.installId,
            libraryId: row.libraryId,
            path: toElementPath(row),
            insertableId,
            selection,
            parameters,
            // Saving takes an Onshape account, which nobody has in an add-in.
            isSaved: false,
            fromList: body.fromList,
            source: body.source,
            targetDocumentId: undefined
        });
        return c.json({});
    }
);
