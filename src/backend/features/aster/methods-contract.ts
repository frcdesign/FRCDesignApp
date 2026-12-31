/** What the frontend and the command share of past robots and their proven methods: a leaf, as `contract.ts` is. */
import type { TopicId } from "../../../../skill/src/assembly/topics.ts";
import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import { type FirstTeam, Program } from "../teams/contract";

/** FIRST's first. */
export const FIRST_SEASON = 1992;
export const MAX_TEAM_NUMBER = 99_999;
export const MAX_RESULTS_LENGTH = 200;
export const MAX_ROBOT_METHODS = 50;
export const MAX_METHOD_TITLE_LENGTH = 80;
export const MAX_METHOD_TEXT_LENGTH = 1000;
export const MAX_URL_LENGTH = 1000;
/** A method as it's sent, with its picture in base 64. */
export const MAX_METHOD_BYTES = 5_000_000;
export const MAX_LISTED_METHODS = 200;

/** What makes a robot a past one: that it was built and played. `PUT /api/designs/:designId/record`. */
export interface DesignRecord {
    /** The year it played in. */
    season: number;
    /** The number of the team that built it, when it isn't the robot's own. Its methods are then read from its CAD. */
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

/** Where the app shows a robot, one of its assemblies, or some parts in it. */
export function modelPath(
    robotId: string,
    { file, parts, view }: Pick<ProvenMethod, "file" | "parts" | "view"> = {}
): string {
    const search = new URLSearchParams();
    if (file) search.set("assembly", file);
    if (view) search.set("view", view);
    // A view picks out its own
    else if (parts) search.set("parts", parts.join(","));
    return `/aster/${robotId}${search.size ? `?${search.toString()}` : ""}`;
}

/** `POST /api/designs/:designId/methods`, and `PUT` to one. */
export interface MethodIn {
    topic: TopicId;
    title: string;
    /** What it is, and why it held up. On another team's robot, what its CAD shows. */
    works: string;
    /** What it cost them, or what they'd do differently. On another team's robot, what to weigh. */
    change: string;
    /** Where it is in their CAD. */
    url?: string;
    /** The robot's assembly that shows it. */
    file?: string;
    /** A new JPEG in base 64, or `keep` for the one it has. */
    picture?: string;
}

export const KEEP_PICTURE = "keep";

/** Methods written up elsewhere, to add to a robot at once. Each is sent as it is. */
export interface MethodsFile {
    methods: MethodIn[];
}

/** One way a team solved something on a robot that played. */
export interface ProvenMethod extends Omit<MethodIn, "picture"> {
    id: string;
    /** Its picture's hash. */
    picture?: string;
    /** What to point out in `file`: parts, or assemblies in it. */
    parts?: string[];
    /** The view of `file` that shows it best, in place of `parts`. */
    view?: ViewId;
    robot: {
        id: string;
        name: string;
        /** Absent for the robot of someone on their own. */
        team?: FirstTeam;
        isPublic: boolean;
    } & DesignRecord;
    /** Whether an admin has let every team see it. */
    isApproved: boolean;
    /** When it was last written, in ISO 8601. */
    at: string;
}

/** `GET /api/methods?topic=`, `GET /api/designs/:designId/methods`, and what each change to them answers. */
export interface MethodsOut {
    /** The newest season first. */
    methods: ProvenMethod[];
    /** Whether the caller decides which every team sees. */
    canApprove: boolean;
}

/** `POST /api/methods/:methodId/approval`. */
export interface MethodApprovalIn {
    isApproved: boolean;
    /** Its `at`, so that nobody approves what they haven't read. */
    at: string;
}
