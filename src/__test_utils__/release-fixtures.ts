/**
 * A part set's release record, as `fs release` would post it for staging: the
 * fasteners' nut studio, and a second built from the same definition, released
 * from the backend's version for the test group's document.
 */
import type {
    FeatureScriptRecord,
    PartSetRecord,
    StudioRecord
} from "../../fs/src/cli/release-record.ts";
import { NUT_MANIFEST, NUT_TAB } from "./generated-fixtures";
import { TEST_GROUP_ID } from "./seed";

/** The test group's document, which the record names as its frontend. */
export const RELEASE_FRONTEND = `doc-${TEST_GROUP_ID}`;
export const RELEASE_SOURCE = { documentId: "backend", versionId: "bv-1" };
export const RELEASE_PART_FILES = "fasteners/v1.0.0";
export const RELEASED_AT = "2026-11-30T12:00:00.000+00:00";

export function releasedStudio(
    overrides: Partial<StudioRecord> = {}
): StudioRecord {
    const { feature, mateConnector, configuration, records } =
        NUT_MANIFEST.studios.nut;
    return {
        name: "Nylock Nut",
        feature,
        mateConnector,
        frontendElementId: NUT_TAB,
        elementId: "backend-nut",
        microversionId: "mv-nut",
        featureId: "nut-feature",
        configuration,
        records,
        ...overrides
    };
}

export function partSetRecord(
    overrides: Partial<PartSetRecord> = {}
): PartSetRecord {
    return {
        schemaVersion: 1,
        commit: "abc123",
        releasedAt: RELEASED_AT,
        kind: "parts",
        track: "released",
        version: "1.0.0",
        source: RELEASE_SOURCE,
        set: "fasteners",
        partFiles: RELEASE_PART_FILES,
        frontend: RELEASE_FRONTEND,
        studios: {
            nut: releasedStudio(),
            locknut: releasedStudio({
                name: "Lock Nut",
                frontendElementId: "LOCKNUT_TAB",
                elementId: "backend-locknut",
                microversionId: "mv-locknut",
                featureId: "locknut-feature"
            })
        },
        catalog: { sizes: [{ id: "NO_10_32" }] },
        renderSource: { release: RELEASE_PART_FILES, files: {}, studios: {} },
        ...overrides
    } as PartSetRecord;
}

export const FEATURE_ICON =
    "<svg xmlns='http://www.w3.org/2000/svg'><path d='M0 0h1'/></svg>";

/**
 * Multi extrude's release record, as `fs release` would post it for staging:
 * from the backend's version, placed on the frontend tab `extrude`.
 */
/** The example Part Studio a FeatureScript's record names, with each thumbnail's bytes as its size. */
export const FEATURE_EXAMPLE = {
    workspaceId: "fw",
    elementId: "extrude-example",
    microversionId: "fmv-example",
    thumbnails: { small: btoa("small"), large: btoa("large") }
};

export function featureScriptRecord(
    overrides: Partial<FeatureScriptRecord> = {}
): FeatureScriptRecord {
    return {
        schemaVersion: 1,
        commit: "abc123",
        releasedAt: RELEASED_AT,
        kind: "featurescript",
        track: "released",
        version: "2.0.0",
        source: RELEASE_SOURCE,
        featureType: "multiExtrude",
        name: "Multi extrude",
        description: "Extrudes many.",
        sourceUrl:
            "https://github.com/frcdesign/FRCDesignApp/blob/main/featurescripts/released/multiExtrude.fs",
        autoAssembly: false,
        simplification: false,
        frontendElementId: "extrude",
        elementId: "backend-extrude",
        microversionId: "bmv-extrude",
        icon: FEATURE_ICON,
        example: FEATURE_EXAMPLE,
        ...overrides
    } as FeatureScriptRecord;
}
