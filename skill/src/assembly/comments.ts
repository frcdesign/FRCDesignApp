import { randomBytes } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    writeFileSync
} from "node:fs";
import { basename, join } from "node:path";
import { z } from "zod";
import { PartsError } from "../library.ts";
import type { Author, Comment, NewComment } from "./comment.ts";
import type { Assembly } from "./load.ts";
import { partsNamed } from "./names.ts";

const ID = /^[a-z0-9]{8}$/;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const point = z.tuple([z.number(), z.number(), z.number()]);
const about = {
    parts: z.array(z.string()),
    drawnOn: z.array(z.string()).optional(),
    pin: point.optional(),
    pose: z.string().optional(),
    view: z
        .strictObject({
            direction: point,
            target: point,
            height: z.number().positive()
        })
        .optional()
};
const text = z.string().trim().min(1).max(10_000);

export const newComment = z.strictObject({
    ...about,
    text,
    /** A PNG, in base 64. */
    picture: z.string().optional()
});
export const reply = z.strictObject({
    text: text.optional(),
    status: z.enum(["open", "resolved"]).optional()
});

const saved = z.strictObject({
    format: z.literal(1),
    status: z.enum(["open", "resolved"]),
    ...about,
    messages: z
        .array(
            z.strictObject({
                by: z.enum(["team", "ai"]),
                at: z.iso.datetime(),
                text: z.string()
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
    { text, parts, drawnOn, pin, pose, view }: NewComment,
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
        parts,
        drawnOn,
        pin,
        pose,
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
    { text, status }: z.infer<typeof reply>,
    by: Author
): Comment {
    const before = readSaved(path, id);
    const at = new Date().toISOString();
    const comment: Saved = {
        ...before,
        status: status ?? before.status,
        messages: [...before.messages, ...(text ? [{ by, at, text }] : [])]
    };
    save(path, id, comment);
    return withId(path, id, comment);
}

/** An assembly's comments, and those of each assembly in it, by the file each is on. */
export function commentsIn(
    assembly: Assembly,
    path: string
): (Comment & { path: string })[] {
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
            parts: comment.parts.map((id) => folder + id),
            drawnOn: comment.drawnOn?.map((id) => folder + id)
        }))
    );
}

/** That each part a new comment names is one. */
export function checkParts(assembly: Assembly, parts: readonly string[]): void {
    for (const id of parts) {
        if (partsNamed(assembly, id).length) continue;
        throw new PartsError(`No part ${id}`);
    }
}

function withId(path: string, id: string, comment: Saved): Comment {
    const { messages, status, parts, drawnOn, pin, pose, view } = comment;
    const hasPicture = picturePath(path, id) !== undefined;
    return {
        id,
        status,
        parts,
        drawnOn,
        pin,
        pose,
        view,
        hasPicture,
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
