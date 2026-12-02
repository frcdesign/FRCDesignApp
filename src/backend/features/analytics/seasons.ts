import { LibraryId } from "../library/library-id";
import { addDays } from "./day";

/** Usage is compared by season: a Jan–Apr competition's year is nothing like a calendar one. */
export enum Program {
    FRC = "FRC",
    FTC = "FTC"
}

/** Which competition each library serves. */
export const LIBRARY_PROGRAM: Record<LibraryId, Program> = {
    [LibraryId.FRC_DESIGN_LIB]: Program.FRC,
    [LibraryId.MKCAD]: Program.FRC,
    [LibraryId.CONFIG_LIB]: Program.FTC
};

/** Inclusive. FTC's season opens at its kickoff, and spans New Year. */
const SPANS: Record<
    Program,
    { startMonth: number; startDay: number; endMonth: number }
> = {
    [Program.FRC]: { startMonth: 1, startDay: 1, endMonth: 4 },
    [Program.FTC]: { startMonth: 9, startDay: 12, endMonth: 4 }
};

export interface Season {
    program: Program;
    /** Inclusive day keys: kickoff to the last day of the championship's month. */
    from: string;
    to: string;
    /** The championship's month as `YYYY-MM`, which is all its chart marker needs. */
    endMonth: string;
    /** The year it ends in: FTC's Sept 2026 – Apr 2027 is the 2027 season. */
    year: number;
    /** "2027" or "2026–27" — the season named without naming a program. */
    years: string;
    /** "FRC 2027" or "FTC 2026–27". */
    label: string;
}

/** Two digits, so a month reads as `03`: day keys are compared as text. */
function pad(value: number): string {
    return value.toString().padStart(2, "0");
}

/** Last day of a month, so a season's end never lands on the 31st of April. */
function endOfMonth(year: number, month: number): string {
    const next = new Date(Date.UTC(year, month, 1));
    next.setUTCDate(next.getUTCDate() - 1);
    return next.toISOString().slice(0, 10);
}

/** The season of the given program that ends in `year`. */
export function seasonOf(program: Program, year: number): Season {
    const { startMonth, startDay, endMonth } = SPANS[program];
    // A start month after the end month means the season opened last year.
    const startYear = startMonth > endMonth ? year - 1 : year;
    const years =
        startYear === year ? `${year}` : `${startYear}–${pad(year % 100)}`;
    return {
        program,
        from: `${startYear}-${pad(startMonth)}-${pad(startDay)}`,
        to: endOfMonth(year, endMonth),
        endMonth: `${year}-${pad(endMonth)}`,
        year,
        years,
        label: `${program} ${years}`
    };
}

/** The season containing `day`, or undefined between seasons. */
export function currentSeason(
    program: Program,
    day: string
): Season | undefined {
    const year = Number(day.slice(0, 4));
    // A January day belongs to a season opened the year before.
    for (const candidate of [
        seasonOf(program, year),
        seasonOf(program, year + 1)
    ]) {
        if (day >= candidate.from && day <= candidate.to) return candidate;
    }
    return undefined;
}

function previousSeason(season: Season): Season {
    return seasonOf(season.program, season.year - 1);
}

/** The most recent season that has already finished on `day`. */
export function lastCompleteSeason(program: Program, day: string): Season {
    const year = Number(day.slice(0, 4));
    for (const candidate of [
        seasonOf(program, year + 1),
        seasonOf(program, year)
    ]) {
        if (candidate.to < day) return candidate;
    }
    return seasonOf(program, year - 1);
}

interface SeasonWindow {
    /** The window to measure. */
    from: string;
    to: string;
    season: Season;
    /** Days elapsed, inclusive, so the baseline can be clipped to match. */
    elapsedDays: number;
    /** False when the season has finished and the window is the whole of it. */
    inProgress: boolean;
}

/** Inclusive day count between two keys. */
function daysBetween(from: string, to: string): number {
    const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
    return Math.round(ms / (24 * 3600 * 1000)) + 1;
}

/** Between seasons, the last complete one, or every May would show a collapse. */
export function seasonWindow(program: Program, day: string): SeasonWindow {
    const current = currentSeason(program, day);
    if (current === undefined) {
        const season = lastCompleteSeason(program, day);
        return {
            from: season.from,
            to: season.to,
            season,
            elapsedDays: daysBetween(season.from, season.to),
            inProgress: false
        };
    }
    return {
        from: current.from,
        to: day,
        season: current,
        elapsedDays: daysBetween(current.from, day),
        inProgress: true
    };
}

/** The same stretch of the previous season, so a half season compares to a half. */
export function baselineWindow(window: SeasonWindow): {
    from: string;
    to: string;
    season: Season;
} {
    const season = previousSeason(window.season);
    return {
        from: season.from,
        to: window.inProgress
            ? addDays(season.from, window.elapsedDays - 1)
            : season.to,
        season
    };
}

/** Every season of the program that overlaps the range, for chart bands. */
export function seasonsBetween(
    program: Program,
    from: string,
    to: string
): Season[] {
    const seasons: Season[] = [];
    const firstYear = Number(from.slice(0, 4));
    const lastYear = Number(to.slice(0, 4)) + 1;
    for (let year = firstYear; year <= lastYear; year++) {
        const season = seasonOf(program, year);
        if (season.to >= from && season.from <= to) seasons.push(season);
    }
    return seasons;
}
