import {
    type DesignRecord,
    FIRST_SEASON
} from "@backend/features/aster/methods-contract";
import { m } from "../../paraglide/messages";

/** A record as it's typed. */
export interface RecordValues {
    season: number | string;
    results: string;
    cadUrl: string;
}

export function latestSeason(): number {
    return new Date().getFullYear() + 1;
}

export function toRecordValues(record?: DesignRecord): RecordValues {
    return {
        season: record?.season ?? new Date().getFullYear(),
        results: record?.results ?? "",
        cadUrl: record?.cadUrl ?? ""
    };
}

/** Absent while it isn't ready to save. */
export function fromRecordValues(
    values: RecordValues
): DesignRecord | undefined {
    const season = Number(values.season);
    const isSeason =
        Number.isInteger(season) &&
        season >= FIRST_SEASON &&
        season <= latestSeason();
    if (!isSeason || urlProblem(values.cadUrl)) return undefined;
    return {
        season,
        results: values.results.trim() || undefined,
        cadUrl: values.cadUrl.trim() || undefined
    };
}

/** What's wrong with a link that may be left out. */
export function urlProblem(text: string): string | undefined {
    const url = text.trim();
    if (!url || (URL.canParse(url) && new URL(url).protocol === "https:")) {
        return undefined;
    }
    return m.asterUrlInvalid();
}
