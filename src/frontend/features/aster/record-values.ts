import {
    type DesignRecord,
    FIRST_SEASON,
    MAX_TEAM_NUMBER
} from "@backend/features/aster/methods-contract";
import {
    type FirstTeam,
    Program,
    teamLabel
} from "@backend/features/teams/contract";
import { m } from "../../paraglide/messages";

/** A record as it's typed. */
export interface RecordValues {
    season: number | string;
    builtBy: number | string;
    results: string;
    cadUrl: string;
}

export function latestSeason(): number {
    return new Date().getFullYear() + 1;
}

export function toRecordValues(record?: DesignRecord): RecordValues {
    return {
        season: record?.season ?? new Date().getFullYear(),
        builtBy: record?.builtBy ?? "",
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
    const builtBy = Number(values.builtBy);
    const isTeam =
        Number.isInteger(builtBy) && builtBy >= 0 && builtBy <= MAX_TEAM_NUMBER;
    if (!isSeason || !isTeam || urlProblem(values.cadUrl)) return undefined;
    return {
        season,
        builtBy: builtBy || undefined,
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

/** The team whose robot it is: the one that built it, where that's another. */
export function robotTeamLabel(
    team: FirstTeam | undefined,
    record: Pick<DesignRecord, "builtBy"> | undefined
): string | undefined {
    if (record?.builtBy !== undefined)
        return builtByLabel(team, record.builtBy);
    return team && teamLabel(team);
}

/** Whose robot it is, under its name wherever it's introduced: "Citrus Circuits - 1678". */
export function robotTeamLine(
    team: FirstTeam | undefined,
    record: Pick<DesignRecord, "builtBy" | "builtByName"> | undefined
): string | undefined {
    const isOthers = record?.builtBy !== undefined;
    const name = isOthers ? record.builtByName : team?.name;
    const number = isOthers ? record.builtBy : team?.number;
    return name && number !== undefined
        ? m.asterTeamLine({ name, number: String(number) })
        : robotTeamLabel(team, record);
}

/** When it played and the best it did, under its team. */
export function seasonLine({
    season,
    results
}: Pick<DesignRecord, "season" | "results">): string {
    return results
        ? m.asterSeasonLine({ season: String(season), result: results })
        : m.asterSeasonOf({ season: String(season) });
}

/** The team that built another's robot, which plays in the same program: FRC's, on no team. */
function builtByLabel(team: FirstTeam | undefined, builtBy: number): string {
    return `${team?.program ?? Program.FRC} ${builtBy}`;
}

/** Only a robot's own team can say why something worked. */
export function worksLabel({ builtBy }: Pick<DesignRecord, "builtBy">): string {
    return builtBy === undefined ? m.asterMethodWorks() : m.asterMethodWhat();
}

export function changeLabel({
    builtBy
}: Pick<DesignRecord, "builtBy">): string {
    return builtBy === undefined ? m.asterMethodChange() : m.asterMethodWeigh();
}
