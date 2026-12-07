/** The Node side of configured-studios.ts: writing where a definition's studios were released. */

import * as fs from "node:fs";
import { type Locations, locationsPath, locationsText } from "./configured-studios.ts";

/** Records where a definition's studios were released: in its frontend, and in the backend. */
export function writeLocations(definition: string, frontend: Locations, backend?: Locations): void {
    fs.writeFileSync(locationsPath(definition), locationsText(frontend, backend));
}
