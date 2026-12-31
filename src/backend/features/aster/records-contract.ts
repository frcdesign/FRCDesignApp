/** What the frontend and the command share of past robots: a leaf, as `contract.ts` is. */
import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import { type FirstTeam, Program } from "../teams/contract";

/** FIRST's first. */
export const FIRST_SEASON = 1992;
export const MAX_TEAM_NUMBER = 99_999;
export const MAX_RESULTS_LENGTH = 200;
export const MAX_URL_LENGTH = 1000;

/** What makes a robot a past one: that it was built and played. `PUT /api/designs/:designId/record`. */
export interface DesignRecord {
    /** The year it played in. */
    season: number;
    /** The number of the team that built it, when it isn't the robot's own. What's said of it is then read from its CAD. */
    builtBy?: number;
    /** That team's name, which only a library robot says. */
    builtByName?: string;
    /** The best it did. */
    results?: string;
    /** Where its CAD is. */
    cadUrl?: string;
}

/** Its team's season on The Blue Alliance, which has FRC alone. A robot on no team is taken as FRC's. */
export function blueAllianceUrl(
    team: FirstTeam | undefined,
    { season, builtBy }: DesignRecord
): string | undefined {
    const number = builtBy ?? team?.number;
    if (number === undefined || (team && team.program !== Program.FRC)) {
        return undefined;
    }
    return `https://www.thebluealliance.com/team/${number}/${season}`;
}

/** Some of a robot to open it at. */
export interface ShownModel {
    /** The assembly. The whole robot without. */
    file?: string;
    /** What to point out in it: parts, or assemblies. */
    parts?: string[];
    /** The view that shows it best, in place of `parts`. */
    view?: ViewId;
    /** The pose to open it in, by its name. */
    pose?: string;
}

/** Where the app shows a robot, one of its assemblies, or some parts in it. */
export function modelPath(
    robotId: string,
    { file, parts, view, pose }: ShownModel = {}
): string {
    const search = new URLSearchParams();
    if (file) search.set("assembly", file);
    if (pose) search.set("pose", pose);
    if (view) search.set("view", view);
    // A view picks out its own
    else if (parts) search.set("parts", parts.join(","));
    return `/aster/${robotId}${search.size ? `?${search.toString()}` : ""}`;
}
