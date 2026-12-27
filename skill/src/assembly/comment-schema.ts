/** What a new comment and a reply may hold, wherever they're kept. A leaf: the app's server reads it too. */
import { z } from "zod";

const point = z.tuple([z.number(), z.number(), z.number()]);

export const about = {
    parts: z.array(z.string()),
    drawnOn: z.array(z.string()).optional(),
    pin: point.optional(),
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
