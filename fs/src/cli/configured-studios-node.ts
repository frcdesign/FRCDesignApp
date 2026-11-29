/** The Node side of configured-studios.ts: writing where a definition's studios were released. */

import * as fs from "node:fs";
import { locationsPath, locationsText } from "./configured-studios.ts";

/** Records where a definition's studios were released: the library's document, and each one's tab. */
export function writeLocations(definition: string, documentId: string, elements: Readonly<Record<string, string>>): void {
    fs.writeFileSync(locationsPath(definition), locationsText(documentId, elements));
}
