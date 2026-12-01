/**
 * Regenerates the committed reference copy of the Onshape API definition:
 *
 *     npx tsx fs/src/onshape-api/reference/generate.ts [--spec openapi.json]
 *
 * Downloads Onshape's OpenAPI definition (the one behind the Glassworks API explorer), unsigned, and
 * writes openapi.json beside this file, trimmed to the operations in OPERATIONS and the schemas they
 * reach. Nothing imports the output: it's there to read, and to diff against when Onshape changes the
 * API. The types the code uses are hand-written in `../types.ts`.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { jsonDumps } from "../../util/text.ts";

const SPEC_URL = "https://cad.onshape.com/api/openapi";
const OUTPUT = fileURLToPath(new URL("./openapi.json", import.meta.url));

type Json = any;

// (method, path) of every operation onshape-api calls
const OPERATIONS: [string, string][] = [
    ["get", "/documents/d/{did}/{wvm}/{wvmid}/contents"],
    ["get", "/documents/d/{did}/{wvm}/{wvmid}/elements"],
    ["get", "/documents/d/{did}/versions"],
    ["get", "/documents/{did}"],
    ["delete", "/elements/d/{did}/w/{wid}/e/{eid}"],
    ["post", "/documents/d/{did}/versions"],
    ["post", "/featurestudios/d/{did}/w/{wid}"],
    ["get", "/featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}"],
    ["post", "/featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}"],
    ["get", "/featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}/featurespecs"],
    ["post", "/blobelements/d/{did}/w/{wid}"],
    ["post", "/blobelements/d/{did}/w/{wid}/e/{eid}"],
    ["get", "/blobelements/d/{did}/w/{wid}/e/{eid}"],
    ["get", "/documents/d/{did}/workspaces"],
    ["post", "/documents/d/{did}/workspaces"],
    ["delete", "/documents/d/{did}/workspaces/{wid}"],
    ["post", "/documents/{did}/workspaces/{wid}/merge"]
];

// Polymorphic base schemas whose subtypes (from their discriminator mapping) are kept: subtypes
// extend their base with allOf, so they're otherwise unreachable.
const POLYMORPHIC_BASES = ["BTGroupOrElementReference-2205"];

// Fields trimmed because they pull in large schema trees we don't use. A field re-declared on a
// schema's allOf bases is trimmed there too.
const OMIT: Record<string, string[]> = {
    BTDocumentElementInfo: ["thumbnailInfo", "applicationTarget"],
    BTVersionInfo: ["creator", "lastModifier", "thumbnail"],
    "BTFeatureSpecsResponse-664": ["featureSpecs"]
};

// Schemas whose full (huge) definition isn't worth keeping; replaced by a stub.
const STUBS: Record<string, string> = {
    "BTFeatureSpec-129": "A feature's specification. We only read featureTypeName."
};

async function loadSpec(path: string | undefined): Promise<Json> {
    if (path) return JSON.parse(readFileSync(path, "utf-8"));
    const response = await fetch(SPEC_URL);
    if (!response.ok) throw new Error(`Failed to download ${SPEC_URL}: ${response.status}`);
    return response.json();
}

export function trim(spec: Json): Json {
    const schemas = spec.components.schemas as Record<string, Json>;
    for (const [name, fields] of Object.entries(OMIT)) {
        const schema = schemas[name];
        if (!schema) continue;
        for (const bag of [schema, ...(schema.allOf ?? [])]) {
            for (const field of fields) if (bag.properties) delete bag.properties[field];
        }
    }

    const paths: Record<string, Record<string, Json>> = {};
    for (const [method, path] of OPERATIONS) {
        (paths[path] ??= {})[method] = spec.paths[path][method];
    }

    const kept: Record<string, Json> = {};
    const visit = (node: unknown): void => {
        if (Array.isArray(node)) node.forEach(visit);
        else if (node !== null && typeof node === "object") {
            const ref = (node as Json).$ref;
            if (typeof ref === "string" && ref.startsWith("#/components/schemas/")) keep(ref.split("/").pop()!);
            Object.values(node).forEach(visit);
        }
    };
    const keep = (name: string): void => {
        if (name in kept || !(name in schemas)) return;
        if (name in STUBS) {
            kept[name] = { type: "object", description: STUBS[name] };
            return;
        }
        kept[name] = schemas[name];
        visit(schemas[name]);
        if (POLYMORPHIC_BASES.includes(name)) {
            for (const subtype of Object.values(schemas[name].discriminator?.mapping ?? {})) {
                keep((subtype as string).split("/").pop()!);
            }
        }
    };

    visit(paths);
    if (OMIT["BTFeatureSpecsResponse-664"]?.includes("featureSpecs")) {
        // Keep a stub for featureSpecs, which is all we read
        const response = kept["BTFeatureSpecsResponse-664"];
        (response.properties ??= {}).featureSpecs ??= {
            type: "array",
            items: { $ref: "#/components/schemas/BTFeatureSpec-129" }
        };
        keep("BTFeatureSpec-129");
    }

    const byName = (record: Record<string, Json>): Record<string, Json> =>
        Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]]));
    return {
        openapi: spec.openapi,
        info: {
            title: spec.info.title,
            version: spec.info.version,
            description: `Trimmed from ${SPEC_URL} by fs/src/onshape-api/reference/generate.ts. Do not edit.`
        },
        paths: byName(paths),
        components: { schemas: byName(kept) }
    };
}

async function main(): Promise<void> {
    const { values } = parseArgs({ options: { spec: { type: "string" } } });
    const trimmed = trim(await loadSpec(values.spec));
    writeFileSync(OUTPUT, jsonDumps(trimmed, 2) + "\n");
    console.log(
        `Wrote ${Object.keys(trimmed.paths).length} paths and ${Object.keys(trimmed.components.schemas).length} schemas to ${OUTPUT}.`
    );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
