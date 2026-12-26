import type {
    NewComment,
    PlacedComment
} from "../../../../skill/src/assembly/comment.ts";
import type { ScenePart } from "../../../../skill/src/assembly/scene.ts";

/** An assembly's comments, wherever they're kept. */
export interface CommentStore {
    /** The oldest first. */
    comments: PlacedComment[];
    /** `picture` is a PNG, in base 64. */
    add: (comment: NewComment & { picture?: string }) => Promise<void>;
    reply: (comment: PlacedComment, reply: CommentReply) => Promise<void>;
    pictureUrl: (comment: PlacedComment) => string;
}

export interface CommentReply {
    text?: string;
    status?: PlacedComment["status"];
}

/** A line drawn over the model: from the canvas's middle, in its heights, which keeps it on the model as that resizes. */
export type Stroke = [number, number][];

interface Size {
    width: number;
    height: number;
}

export function fromPixels(
    x: number,
    y: number,
    { width, height }: Size
): [number, number] {
    return [(x - width / 2) / height, (y - height / 2) / height];
}

export function toPixels(stroke: Stroke, { width, height }: Size): Stroke {
    return stroke.map(([x, y]) => [
        width / 2 + x * height,
        height / 2 + y * height
    ]);
}

/** The parts some names are of: a part's own, an entry's for all its copies, or an assembly's. */
export function partsOf(
    parts: readonly ScenePart[],
    names: readonly string[]
): ScenePart[] {
    return parts.filter(({ id, entry }) =>
        names.some(
            (name) =>
                name === id || name === entry || entry.startsWith(`${name}/`)
        )
    );
}

/** The fewest names for some parts: an entry's where every copy of it is there. */
export function namesOf(
    parts: readonly ScenePart[],
    picked: ReadonlySet<string>
): string[] {
    const isWhole = (entry: string) =>
        parts.every((part) => part.entry !== entry || picked.has(part.id));
    return [
        ...new Set(
            parts
                .filter(({ id }) => picked.has(id))
                .map(({ id, entry }) => (isWhole(entry) ? entry : id))
        )
    ];
}
