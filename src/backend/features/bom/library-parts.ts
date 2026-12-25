import { eq, inArray, sql } from "drizzle-orm";
import { chunkForInArray } from "../../db/chunk";
import { type Db } from "../../db/client";
import { configurations, insertables } from "../../db/schema";
import type { OnshapeBom } from "../../lib/onshape/types";
import { ParameterType } from "../configurations/contract";
import { QuantityType } from "../configurations/enums";
import { getLibraryDocumentIds } from "../library/db";
import { type LibraryParts, type LibraryTab } from "./bom";

/** Whether a configuration has a length to type in, read in SQL as `parameters` is large. */
const hasLengthParameter = sql<number>`exists (
    select 1 from json_each(${configurations.parameters}) as parameter
    where json_extract(parameter.value, '$.type') = ${ParameterType.QUANTITY}
    and json_extract(parameter.value, '$.quantityType') = ${QuantityType.LENGTH}
    and lower(json_extract(parameter.value, '$.name')) like '%length%'
)`;

/** What the app's libraries say of the parts in a BOM. */
export async function readLibraryParts(
    db: Db,
    bom: OnshapeBom
): Promise<LibraryParts> {
    const documentIds = await getLibraryDocumentIds(db);
    const elementIds = new Set<string>();
    for (const { itemSource } of bom.rows ?? []) {
        if (
            itemSource?.elementId &&
            documentIds.has(itemSource.documentId ?? "")
        ) {
            elementIds.add(itemSource.elementId);
        }
    }
    const tabs = new Map<string, LibraryTab>();
    for (const chunk of chunkForInArray([...elementIds])) {
        const rows = await db
            .select({
                elementId: insertables.elementId,
                vendors: insertables.vendors,
                hasLength: hasLengthParameter
            })
            .from(insertables)
            .leftJoin(
                configurations,
                eq(configurations.insertableId, insertables.id)
            )
            .where(inArray(insertables.elementId, chunk))
            .all();
        for (const row of rows) {
            tabs.set(row.elementId, {
                ...(row.vendors.length === 1 ? { vendor: row.vendors[0] } : {}),
                isCutToLength: Boolean(row.hasLength)
            });
        }
    }
    return { documentIds, tabs };
}
