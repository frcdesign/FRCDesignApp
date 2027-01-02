/** What a new comment and a reply may hold, wherever they're kept. A leaf: the app's server reads it too. */
import { z } from "zod";
import { COMMENT_TYPES, PROPOSAL_DETAILS } from "./comment.ts";

export const MAX_QUOTE_LENGTH = 1000;

const point = z.tuple([z.number(), z.number(), z.number()]);

const drawnPath = z.strictObject({
    face: z.enum(["+y", "-y", "+z", "-z"]).optional(),
    under: z.boolean().optional(),
    units: z.enum(["in", "mm"]),
    at: z
        .array(z.tuple([z.number(), z.number()]))
        .min(2)
        .max(200)
});

export const about = {
    detail: z.enum(PROPOSAL_DETAILS).optional(),
    parts: z.array(z.string()),
    quote: z.string().trim().min(1).max(MAX_QUOTE_LENGTH).optional(),
    drawnOn: z.array(z.string()).optional(),
    pin: point.optional(),
    tagged: z
        .array(
            z.strictObject({
                part: z.string(),
                kind: z.enum(["edge", "circle", "face", "tie", "path"]),
                at: point,
                name: z.string().max(500).optional(),
                path: drawnPath.optional(),
                normal: point.optional(),
                radius: z.number().positive().optional()
            })
        )
        .max(50)
        .optional(),
    pose: z.string().optional(),
    moved: z.record(z.string(), z.number()).optional(),
    view: z
        .strictObject({
            direction: point,
            target: point,
            height: z.number().positive()
        })
        .optional()
};
export const commentType = z.enum(COMMENT_TYPES);

/** Two at least, since one is a proposal, which its words can say. */
export const extras = {
    parts: z.array(z.string()).max(100).optional(),
    options: z
        .array(z.string().trim().min(1).max(1000))
        .min(2)
        .max(4)
        .optional()
};
const text = z.string().trim().min(1).max(10_000);

export const newComment = z.strictObject({
    ...about,
    text,
    type: commentType.optional(),
    /** A PNG, in base 64. */
    picture: z.string().optional()
});

export const reply = z
    .strictObject({
        text: text.optional(),
        status: z.enum(["open", "resolved"]).optional(),
        ...extras
    })
    .refine(
        ({ text, parts, options }) => text || !(parts || options),
        "Parts and options go with a reply's words"
    );
export type Reply = z.infer<typeof reply>;
