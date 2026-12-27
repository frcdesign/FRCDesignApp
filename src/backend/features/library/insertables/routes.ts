import { and, eq, isNotNull } from "drizzle-orm";
import { vendorPreferencesFor } from "../../teams/context";
import { handledError, internalError } from "../../../lib/api-error";
import { getFastenerSet } from "../../auto-assembly/fastener-set";
import { releasedStudioFeatures } from "../../releases/store";
import { validate } from "../../../lib/validate";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { type AppContext, getApp } from "../../../lib/context";
import type { BatchItem } from "drizzle-orm/batch";
import {
    getInsertableParam,
    getLibraryParam,
    insertableRoute,
    libraryRoute
} from "../../../lib/route-params";
import { getDb } from "../../../db/client";
import {
    requireEditorMiddleware,
    requireSignInMiddleware
} from "../../auth/guards";
import { insertables, configurations } from "../../../db/schema";
import { featureScripts } from "../../featurescripts/schema";
import { bumpLibraryVersion, rebuildSearchDb } from "../db";
import { type InsertOut } from "../contract";
import type { LibraryId } from "../library-id";
import { toElementPath, INSTANCE_TYPES } from "../../../lib/onshape/path";
import {
    INDEXING_ISSUE_TYPES,
    NO_RECORDS,
    decideIndexing,
    parseConfigurationRecords
} from "../../load/parse-configuration-records";
import { ElementType } from "../../../lib/onshape/element-type";
import type { IndexingSettings } from "../../build-checker/contract";
import { CLIENT_USE_SOURCES, UseSource } from "../../analytics/usage";
import { trackInsert } from "../../analytics/tracking";
import { recordRecentInsert } from "../../recents/store";
import { DerivedFeature } from "../../../lib/onshape/objects/derive-feature";
import { addPartStudioFeature } from "../../../lib/onshape/endpoints/part-studios";
import {
    addElementToAssembly,
    addAssemblyFeature
} from "../../../lib/onshape/endpoints/assemblies";
import { PartType } from "../../../lib/onshape/endpoints/documents";
import { INSERT_TIMED_OUT, retryInsert } from "../../../lib/onshape/retry";
import { finishEvenIfDisconnected } from "../../../lib/background";
import {
    onshapeOverrides,
    partStudioInsertOverrides
} from "../../configurations/selection";
import { readSelection, selectionSchema } from "./read-selection";
import { encodeConfiguration } from "../../configurations/utils";
import { fastenMate } from "../../../lib/onshape/objects/assembly-features";
import {
    decideFasten,
    FASTEN_ISSUE_TYPES,
    findMateConnector
} from "../../load/parse-fasten";
import { getFastenQuery } from "./fasten-query";
import { partName, readStoredParts } from "./part-name";
import {
    fastenToCircularEdges,
    getInstancePath
} from "./fasten-circular-edges";
import { IndexScope, indexHoles } from "../../auto-assembly/index-holes";
import { SelectionMode } from "../../auto-assembly/contract";
import {
    entitySchema,
    INCONSISTENT_PICK_MESSAGE,
    isConsistentPick,
    MAX_SELECTIONS
} from "../../auto-assembly/picked";
import { getInsertLocationTransform } from "../../insert-location/parse";
import { replaceBuildIssues } from "../../build-checker/issues";
import { markHintSeen } from "../../hints/store";
import { Hint } from "../../hints/contract";

export const insertableRoutes = getApp();

/** An editor's access is to the path's library, so the insertable must be in it. */
function inLibrary(libraryId: LibraryId, insertableId: string) {
    return and(
        eq(insertables.id, insertableId),
        eq(insertables.libraryId, libraryId)
    );
}

const setFastenBody = z.object({ supportsFasten: z.boolean() });

/** A generated part always fastens, which its load sets. */
function refuseGenerated(isGenerated: boolean): void {
    if (isGenerated) {
        throw handledError(
            "A FeatureScript part always inserts and fastens.",
            HttpStatus.BAD_REQUEST
        );
    }
}

/** Both settings, so an admin's edits land in one reindex. */
const indexingBody = z.object({
    indexConfigurations: z.boolean(),
    excludedParameterIds: z.array(z.string())
}) satisfies z.ZodType<IndexingSettings>;

/** POST /api/toggle-insert-and-fasten/library/:libraryId/insertable/:insertableId */
insertableRoutes.post(
    "/toggle-insert-and-fasten" + libraryRoute() + insertableRoute(),
    requireEditorMiddleware,
    validate("json", setFastenBody),
    async (c) => {
        const db = getDb(c.env.DB);

        const libraryId = getLibraryParam(c);
        const insertableId = getInsertableParam(c);
        const { supportsFasten } = c.req.valid("json");

        const row = await db
            .select({
                name: insertables.name,
                documentId: insertables.documentId,
                versionId: insertables.versionId,
                elementId: insertables.elementId,
                elementType: insertables.elementType,
                buildIssues: insertables.buildIssues,
                isGenerated: isNotNull(insertables.partSet).mapWith(Boolean)
            })
            .from(insertables)
            .where(inLibrary(libraryId, insertableId))
            .get();
        if (!row)
            throw internalError("Insertable not found", HttpStatus.NOT_FOUND);
        refuseGenerated(row.isGenerated);

        // Off asks nothing of Onshape; on finds the connector again, in case it moved.
        const found = supportsFasten
            ? await findMateConnector(
                  await c.var.getOnshapeApi(),
                  toElementPath(row),
                  row.elementType,
                  await releasedStudioFeatures(db)
              )
            : undefined;
        if (supportsFasten && !found) {
            throw handledError(
                `${row.name} has no mate connector to fasten to.`,
                HttpStatus.BAD_REQUEST
            );
        }
        const fasten = decideFasten(found);

        await db
            .update(insertables)
            .set({
                fastenDisabled: !supportsFasten,
                fastenInfo: fasten.fastenInfo,
                buildIssues: replaceBuildIssues(
                    row.buildIssues,
                    FASTEN_ISSUE_TYPES,
                    fasten.buildIssues
                )
            })
            .where(eq(insertables.id, insertableId));

        await bumpLibraryVersion(db, libraryId);
        return c.json({ success: true });
    }
);

/** POST /api/indexing/library/:libraryId/insertable/:insertableId */
insertableRoutes.post(
    "/indexing" + libraryRoute() + insertableRoute(),
    requireEditorMiddleware,
    validate("json", indexingBody),
    async (c) => {
        await reindex(
            c,
            getLibraryParam(c),
            getInsertableParam(c),
            c.req.valid("json")
        );
        return c.json({ success: true });
    }
);

/** Null clears it. */
const suggestedFeatureScriptBody = z.object({
    featureScriptId: z.string().min(1).nullable()
});

/** POST /api/suggested-featurescript/library/:libraryId/insertable/:insertableId */
insertableRoutes.post(
    "/suggested-featurescript" + libraryRoute() + insertableRoute(),
    requireEditorMiddleware,
    validate("json", suggestedFeatureScriptBody),
    async (c) => {
        const db = getDb(c.env.DB);
        const libraryId = getLibraryParam(c);
        const insertableId = getInsertableParam(c);
        const { featureScriptId } = c.req.valid("json");

        if (featureScriptId !== null) {
            const feature = await db
                .select({ id: featureScripts.id })
                .from(featureScripts)
                .where(eq(featureScripts.id, featureScriptId))
                .get();
            if (!feature) {
                throw handledError(
                    "That FeatureScript isn't released.",
                    HttpStatus.BAD_REQUEST
                );
            }
        }
        const updated = await db
            .update(insertables)
            .set({ suggestedFeatureScriptId: featureScriptId })
            .where(inLibrary(libraryId, insertableId))
            .returning({ id: insertables.id });
        if (updated.length === 0)
            throw internalError("Insertable not found", HttpStatus.NOT_FOUND);

        await bumpLibraryVersion(db, libraryId);
        return c.json({ success: true });
    }
);

/** Probes before writing anything, so a failure writes nothing. */
async function reindex(
    c: AppContext,
    libraryId: LibraryId,
    insertableId: string,
    settings: IndexingSettings
): Promise<void> {
    const db = getDb(c.env.DB);
    const row = await db
        .select({
            documentId: insertables.documentId,
            versionId: insertables.versionId,
            elementId: insertables.elementId,
            elementType: insertables.elementType,
            isOpenComposite: insertables.isOpenComposite,
            buildIssues: insertables.buildIssues,
            isGenerated: isNotNull(insertables.partSet).mapWith(Boolean),
            parameters: configurations.parameters
        })
        .from(insertables)
        .leftJoin(
            configurations,
            eq(configurations.insertableId, insertables.id)
        )
        .where(inLibrary(libraryId, insertableId))
        .get();
    if (!row) {
        throw internalError("Insertable not found", HttpStatus.NOT_FOUND);
    }
    // Every configuration is indexed from its generator, whatever the settings
    if (row.isGenerated) {
        throw handledError(
            "A generated part's indexing isn't configurable.",
            HttpStatus.BAD_REQUEST
        );
    }
    const parameters = row.parameters ?? [];
    const indexing = decideIndexing(parameters, settings);
    const indexed = indexing.shouldIndex
        ? await parseConfigurationRecords(
              await c.var.getOnshapeApi(),
              {
                  elementPath: toElementPath(row),
                  elementType: row.elementType,
                  isOpenComposite: row.isOpenComposite
              },
              parameters,
              indexing.configurations
          )
        : NO_RECORDS;

    const buildIssues = replaceBuildIssues(
        row.buildIssues,
        INDEXING_ISSUE_TYPES,
        [...indexed.buildIssues, ...indexing.buildIssues]
    );

    const writes: BatchItem<"sqlite">[] = [
        db
            .update(insertables)
            .set({
                ...settings,
                partMetadata: indexed.partMetadata,
                buildIssues
            })
            .where(eq(insertables.id, insertableId))
    ];
    if (parameters.length > 0) {
        writes.push(
            db
                .update(configurations)
                .set({ records: indexed.records })
                .where(eq(configurations.insertableId, insertableId))
        );
    }
    await db.batch([writes[0], ...writes.slice(1)]);

    // Before the bump, which makes /search-db immutable for a year.
    await rebuildSearchDb(c.env.BLOB, db, libraryId);
    await bumpLibraryVersion(db, libraryId);
}

/** Rejected here if half-built, rather than reaching Onshape as a bad url. */
const targetPathSchema = z.object({
    documentId: z.string().min(1),
    instanceId: z.string().min(1),
    instanceType: z.enum(INSTANCE_TYPES),
    elementId: z.string().min(1)
});

const insertBody = z.object({
    targetPath: targetPathSchema,
    selection: selectionSchema,
    isSaved: z.boolean().default(false),
    fromList: z.boolean().default(false),
    isQuickInsert: z.boolean().default(false),
    // Defaulted so an older client can't fail the tracking batch on NOT NULL.
    source: z.enum(CLIENT_USE_SOURCES).default(UseSource.BROWSE)
});

const addToAssemblyBody = insertBody
    .extend({
        fasten: z.boolean().default(false),
        /** The insert location marker's instance id, when the assembly has one. */
        insertLocationId: z.string().optional(),
        /** What to fasten to, as Auto Assembly takes it; none leaves the mate open. */
        selectionMode: z.enum(SelectionMode).default(SelectionMode.LOCATIONS),
        targets: z.array(entitySchema).max(MAX_SELECTIONS).default([]),
        excluded: z.array(entitySchema).max(MAX_SELECTIONS).default([])
    })
    .refine(isConsistentPick, INCONSISTENT_PICK_MESSAGE);

/** POST /api/add-to-part-studio/insertable/:insertableId */
insertableRoutes.post(
    "/add-to-part-studio" + insertableRoute(),
    requireSignInMiddleware,
    validate("json", insertBody),
    // Onshape may get the insert even if the panel goes away, so record it too.
    (c) =>
        finishEvenIfDisconnected(
            c,
            (async () => {
                const onshapeApi = await c.var.getOnshapeApi();
                const insertableId = getInsertableParam(c);
                const body = c.req.valid("json");
                const { targetPath } = body;

                const db = getDb(c.env.DB);
                const row = await db
                    .select({
                        documentId: insertables.documentId,
                        versionId: insertables.versionId,
                        elementId: insertables.elementId,
                        name: insertables.name,
                        microversionId: insertables.microversionId,
                        libraryId: insertables.libraryId,
                        fastenInfo: insertables.fastenInfo
                    })
                    .from(insertables)
                    .where(eq(insertables.id, insertableId))
                    .get();

                if (!row) {
                    throw internalError(
                        "Insertable not found",
                        HttpStatus.NOT_FOUND
                    );
                }

                const sourcePath = toElementPath(row);

                const { selection, parameters } = await readSelection(
                    db,
                    insertableId,
                    body.selection,
                    await vendorPreferencesFor(
                        c.env,
                        await c.var.getUserId(),
                        targetPath.documentId
                    )
                );

                const feature = new DerivedFeature(
                    row.name,
                    sourcePath,
                    row.microversionId,
                    row.fastenInfo !== null,
                    selection,
                    parameters
                );

                const result = await retryInsert(
                    (timeoutMs) =>
                        addPartStudioFeature(
                            onshapeApi,
                            targetPath,
                            feature.getFeature(),
                            timeoutMs
                        ),
                    INSERT_TIMED_OUT
                );

                await recordRecentInsert(c, {
                    libraryId: row.libraryId,
                    insertableId,
                    selection,
                    parameters,
                    targetDocumentId: targetPath.documentId
                });
                await trackInsert(c, {
                    libraryId: row.libraryId,
                    path: sourcePath,
                    insertableId,
                    targetElementType: ElementType.PART_STUDIO,
                    selection,
                    parameters,
                    isSaved: body.isSaved,
                    fromList: body.fromList,
                    isQuickInsert: body.isQuickInsert,
                    source: body.source,
                    targetDocumentId: targetPath.documentId,
                    // Insert-and-fasten is only offered for assembly targets.
                    fasten: false,
                    fastenable: row.fastenInfo !== null,
                    preselected: false,
                    atInsertLocation: false
                });

                return c.json({
                    featureId: result.feature?.featureId
                } satisfies InsertOut);
            })()
        )
);

/** POST /api/add-to-assembly/insertable/:insertableId */
insertableRoutes.post(
    "/add-to-assembly" + insertableRoute(),
    requireSignInMiddleware,
    validate("json", addToAssemblyBody),
    // Onshape may get the insert even if the panel goes away, so record it too.
    (c) =>
        finishEvenIfDisconnected(
            c,
            (async () => {
                const onshapeApi = await c.var.getOnshapeApi();
                const insertableId = getInsertableParam(c);
                const body = c.req.valid("json");
                const { targetPath } = body;

                const db = getDb(c.env.DB);

                // Single select for all insertable fields needed
                const row = await db
                    .select({
                        documentId: insertables.documentId,
                        versionId: insertables.versionId,
                        elementId: insertables.elementId,
                        libraryId: insertables.libraryId,
                        name: insertables.name,
                        elementType: insertables.elementType,
                        isOpenComposite: insertables.isOpenComposite,
                        fastenInfo: insertables.fastenInfo
                    })
                    .from(insertables)
                    .where(eq(insertables.id, insertableId))
                    .get();

                if (!row) {
                    throw internalError(
                        "Insertable not found",
                        HttpStatus.NOT_FOUND
                    );
                }

                const sourcePath = toElementPath(row);

                const partTypes = row.isOpenComposite
                    ? [PartType.COMPOSITE_PARTS]
                    : [PartType.PARTS, PartType.COMPOSITE_PARTS];

                const { selection, parameters } = await readSelection(
                    db,
                    insertableId,
                    body.selection,
                    await vendorPreferencesFor(
                        c.env,
                        await c.var.getUserId(),
                        targetPath.documentId
                    )
                );

                // Only the overrides: a whole selection can exceed what Onshape accepts.
                const configuration =
                    selection &&
                    encodeConfiguration(
                        row.elementType === ElementType.PART_STUDIO
                            ? partStudioInsertOverrides(selection, parameters)
                            : onshapeOverrides(selection, parameters)
                    );

                // Resolved here, since the marker moves whenever someone drags it.
                const transform = body.insertLocationId
                    ? await getInsertLocationTransform(
                          onshapeApi,
                          c.env.KV,
                          targetPath,
                          body.insertLocationId
                      )
                    : undefined;

                // Every path below records once, an insert per instance it placed.
                const track = (
                    fasten: boolean,
                    instances = 1,
                    preselected = false
                ) =>
                    trackInsert(
                        c,
                        {
                            libraryId: row.libraryId,
                            path: sourcePath,
                            insertableId,
                            targetElementType: ElementType.ASSEMBLY,
                            selection,
                            parameters,
                            isSaved: body.isSaved,
                            fromList: body.fromList,
                            isQuickInsert: body.isQuickInsert,
                            source: body.source,
                            targetDocumentId: targetPath.documentId,
                            fasten,
                            fastenable: row.fastenInfo !== null,
                            preselected,
                            atInsertLocation: transform !== undefined
                        },
                        instances
                    );

                // Read before inserting, so picks with no circular edge insert nothing.
                const fastensToPicks =
                    body.fasten &&
                    row.fastenInfo !== null &&
                    body.targets.length > 0;
                const edges = fastensToPicks
                    ? (
                          await indexHoles(
                              onshapeApi,
                              c.env.KV,
                              targetPath,
                              body.targets,
                              body.excluded,
                              await getFastenerSet(getDb(c.env.DB)),
                              undefined,
                              undefined,
                              undefined,
                              IndexScope.PICKS
                          )
                      ).circularEdges
                    : [];
                if (fastensToPicks && edges.length === 0) {
                    throw handledError(
                        "No circular edges were found in what was selected.",
                        HttpStatus.BAD_REQUEST
                    );
                }
                const insert = () =>
                    retryInsert(
                        (timeoutMs) =>
                            addElementToAssembly(
                                onshapeApi,
                                targetPath,
                                sourcePath,
                                row.elementType,
                                {
                                    configuration,
                                    partTypes,
                                    transform,
                                    timeoutMs
                                }
                            ),
                        INSERT_TIMED_OUT
                    );
                const result = await insert();
                let instances = 1;
                const insertAnother = async () => {
                    const inserted = await insert();
                    instances++;
                    return inserted;
                };

                // The part is in the assembly whatever the fasten does.
                await recordRecentInsert(c, {
                    libraryId: row.libraryId,
                    insertableId,
                    selection,
                    parameters,
                    targetDocumentId: targetPath.documentId
                });

                if (!body.fasten) {
                    await track(false);
                    return c.json({} satisfies InsertOut);
                }

                const fastenInfo = row.fastenInfo;
                if (!fastenInfo) {
                    await track(false);
                    throw handledError(
                        `${row.name} does not support insert and fasten.`,
                        HttpStatus.BAD_REQUEST
                    );
                }

                const fastenQuery = (instancePath: string[]) =>
                    getFastenQuery(row.elementType, instancePath, fastenInfo);
                // Mates named after the part, as its configuration names it
                const stored = await readStoredParts(db, insertableId);
                const name = stored ? partName(stored, selection) : row.name;

                try {
                    if (edges.length > 0) {
                        await fastenToCircularEdges(onshapeApi, targetPath, {
                            name,
                            inserted: result,
                            insert: insertAnother,
                            fastenQuery,
                            edges
                        });
                        await track(true, instances, true);
                        await markHintSeen(c, Hint.FASTENED_TO_CIRCULAR_EDGES);
                        return c.json({
                            fastenedCount: edges.length
                        } satisfies InsertOut);
                    }

                    const fastenResult = await addAssemblyFeature(
                        onshapeApi,
                        targetPath,
                        fastenMate(name, [fastenQuery(getInstancePath(result))])
                    );
                    await track(true);
                    return c.json({
                        featureId: fastenResult.feature.featureId
                    } satisfies InsertOut);
                } catch (error) {
                    // What was inserted stays in the assembly whatever failed after it.
                    await track(false, instances);
                    throw error;
                }
            })()
        )
);
