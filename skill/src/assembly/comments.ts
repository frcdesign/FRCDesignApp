import { randomBytes } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { basename, join } from "node:path";
import { z } from "zod";
import { PartsError } from "../library.ts";
import {
    type Author,
    type Comment,
    IS_TAKEN,
    isStillWorking,
    isTeamsToResolve,
    type NewComment,
    NOT_OPEN,
    TEAMS_TO_RESOLVE
} from "./comment.ts";
import { about, commentType, extras, type Reply } from "./comment-schema.ts";
import type { Assembly } from "./load.ts";
import { partsNamed } from "./names.ts";
import { relinkAbout, relinkExtras, type Rename } from "./relink.ts";

const ID = /^[a-z0-9]{8}$/;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const saved = z.strictObject({
    format: z.literal(1),
    status: z.enum(["open", "resolved"]),
    type: commentType.default("change"),
    ...about,
    messages: z
        .array(
            z.strictObject({
                by: z.enum(["team", "ai"]),
                at: z.iso.datetime(),
                text: z.string(),
                ...extras
            })
        )
        .min(1)
});
type Saved = z.infer<typeof saved>;

/** The folder of an assembly's comments: `arm.comments` beside `arm.assembly.json`. */
export function commentsFolder(path: string): string {
    return `${path.replace(/(\.assembly)?\.json$/, "")}.comments`;
}

/** An assembly's own comments, the oldest first. */
export function readComments(path: string): Comment[] {
    const folder = commentsFolder(path);
    if (!existsSync(folder)) return [];
    return readdirSync(folder)
        .filter((name) => name.endsWith(".json"))
        .map((name) => basename(name, ".json"))
        .filter((id) => ID.test(id))
        .map((id) => withId(path, id, readSaved(path, id)))
        .sort((a, b) => (a.messages[0].at < b.messages[0].at ? -1 : 1));
}

export function picturePath(path: string, id: string): string | undefined {
    const file = join(commentsFolder(path), `${id}.png`);
    return ID.test(id) && existsSync(file) ? file : undefined;
}

export function addComment(
    path: string,
    {
        text,
        type = "auto",
        detail,
        parts,
        drawnOn,
        pin,
        tagged,
        pose,
        moved,
        view
    }: NewComment,
    by: Author,
    picture?: Buffer
): Comment {
    if (picture && !picture.subarray(0, PNG.length).equals(PNG)) {
        throw new PartsError("A comment's picture has to be a PNG");
    }
    const id = randomBytes(8)
        .reduce((name, byte) => name + (byte % 36).toString(36), "")
        .slice(0, 8);
    const comment: Saved = {
        format: 1,
        status: "open",
        type,
        detail,
        parts,
        drawnOn,
        pin,
        tagged,
        pose,
        moved,
        view,
        messages: [{ by, at: new Date().toISOString(), text }]
    };
    mkdirSync(commentsFolder(path), { recursive: true });
    // First, since a comment is seen once its own file is there
    if (picture) {
        writeFileSync(join(commentsFolder(path), `${id}.png`), picture);
    }
    save(path, id, comment);
    return withId(path, id, comment);
}

export function replyTo(
    path: string,
    id: string,
    { text, status, parts, options }: Reply,
    by: Author
): Comment {
    const before = readSaved(path, id);
    if (
        by === "ai" &&
        status === "resolved" &&
        isTeamsToResolve(before.type, before.messages[0].by)
    ) {
        throw new PartsError(TEAMS_TO_RESOLVE);
    }
    const at = new Date().toISOString();
    const comment: Saved = {
        ...before,
        status: status ?? before.status,
        messages: [
            ...before.messages,
            ...(text ? [{ by, at, text, parts, options }] : [])
        ]
    };
    save(path, id, comment);
    if (by === "ai" || status) rmSync(workingPath(path, id), { force: true });
    return withId(path, id, comment);
}

/** Shows that an AI is on a comment, until it answers. */
export function workOn(path: string, id: string, isAgain: boolean): Comment {
    const comment = readSaved(path, id);
    if (comment.status !== "open") throw new PartsError(NOT_OPEN);
    if (!isAgain && isWorkingOn(path, id)) throw new PartsError(IS_TAKEN);
    writeFileSync(workingPath(path, id), new Date().toISOString());
    return withId(path, id, comment);
}

/** Holds when an AI said it was on a comment. Apart from the comment, which teams commit. */
function workingPath(path: string, id: string): string {
    return join(commentsFolder(path), `${id}.working`);
}

function isWorkingOn(path: string, id: string): boolean {
    const file = workingPath(path, id);
    return (
        existsSync(file) &&
        isStillWorking(new Date(readFileSync(file, "utf-8")))
    );
}

/** An assembly's comments, and those of each assembly in it, by the file each is on. */
export function commentsIn(
    assembly: Assembly,
    path: string
): (Comment & { path: string; folder: string; gone?: string[] })[] {
    const seen = new Set<string>();
    const files = [
        { path, folder: "" },
        ...assembly.assemblies.map(({ path, id }) => ({
            path,
            folder: `${id}/`
        }))
    ].filter(({ path }) => !seen.has(path) && seen.add(path));
    return files.flatMap(({ path, folder }) =>
        readComments(path).map((comment) => ({
            ...comment,
            path,
            folder,
            gone: noneIfEmpty(
                comment.parts
                    .map((id) => folder + id)
                    .filter((id) => !isThere(assembly, id))
            ),
            parts: comment.parts.map((id) => folder + id),
            drawnOn: comment.drawnOn?.map((id) => folder + id),
            tagged: comment.tagged?.map((each) => ({
                ...each,
                part: folder + each.part
            })),
            moved:
                comment.moved &&
                Object.fromEntries(
                    Object.entries(comment.moved).map(([id, amount]) => [
                        folder + id,
                        amount
                    ])
                ),
            messages: comment.messages.map((message) => ({
                ...message,
                parts: message.parts?.map((id) => folder + id)
            }))
        }))
    );
}

/** Points comments, on an assembly or any inside it, at what some parts are called now. Answers which changed. */
export function relinkComments(
    assembly: Assembly,
    path: string,
    renamed: Record<string, string>
): string[] {
    checkParts(assembly, Object.values(renamed));
    const changed = new Set<string>();
    for (const { id, path: file, folder } of commentsIn(assembly, path)) {
        const inside = Object.entries(renamed).filter(
            (names) =>
                names.every((name) => name.startsWith(folder)) &&
                !names.includes(folder)
        );
        const rename: Rename = {
            file,
            parts: Object.fromEntries(
                inside.map(([old, now]) => [
                    old.slice(folder.length),
                    now.slice(folder.length)
                ])
            )
        };
        const before = readSaved(file, id);
        const about = relinkAbout(before, rename) ?? before;
        const messages = before.messages.map(
            (message) => relinkExtras(message, rename) ?? message
        );
        if (
            about === before &&
            messages.every((message, i) => message === before.messages[i])
        ) {
            continue;
        }
        save(file, id, { ...about, messages });
        changed.add(id);
    }
    return [...changed];
}

function isThere(assembly: Assembly, name: string): boolean {
    return (
        partsNamed(assembly, name).length > 0 ||
        assembly.parts.some(({ entry }) => entry.id.startsWith(`${name}/`))
    );
}

function noneIfEmpty(names: string[]): string[] | undefined {
    return names.length ? names : undefined;
}

/** That each part a new comment names is one. */
export function checkParts(assembly: Assembly, parts: readonly string[]): void {
    for (const id of parts) {
        if (isThere(assembly, id)) continue;
        throw new PartsError(`No part ${id}`);
    }
}

function withId(path: string, id: string, comment: Saved): Comment {
    const { messages, status, type, detail } = comment;
    const { parts, drawnOn, pin, tagged, pose, moved, view } = comment;
    const hasPicture = picturePath(path, id) !== undefined;
    return {
        id,
        status,
        type,
        detail,
        parts,
        drawnOn,
        pin,
        tagged,
        pose,
        moved,
        view,
        hasPicture,
        isWorking: isWorkingOn(path, id) || undefined,
        messages
    };
}

function readSaved(path: string, id: string): Saved {
    const file = join(commentsFolder(path), `${id}.json`);
    if (!ID.test(id) || !existsSync(file)) {
        throw new PartsError(`No comment ${id} on ${basename(path)}`);
    }
    let json: unknown;
    try {
        json = JSON.parse(readFileSync(file, "utf-8"));
    } catch (error) {
        throw new PartsError(`${file} isn't JSON: ${(error as Error).message}`);
    }
    const parsed = saved.safeParse(json);
    if (parsed.success) return parsed.data;
    const [{ path: at, message }] = parsed.error.issues;
    throw new PartsError(`${file} isn't a comment: ${at.join(".")} ${message}`);
}

/** All at once, so that nobody reads half of it. */
function save(path: string, id: string, comment: Saved): void {
    const file = join(commentsFolder(path), `${id}.json`);
    writeFileSync(`${file}.tmp`, `${JSON.stringify(comment, null, 4)}\n`);
    renameSync(`${file}.tmp`, file);
}
