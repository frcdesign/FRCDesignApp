import type {
    MissingFilesOut,
    PublishIn,
    PublishOut
} from "@backend/features/aster/contract";
import type { UploadedRobot } from "./uploaded-robot";
import { fromApiErrorBody } from "../../lib/errors";
import { takeTurns } from "../../lib/take-turns";

const UPLOADS_AT_ONCE = 4;

interface UploadAs {
    /** A robot's own upload key. */
    key?: string;
    /** What names the robot and the job it's for, without a key. */
    query?: Record<string, string>;
}

/** What a version says of itself, beside what's in it. */
type About = Pick<PublishIn, "note" | "base" | "comments" | "renames">;

/** Makes what was built its robot's newest version, as `assembly publish` does. */
export async function uploadRobot(
    { manifest, source, files }: UploadedRobot,
    { key, query = {} }: UploadAs,
    about: About = {}
): Promise<PublishOut> {
    const search = new URLSearchParams(query).toString();
    const send = async (method: string, path: string, body: BodyInit) => {
        const isJson = typeof body === "string";
        const response = await fetch(`/api/aster-upload/${path}?${search}`, {
            method,
            headers: {
                ...(key && { Authorization: `Bearer ${key}` }),
                "Content-Type": isJson
                    ? "application/json"
                    : "application/octet-stream"
            },
            body
        });
        return checked(response);
    };
    const asked = JSON.stringify({
        files: [...files.keys()],
        base: about.base
    });
    const response = await send("POST", "missing", asked);
    const { missing } = (await response.json()) as MissingFilesOut;
    const inTurn = takeTurns(UPLOADS_AT_ONCE);
    await Promise.all(
        missing.map((hash) =>
            inTurn(() => send("PUT", `files/${hash}`, files.get(hash)!))
        )
    );
    const version: PublishIn = { ...manifest, source, ...about };
    const published = await send("POST", "publish", JSON.stringify(version));
    return (await published.json()) as PublishOut;
}

export async function checked(response: Response): Promise<Response> {
    if (response.ok) return response;
    const body: unknown = await response.json().catch(() => undefined);
    throw fromApiErrorBody(body);
}
