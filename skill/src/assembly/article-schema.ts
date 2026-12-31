/** What an article may hold, wherever it's kept. A leaf: the app's server reads it too. */
import { z } from "zod";
import type { Article } from "./articles.ts";
import { LIBRARY_METHODS } from "./library-robots.ts";
import { VIEW_IDS } from "./view-ids.ts";

const line = z.string().trim().min(1).max(200);
const words = z.string().trim().min(1).max(3000);
const url = z.url({ protocol: /^https$/ }).max(1000);
const links = z.array(z.strictObject({ title: line, url })).max(20);
const some = <T extends z.ZodType>(each: T) => z.array(each).min(1).max(30);

const example = z
    .strictObject({
        title: line,
        text: words,
        method: z
            .strictObject({ robot: line, id: line })
            .refine(
                ({ robot, id }) =>
                    LIBRARY_METHODS.some(
                        (method) =>
                            method.id === id && method.robot.id === robot
                    ),
                "No library robot has that method"
            )
            .optional(),
        model: z
            .strictObject({
                robot: line,
                file: line.optional(),
                parts: some(line).optional(),
                view: z.enum(VIEW_IDS).optional()
            })
            .optional(),
        around: some(line).optional(),
        held: z.strictObject({ name: line, parts: some(line) }).optional(),
        moves: line.optional(),
        links: links.optional()
    })
    .refine(
        ({ method, model }) => !(method && model),
        "An example has a method or a model, not both"
    )
    .refine(({ method, model, around, held }) => {
        if (!around && !held) return true;
        const known = LIBRARY_METHODS.find(
            ({ id, robot }) => id === method?.id && robot.id === method.robot
        );
        const { parts, view } = known ?? model ?? {};
        return parts !== undefined && view === undefined;
    }, "Only an example that picks out parts, and has no view, has something around them");

const section = z.strictObject({
    id: z.string().regex(/^[a-z][a-z0-9-]{0,40}$/),
    title: line,
    text: some(words),
    ways: some(
        z.strictObject({ title: line, goodFor: words, costs: words })
    ).optional(),
    points: some(words).optional(),
    examples: some(example).optional()
});

export const articleSchema: z.ZodType<Article> = z
    .strictObject({
        version: z.int().min(1),
        title: line,
        intro: words,
        sections: some(section),
        links
    })
    .refine(
        ({ sections }) =>
            new Set(sections.map(({ id }) => id)).size === sections.length,
        "Two sections have the same id"
    );
