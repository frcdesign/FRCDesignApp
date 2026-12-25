/** Measures a Part Studio's parts for the cut list, with the lambda in `cut-scan.fs`. */
import { sha256Hex } from "../../lib/hash";
import { kvStore, putQuietly } from "../../lib/kv-store";
import { type OnshapeApi } from "../../lib/onshape/client";
import { evaluateScript } from "../auto-assembly/scan";
import { type BomStudio, type MeasuredPart } from "./contract";
import { toMeasuredParts } from "./measure";
import CUT_SCAN_SOURCE from "./cut-scan.fs?raw";

export const CUT_SCAN = CUT_SCAN_SOURCE.trim();

/** Bumped when the scan or how it's read changes, so no cached answer is an older one's. */
const CUT_SCAN_VERSION = 1;

/** A month: a key is never stale, so this only bounds what's kept. */
const CUT_SCAN_TTL_SECONDS = 30 * 24 * 60 * 60;

const measuredStudios = kvStore<MeasuredPart[]>("bom-cuts", {
    ttlSeconds: CUT_SCAN_TTL_SECONDS
});

/** What pins the studio's geometry; undefined for a workspace at whatever edit it's on. */
function pinOf(studio: BomStudio): string | undefined {
    const { instanceType, instanceId, elementMicroversionId } = studio;
    if (instanceType !== "w") {
        return `${instanceType}/${instanceId}`;
    }
    return elementMicroversionId && `e/${elementMicroversionId}`;
}

/** A studio's parts, from the cache where this edit and configuration of it was measured before. */
export async function measureStudio(
    client: OnshapeApi,
    kv: KVNamespace,
    studio: BomStudio
): Promise<MeasuredPart[]> {
    const pin = pinOf(studio);
    const key = [
        studio.documentId,
        pin ?? "",
        studio.elementId,
        studio.configuration ?? ""
    ].join("|");
    // A configuration can be longer than KV's 512 byte keys
    const id = `v${CUT_SCAN_VERSION}|${await sha256Hex(key)}`;
    const cached = pin ? await measuredStudios.get(kv, id) : undefined;
    if (cached) {
        return cached;
    }
    const parts = toMeasuredParts(
        await evaluateScript(
            client,
            {
                path: studio,
                configuration: studio.configuration,
                elementMicroversionId: studio.elementMicroversionId,
                key
            },
            CUT_SCAN,
            "cut scan"
        )
    );
    if (pin) {
        await putQuietly(measuredStudios, kv, id, parts);
    }
    return parts;
}
