import type { DesignVersion } from "@backend/features/aster/contract";
import { m } from "../../paraglide/messages";

export function versionLabel({
    number,
    name
}: Pick<DesignVersion, "number" | "name">): string {
    return name ?? m.asterVersion({ number });
}
