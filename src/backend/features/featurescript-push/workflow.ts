/**
 * Push FeatureScripts' second half, in a Preview: builds each part set the
 * branch changed in the contributor's document, as `fs build` does, versions
 * it, reads back what Onshape gave each studio, and stores the sets and
 * changed features as `branch` records, placed in the document's group. See
 * docs/architecture/releases.md.
 */
import {
    WorkflowEntrypoint,
    type WorkflowEvent,
    type WorkflowStep
} from "cloudflare:workers";
import { NonRetryableError } from "cloudflare:workflows";
import { and, eq } from "drizzle-orm";
import bundle from "virtual:featurescripts-bundle";
import { getDb } from "../../db/client";
import { releases } from "../../db/schema";
import type { AppBindings } from "../../lib/context";
import type { OnshapeApi } from "../../lib/onshape/client";
import { countWorkflow, failFastOnLongLimits } from "../../lib/workflow-steps";
import {
    build,
    ConfigureError,
    reviveStudio
} from "../../../../fs/src/cli/configured-studios.ts";
import {
    createVersion,
    getConfiguration,
    getDocument,
    getDocumentElements,
    getFeatures,
    getVersions
} from "../../../../fs/src/onshape-api/endpoints.ts";
import {
    DocumentPath,
    ElementPath,
    InstancePath
} from "../../../../fs/src/onshape-api/paths.ts";
import {
    type FeatureScriptRecord,
    type PartSetRecord,
    parseReleaseRecord,
    RELEASE_RECORD_SCHEMA_VERSION
} from "../../../../fs/src/cli/release-record.ts";
import { getOnshapeApiFromSessionId } from "../auth/request-auth";
import { storeFeatureScript } from "../featurescripts/release";
import { parseRecords } from "../generated-parts/manifest";
import { requestReload } from "../load/jobs";
import { ONSHAPE_STEP_RETRIES } from "../load/steps";
import type { LibraryId } from "../library/library-id";
import { ensureContributorGroups } from "../releases/contributor";
import type { StoredFeatureScript } from "../releases/record";
import { releasedFrontendTabs, storePartSet } from "../releases/store";
import {
    type BundledPartSet,
    type FeatureScriptBundle,
    renderSourceOf
} from "./bundle";
import { FsApi } from "./fs-api";
import { pairTabs } from "./push";

export interface PushBranchParams {
    /** Whose Onshape session the run borrows: the contributor's. */
    sessionId: string;
    /** The contributor's document, which the request's push wrote. */
    documentId: string;
}

/** What a finished run did, which the push's status answers. */
export interface PushBranchOutput {
    partSets: string[];
    features: number;
    /** The contributor document's groups the sets are placed in. */
    groups: number;
}

/** A tab, as a step stores it. */
interface Tab {
    id: string;
    name: string;
    elementType: string;
    microversionId: string;
}

export class PushBranchWorkflow extends WorkflowEntrypoint<
    AppBindings,
    PushBranchParams
> {
    run(
        event: WorkflowEvent<PushBranchParams>,
        step: WorkflowStep
    ): Promise<PushBranchOutput> {
        return countWorkflow(
            this.env,
            "featurescript-push",
            "push-branch",
            step,
            (counted) => this.push(event, counted)
        );
    }

    private async push(
        event: WorkflowEvent<PushBranchParams>,
        step: WorkflowStep
    ): Promise<PushBranchOutput> {
        const { sessionId } = event.payload;
        return runPushBranch(
            this.env,
            bundle,
            event.payload,
            event.instanceId,
            failFastOnLongLimits(step),
            () => getOnshapeApiFromSessionId(this.env.KV, sessionId)
        );
    }
}

/** The tab name a set's studio is built in: a release's in the backend, as sets share a document. */
function tabNameOf(partSet: BundledPartSet, key: string): string {
    const studio = reviveStudio(partSet.renderSource.studios[key].studio);
    return `${studio.tabName} (${partSet.title})`;
}

/** A Feature Studio's path in the code folder, from the render source's, which is from the repo root. */
function inCodeFolder(partSet: BundledPartSet, path: string): string {
    const prefix = `${partSet.renderSource.codeDir}/`;
    return path.startsWith(prefix) ? path.slice(prefix.length) : path;
}

function toTab(element: Tab): Tab {
    return {
        id: element.id,
        name: element.name,
        elementType: element.elementType,
        microversionId: element.microversionId
    };
}

/** A name no version of the document has yet. */
function freshName(name: string, taken: ReadonlySet<string>): string {
    let fresh = name;
    for (let n = 2; taken.has(fresh); n++) fresh = `${name} (${n})`;
    return fresh;
}

export async function runPushBranch(
    env: AppBindings,
    bundle: FeatureScriptBundle,
    { documentId, sessionId }: PushBranchParams,
    instanceId: string,
    step: WorkflowStep,
    onshape: () => Promise<OnshapeApi>
): Promise<PushBranchOutput> {
    const api = async () => new FsApi(await onshape());

    const document = await step.do(
        "document",
        { retries: ONSHAPE_STEP_RETRIES },
        async () => {
            const info = await getDocument(
                await api(),
                new DocumentPath(documentId)
            );
            return { name: info.name, workspaceId: info.defaultWorkspace.id };
        }
    );
    const workspace = new InstancePath(documentId, document.workspaceId);
    const tabs = await step.do(
        "tabs",
        { retries: ONSHAPE_STEP_RETRIES },
        async () =>
            (await getDocumentElements(await api(), workspace)).map(toTab)
    );

    const built: Record<string, Record<string, string>> = {};
    for (const partSet of bundle.partSets) {
        const studios = partSet.renderSource.studios;
        const modules = Object.values(studios).map((each) =>
            inCodeFolder(partSet, each.featureModule)
        );
        const featureTabs = pairTabs(tabs, modules);
        built[partSet.set] = {};
        for (const key of Object.keys(partSet.studios).sort()) {
            const entry = studios[key];
            if (entry === undefined) {
                throw new NonRetryableError(
                    `${partSet.set} has no ${key} to build`
                );
            }
            const path = inCodeFolder(partSet, entry.featureModule);
            const feature = featureTabs.get(path);
            if (feature === undefined) {
                throw new NonRetryableError(`No tab for ${path}`);
            }
            const studio = reviveStudio(entry.studio).replace({
                tab: tabNameOf(partSet, key)
            });
            const result = await step.do(
                `build-${partSet.set}-${key}`,
                { retries: ONSHAPE_STEP_RETRIES },
                async () => {
                    try {
                        return await build(
                            await api(),
                            workspace,
                            studio,
                            feature.id,
                            feature.microversionId
                        );
                    } catch (error) {
                        if (error instanceof ConfigureError) {
                            throw new NonRetryableError(error.message);
                        }
                        throw error;
                    }
                }
            );
            if (result.status === "ERROR") {
                throw new NonRetryableError(
                    `${studio.tabName} fails to regenerate`
                );
            }
            built[partSet.set][key] = result.elementId;
        }
    }

    // The run's own, found again by its id when a retry follows a version made
    const version = await step.do(
        "version",
        { retries: ONSHAPE_STEP_RETRIES },
        async () => {
            const marker = `[push ${instanceId}]`;
            const versions = await getVersions(await api(), workspace);
            const made =
                versions.find((each) => each.description?.includes(marker)) ??
                (await createVersion(
                    await api(),
                    workspace,
                    freshName(
                        `${bundle.branch} ${bundle.commit.slice(0, 7)}`,
                        new Set(versions.map((each) => each.name))
                    ),
                    `Pushed from ${bundle.branch} at ${bundle.commit} ${marker}`
                ));
            return {
                id: made.id,
                createdAt: made.createdAt ?? new Date().toISOString()
            };
        }
    );
    const atVersion = new InstancePath(documentId, version.id, "v");
    const versionTabs = await step.do(
        "version-tabs",
        { retries: ONSHAPE_STEP_RETRIES },
        async () =>
            (await getDocumentElements(await api(), atVersion)).map(toTab)
    );
    const microversions = new Map(
        versionTabs.map((tab) => [tab.id, tab.microversionId])
    );

    const read: Record<
        string,
        Record<string, { featureId: string; configuration: object }>
    > = {};
    for (const partSet of bundle.partSets) {
        read[partSet.set] = {};
        for (const [key, elementId] of Object.entries(built[partSet.set])) {
            const feature = partSet.studios[key].feature;
            read[partSet.set][key] = await step.do(
                `read-${partSet.set}-${key}`,
                { retries: ONSHAPE_STEP_RETRIES },
                async () => {
                    const at = ElementPath.fromInstance(atVersion, elementId);
                    const list = (await getFeatures(await api(), at)) as {
                        features: { featureId: string; featureType: string }[];
                    };
                    const found = list.features.find(
                        (each) => each.featureType === feature
                    );
                    if (found === undefined) {
                        throw new NonRetryableError(
                            `${tabNameOf(partSet, key)} has no ${feature}`
                        );
                    }
                    return {
                        featureId: found.featureId,
                        configuration: (await getConfiguration(
                            await api(),
                            at
                        )) as object
                    };
                }
            );
        }
    }

    const base = {
        schemaVersion: RELEASE_RECORD_SCHEMA_VERSION,
        commit: bundle.commit,
        releasedAt: version.createdAt,
        track: "branch",
        version: { branch: bundle.branch, commit: bundle.commit },
        source: { documentId, versionId: version.id }
    } as const;

    await step.do("store", async () => {
        const db = getDb(env.DB);
        for (const partSet of bundle.partSets) {
            const frontendTabs = await releasedFrontendTabs(db, partSet.set);
            const studios = Object.fromEntries(
                Object.entries(built[partSet.set]).map(([key, elementId]) => [
                    key,
                    {
                        ...partSet.studios[key],
                        frontendElementId: frontendTabs[key] ?? elementId,
                        elementId,
                        microversionId: microversions.get(elementId) ?? "",
                        ...read[partSet.set][key]
                    }
                ])
            );
            const record = parseReleaseRecord({
                ...base,
                kind: "parts",
                set: partSet.set,
                partFiles: partSet.partFiles,
                frontend: partSet.frontend,
                studios,
                catalog: partSet.catalog,
                renderSource: renderSourceOf(bundle, partSet)
            }) as PartSetRecord;
            for (const [key, studio] of Object.entries(record.studios)) {
                parseRecords(studio.records, `${partSet.set}/${key}`);
            }
            await storePartSet(db, env.PARTS, record);
        }

        const featuresDocument = env.FEATURESCRIPTS_DOCUMENT_ID;
        if (!featuresDocument || !bundle.features.length) return;
        const released = await db
            .select({ record: releases.record })
            .from(releases)
            .where(
                and(
                    eq(releases.kind, "featurescript"),
                    eq(releases.track, "released")
                )
            );
        const frontendTabOf = new Map(
            released.map(({ record }) => {
                const stored = record as StoredFeatureScript;
                return [stored.featureType, stored.frontendElementId] as const;
            })
        );
        const studios = pairTabs(
            versionTabs,
            bundle.features.map((feature) => feature.path)
        );
        for (const { path, ...feature } of bundle.features) {
            const tab = studios.get(path);
            if (tab === undefined) continue;
            const record = parseReleaseRecord({
                ...base,
                kind: "featurescript",
                ...feature,
                frontendElementId:
                    frontendTabOf.get(feature.featureType) ?? tab.id,
                elementId: tab.id,
                microversionId: tab.microversionId
            }) as FeatureScriptRecord;
            await storeFeatureScript(env, featuresDocument, record);
        }
    });

    const groups = await step.do("group", () =>
        ensureContributorGroups(
            env,
            {
                documentId,
                name: document.name,
                versionId: version.id,
                createdAt: new Date(version.createdAt).getTime()
            },
            [...new Set(bundle.partSets.map((partSet) => partSet.frontend))]
        )
    );
    await step.do("place", async () => {
        const byLibrary = new Map<LibraryId, string[]>();
        for (const { libraryId, groupId } of groups) {
            byLibrary.set(libraryId, [
                ...(byLibrary.get(libraryId) ?? []),
                groupId
            ]);
        }
        for (const [libraryId, groupIds] of byLibrary) {
            await requestReload(env, {
                libraryId,
                groupIds,
                sessionId,
                forceReload: false,
                placeOnly: true
            });
        }
    });

    return {
        partSets: bundle.partSets.map((partSet) => partSet.set),
        features: bundle.features.length,
        groups: groups.length
    };
}
