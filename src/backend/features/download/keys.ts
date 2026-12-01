/** Where a generated part's STEP files are stored in `BLOB`, keyed as its thumbnails are. */
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY
} from "../configurations/contract";
import { type ThumbnailSubject } from "../thumbnails/keys";

/** Everything a STEP file is stored under, and what reconciliation scans. */
export const EXPORT_PREFIX = "exports/";

/** No configuration key encodes to `default`, which has no `=`. */
const DEFAULT_SEGMENT = "default";

export function exportKey(
    elementId: string,
    microversionId: string,
    configurationKey: ConfigurationKey = DEFAULT_CONFIGURATION_KEY
): string {
    const segment =
        configurationKey === DEFAULT_CONFIGURATION_KEY
            ? DEFAULT_SEGMENT
            : encodeURIComponent(configurationKey);
    return `${EXPORT_PREFIX}${elementId}/${microversionId}/${segment}.step`;
}

/** Undefined for a key it didn't write, which reconciliation then leaves alone. */
export function parseExportKey(key: string): ThumbnailSubject | undefined {
    if (!key.startsWith(EXPORT_PREFIX)) {
        return undefined;
    }
    const [elementId, microversionId, file, ...rest] = key
        .slice(EXPORT_PREFIX.length)
        .split("/");
    if (rest.length > 0 || !elementId || !microversionId || !file) {
        return undefined;
    }
    return { elementId, microversionId };
}
