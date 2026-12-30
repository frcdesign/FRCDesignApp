/** What the frontend and the command share of past robots and their proven methods: a leaf, as `contract.ts` is. */
import type { TopicId } from "../../../../skill/src/assembly/topics.ts";
import type { FirstTeam } from "../teams/contract";

/** FIRST's first. */
export const FIRST_SEASON = 1992;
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
    /** How it did, in its team's words. */
    results?: string;
    /** Where its CAD is. */
    cadUrl?: string;
}

/** `POST /api/designs/:designId/methods`, and `PUT` to one. */
export interface MethodIn {
    topic: TopicId;
    title: string;
    /** What it is, and why it held up. */
    works: string;
    /** What it cost them, or what they'd do differently. */
    change: string;
    /** Where it is in their CAD. */
    url?: string;
    /** The robot's assembly that shows it. */
    file?: string;
    /** A new JPEG in base 64, or `keep` for the one it has. */
    picture?: string;
}

export const KEEP_PICTURE = "keep";

/** One way a team solved something on a robot that played. */
export interface ProvenMethod extends Omit<MethodIn, "picture"> {
    id: string;
    /** Its picture's hash. */
    picture?: string;
    robot: {
        id: string;
        name: string;
        team: FirstTeam;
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
