import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import { m } from "../../paraglide/messages";
import { formatLength } from "./format-length";
import type { Plate } from "./plates";

/** The assembly a plate is in, how thick it is, and how many there are if there's more than one. */
export function plateSummary(
    { shape, parts }: Plate,
    { entry }: ScenePart,
    units: AssemblyScene["units"]
): string {
    const around = entry.slice(0, Math.max(entry.lastIndexOf("/"), 0));
    const count = parts.length;
    return [
        labelOf(around),
        formatLength(shape.thickness / 1000, units),
        count > 1 && m.plateReviewCopies({ count })
    ]
        .filter(Boolean)
        .join(" · ");
}
