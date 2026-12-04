/**
 * Exports a Part Studio or Assembly of a document version as one STEP file, for measuring (`measure-solids.ts`). It
 * reads Onshape with the usual keys (`.env`): ask before running it.
 *
 *     npx tsx fs/src/cli/export-step.ts list <documentId> <versionId>
 *     npx tsx fs/src/cli/export-step.ts <documentId> <versionId> <elementId> <out.step> [configuration]
 *
 * `configuration` is Onshape's encoded form, such as `Motor=KRAKEN;Layout=A`.
 */

import { writeFileSync } from "node:fs";
import { config as loadDotenv } from "dotenv";
import { makeKeyApi } from "../onshape-api/api.ts";
import { scriptArguments } from "./definitions.ts";
import { findDotenv } from "./main.ts";

interface Translation {
    id: string;
    requestState: "ACTIVE" | "DONE" | "FAILED";
    failureReason?: string;
    resultExternalDataIds?: string[];
}

interface Element {
    id: string;
    name: string;
    elementType: string;
}

const POLL_MS = 2000;
const TIMEOUT_MS = 10 * 60 * 1000;

const script = scriptArguments(import.meta.url);
if (script !== null) {
    const dotenv = findDotenv();
    if (dotenv !== null) loadDotenv({ path: dotenv, quiet: true });
    const api = makeKeyApi(process.env, { anonymous: false });
    if (script[0] === "list" && script.length === 3) {
        const elements = (await api.get(`/documents/d/${script[1]}/v/${script[2]}/elements`)) as Element[];
        for (const element of elements.filter((each) => each.elementType === "PARTSTUDIO" || each.elementType === "ASSEMBLY")) {
            console.log(`${element.id}\t${element.elementType}\t${element.name}`);
        }
        process.exit(0);
    }
    if (script.length < 4) {
        console.error("Usage: export-step.ts list <documentId> <versionId>\n       export-step.ts <documentId> <versionId> <elementId> <out.step> [configuration]");
        process.exit(1);
    }
    const [documentId, versionId, elementId, out, configuration] = script as [string, string, string, string, string | undefined];
    const elements = (await api.get(`/documents/d/${documentId}/v/${versionId}/elements`)) as Element[];
    const element = elements.find((each) => each.id === elementId);
    if (element === undefined) throw new Error(`The version has no element ${elementId}`);
    const route = element.elementType === "ASSEMBLY" ? "assemblies" : "partstudios";
    let translation = (await api.post(`/${route}/d/${documentId}/v/${versionId}/e/${elementId}/translations`, {
        formatName: "STEP",
        storeInDocument: false,
        grouping: true,
        destinationName: element.name,
        ...(configuration ? { configuration } : {})
    })) as Translation;
    const start = Date.now();
    while (translation.requestState === "ACTIVE") {
        if (Date.now() - start > TIMEOUT_MS) throw new Error(`The export of ${element.name} didn't finish`);
        await new Promise((resolve) => setTimeout(resolve, POLL_MS));
        translation = (await api.get(`/translations/${translation.id}`)) as Translation;
    }
    const [dataId] = translation.resultExternalDataIds ?? [];
    if (translation.requestState !== "DONE" || dataId === undefined) throw new Error(`The export of ${element.name} failed: ${translation.failureReason}`);
    const bytes = (await api.get(`/documents/d/${documentId}/externaldata/${dataId}`, { raw: true })) as Uint8Array;
    writeFileSync(out, bytes);
    console.log(`${element.name} -> ${out} (${bytes.length} bytes)`);
    process.exit(0);
}
