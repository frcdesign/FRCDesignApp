import type { StudioVersion } from "@backend/features/studio/contract";
import { m } from "../../paraglide/messages";

export function versionLabel({
    number,
    name
}: Pick<StudioVersion, "number" | "name">): string {
    return name ?? m.studioVersion({ number });
}
