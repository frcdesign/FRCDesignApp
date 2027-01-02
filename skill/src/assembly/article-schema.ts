/** What an article may hold, wherever it's kept. A leaf: the app's server reads it too. */
import { z } from "zod";
import {
    ALERT_SEVERITIES,
    type Article,
    DRAWINGS,
    VERDICTS
} from "./articles.ts";
import { VIEW_IDS } from "./view-ids.ts";

const line = z.string().trim().min(1).max(200);
const words = z.string().trim().min(1).max(3000);
const url = z.url({ protocol: /^https$/ }).max(1000);
const links = z.array(z.strictObject({ title: line, url })).max(20);
const some = <T extends z.ZodType>(each: T) => z.array(each).min(1).max(30);

const held = z.strictObject({ name: line, parts: some(line) });

const model = z.strictObject({
    robot: line,
    file: line.optional(),
    parts: some(line).optional(),
    view: z.enum(VIEW_IDS).optional(),
    pose: line.optional()
});
const around = z.array(line).max(100).optional();
const faint = z.array(line).max(30).optional();
const from = z.tuple([z.number(), z.number(), z.number()]).optional();
const heldOnes = z.union([held, some(held)]).optional();

const example = z
    .strictObject({
        title: line,
        source: line.optional(),
        text: words,
        verdict: z.enum(VERDICTS).optional(),
        model: model.optional(),
        drawing: z.enum(DRAWINGS).optional(),
        labels: some(
            z.strictObject({
                name: line,
                names: some(line).optional(),
                parts: some(line)
            })
        )
            .max(6)
            .optional(),
        around,
        faint,
        isAlone: z.boolean().optional(),
        ghostsWithin: z.union([z.number().min(0), z.literal("all")]).optional(),
        held: heldOnes,
        moves: line.optional(),
        from,
        links: links.optional()
    })
    .refine(
        ({ model, around, faint, held }) =>
            (!around && !faint && !held) || (model?.parts && !model.view),
        "Only an example that picks out parts, and has no view, has something around them"
    )
    .refine(
        ({ model, drawing }) => !model || !drawing,
        "An example has a model or a drawing, not both"
    )
    .refine(
        ({ model, labels = [] }) =>
            labels.every(({ parts }) =>
                parts.every((name) => model?.parts?.includes(name))
            ),
        "A label names only parts that its example picks out"
    );

const section = z.strictObject({
    id: z.string().regex(/^[a-z][a-z0-9-]{0,40}$/),
    title: line,
    text: some(words),
    ways: some(
        z.strictObject({
            title: line,
            text: words.optional(),
            goodFor: words.optional(),
            costs: words.optional(),
            examples: some(example).optional()
        })
    ).optional(),
    points: some(words).optional(),
    alerts: some(
        z.strictObject({
            severity: z.enum(ALERT_SEVERITIES),
            title: line,
            text: words
        })
    ).optional(),
    examples: some(example).optional()
});

export const articleSchema: z.ZodType<Article> = z
    .strictObject({
        version: z.int().min(1),
        title: line,
        intro: words,
        picture: z
            .strictObject({
                model,
                around,
                faint,
                held: heldOnes,
                from,
                isHighlighted: z.boolean().optional()
            })
            .optional(),
        sections: some(section),
        links
    })
    .refine(
        ({ sections }) =>
            new Set(sections.map(({ id }) => id)).size === sections.length,
        "Two sections have the same id"
    );
