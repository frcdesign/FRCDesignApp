/** The app inside SOLIDWORKS and Fusion; see docs/architecture/cad.md. A leaf the frontend imports. */

/** A CAD program whose add-in shows the app. */
export enum CadHost {
    SOLIDWORKS = "solidworks",
    FUSION = "fusion"
}

/** What `fs render` measured of a part, as the add-in sets it on the one it makes. */
export interface CadPartInfo {
    name?: string;
    vendor?: string;
    partNumber?: string;
    material?: string;
    /** Where to buy it. */
    url?: string;
    /** In kilograms. */
    mass?: number;
}

/** `POST /api/cad-part/insertable/:insertableId`. */
export interface CadPartOut {
    /** Names the configuration, the same in every release, so an add-in reuses the part it already made of it. */
    fileKey: string;
    /** Where its STEP file is, once the server holds one. */
    stepUrl: string;
    /** Absent until the server holds one; the browser that renders the part has its own. */
    info?: CadPartInfo;
}

/** The part of a configuration's metadata file an add-in uses. */
export function toCadPartInfo(metadata: unknown): CadPartInfo {
    const { parts } = metadata as {
        parts?: (CadPartInfo & { description?: string })[];
    };
    const part = parts?.[0];
    return {
        name: part?.name,
        vendor: part?.vendor,
        partNumber: part?.partNumber,
        material: part?.material,
        // A part from no one vendor is described in words
        url: part?.description?.startsWith("https://")
            ? part.description
            : undefined,
        mass: part?.mass
    };
}

/** A part with flat and round decals, in staging's static files, for trying a change to an add-in. */
export const CAD_TEST_PART = {
    step: "/cad/test-part.step",
    metadata: "/cad/test-part.json",
    mesh: "/cad/test-part-mesh.json"
};

/** Each add-in, among the app's static files (`scripts/cad-addins.ts`). */
export const CAD_DOWNLOADS: Record<CadHost, string> = {
    [CadHost.SOLIDWORKS]: "/cad/FRCDesignApp-SOLIDWORKS.exe",
    [CadHost.FUSION]: "/cad/FRCDesignApp-Fusion.zip"
};

/** A robot on its way from an add-in to Aster goes in pieces a request can hold. */
export const TRANSFER_PIECE_BYTES = 50_000_000;
export const MAX_TRANSFER_PIECES = 8;

/** `GET /api/cad-transfer/:transferId`. */
export interface TransferOut {
    /** Whether a browser is ready to receive it. */
    isClaimed: boolean;
    /** How many it's in, once all of them are there. */
    pieces?: number;
}
