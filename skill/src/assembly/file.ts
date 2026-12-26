import { z } from "zod";
import { PartsError } from "../library.ts";

/**
 * An assembly file, `*.assembly.json`, which people and agents write by hand. Every length is in its `units`, and every
 * angle in degrees. Z is up.
 */
export type AssemblyFile = z.infer<typeof assemblyFile>;
export type PartEntry = AssemblyFile["parts"][string];
export type Limits = NonNullable<AssemblyFile["limits"]>;
export type Units = AssemblyFile["units"];

const positive = z.number().positive();
const point2 = z.tuple([z.number(), z.number()]);
const point3 = z.tuple([z.number(), z.number(), z.number()]);

// `.` parts a connector from its part, `#` one copy from the rest, and `/` a part from the assembly it's in
const name = z
    .string()
    .regex(/^[\w-]+$/, "names take only letters, numbers, - and _");

const hole = {
    /** Each hole's center. More than one makes a pattern. */
    at: z.union([point2, z.array(point2).min(1)]),
    diameter: positive,
    /** The thread it's tapped to, as a screw's is named: `#10-32`. */
    tap: z.string().optional()
};

const outline = z.array(point2).min(3);

const place = {
    /** What it's mounted on: a part, or one of its connectors as `part.connector`. The assembly's own origin without. */
    on: z.union([z.string(), z.array(z.string()).min(1)]).optional(),
    /** Its own connector to mount it by. */
    by: z.string().optional(),
    /** From there, along that connector's axes. */
    at: point3.optional(),
    /** Which way its Z and X point, on that connector's axes. */
    zAxis: point3.optional(),
    xAxis: point3.optional(),
    /** Around its Z. */
    turn: z.number().optional(),
    /** The other way up. */
    flip: z.boolean().optional(),
    /** How it moves in a pose, from where it's mounted, taking what's on it along. */
    moves: z
        .strictObject({
            type: z.enum(["slide", "turn"]),
            axis: z.enum(["x", "y", "z"]).default("z")
        })
        .optional(),
    /** Parts it's welded, glued or pressed to. */
    fixedTo: z.array(z.string()).optional(),
    massLb: positive.optional(),
    massKg: positive.optional()
};

/** What's done to a part that's bought, such as `Bored to 1/2 in hex`. */
const modified = z.string().min(1).optional();

/** For an absolute encoder: the part whose `turn` it measures, and how many times it turns as that turns once. */
const measures = z
    .strictObject({ part: z.string(), turns: positive.default(1) })
    .optional();

const made = {
    ...place,
    measures,
    /** What it does in the robot's electronics. A motor's is known from its choices. */
    electrical: z
        .enum([
            "battery",
            "main-breaker",
            "power-distribution",
            "robot-controller",
            "radio",
            "signal-light",
            "motor-controller"
        ])
        .optional(),
    /** How it's made, where its shape and material don't say. */
    category: z
        .enum([
            "stock",
            "plate",
            "pocketed",
            "print",
            "billet",
            "lathe",
            "other"
        ])
        .optional(),
    /** For a part that's bought, but isn't in the library. */
    buy: z
        .strictObject({
            name: z.string(),
            vendor: z.string(),
            partNumber: z.string().optional(),
            url: z.url({ protocol: /^https?$/ }).optional()
        })
        .optional(),
    modified,
    material: z.string().optional(),
    color: z
        .string()
        .regex(/^#[0-9a-f]{6}$/i, "a color is #rrggbb")
        .optional()
};

const plate = z.strictObject({
    shape: z.literal("plate"),
    ...made,
    /** Its corners in order, on XY. It's `thickness` tall, up from Z 0. */
    outline,
    corner: positive.optional(),
    thickness: positive,
    holes: z
        .record(
            name,
            z.strictObject({ ...hole, countersink: positive.optional() })
        )
        .optional(),
    cutouts: z
        .array(z.strictObject({ outline, corner: positive.optional() }))
        .optional()
});

const tube = z.strictObject({
    shape: z.literal("tube"),
    ...made,
    /** Across Y and Z. It's centered on X, which it runs along from 0. */
    size: point2,
    wall: positive,
    length: positive,
    holes: z
        .record(
            name,
            z.strictObject({
                ...hole,
                face: z.enum(["+y", "-y", "+z", "-z"]),
                /** Through both walls, or only its face's. */
                through: z.boolean().default(true)
            })
        )
        .optional()
});

const shaft = z.strictObject({
    shape: z.literal("shaft"),
    ...made,
    profile: z.enum(["round", "hex"]),
    /** Its diameter, or across its flats. */
    across: positive,
    /** Up from Z 0. */
    length: positive,
    /** A hole down its middle. */
    bore: positive.optional(),
    tap: z.string().optional(),
    /** For e-clips and retaining rings: where each starts from `start`, how wide it is, and across its bottom. */
    grooves: z
        .array(
            z.strictObject({
                at: positive,
                width: positive,
                diameter: positive
            })
        )
        .optional()
});

/** Plain stand-ins, for a part whose real shape isn't known. */
const box = z.strictObject({
    shape: z.literal("box"),
    ...made,
    /** Centered on X and Y, and up from Z 0. */
    size: point3
});
const cylinder = z.strictObject({
    shape: z.literal("cylinder"),
    ...made,
    diameter: positive,
    length: positive
});

const step = z.strictObject({
    /** A STEP file, from this file's folder. */
    step: z.string(),
    ...made,
    connectors: z
        .record(
            name,
            z.strictObject({
                at: point3,
                zAxis: point3.default([0, 0, 1]),
                xAxis: point3.optional()
            })
        )
        .optional()
});

const library = z.strictObject({
    /** A library part, by its id and choices, or its vendor's number for it. */
    part: z.string().optional(),
    partNumber: z.string().optional(),
    choices: z.record(z.string(), z.string()).optional(),
    modified,
    measures,
    ...place
});

const assembly = z.strictObject({
    /** Another assembly file, from this file's folder. */
    assembly: z.string(),
    ...place
});

const entry = z.unknown().transform((value, context) => {
    const kind = kindOf(value);
    if (kind === undefined) {
        context.addIssue({
            code: "custom",
            message:
                "needs one of: part, partNumber, shape (plate, tube, shaft, box or cylinder), step, assembly"
        });
        return z.NEVER;
    }
    const parsed = KINDS[kind].safeParse(value);
    if (parsed.success) {
        const { data } = parsed;
        if ("shape" in data || "step" in data) {
            const { buy, category, modified: change } = data;
            if (buy && category) {
                context.addIssue({
                    code: "custom",
                    message: "has buy, so it can't have a category"
                });
            }
            if (change && !buy) {
                context.addIssue({
                    code: "custom",
                    message: "modified is for a part that's bought: add buy"
                });
            }
        }
        return data;
    }
    for (const issue of parsed.error.issues) {
        context.addIssue({
            code: "custom",
            message: issue.message,
            path: issue.path
        });
    }
    return z.NEVER;
});

const KINDS = {
    plate,
    tube,
    shaft,
    box,
    cylinder,
    step,
    library,
    assembly
} as const;

function kindOf(value: unknown): keyof typeof KINDS | undefined {
    if (typeof value !== "object" || value === null) return undefined;
    if ("part" in value || "partNumber" in value) return "library";
    if ("step" in value) return "step";
    if ("assembly" in value) return "assembly";
    const shape = "shape" in value ? value.shape : undefined;
    const shapes = ["plate", "tube", "shaft", "box", "cylinder"] as const;
    return shapes.find((each) => each === shape);
}

const assemblyFile = z.strictObject({
    format: z.literal(1),
    name: z.string(),
    units: z.enum(["in", "mm"]),
    /** What it's an assembly of. A robot or drivetrain has to have its electronics. */
    kind: z.enum(["robot", "drivetrain", "mechanism"]).optional(),
    /** The game's, or the team's own. */
    limits: z
        .strictObject({
            /** The parts whose outline is the frame perimeter; all of them without. */
            frame: z.array(z.string()).optional(),
            perimeter: positive.optional(),
            /** The box it starts in: X, Y and Z, turned either way around Z. */
            startSize: point3.optional(),
            startHeight: positive.optional(),
            /** The most it's ever past its frame perimeter, and tall. */
            reach: positive.optional(),
            height: positive.optional(),
            massLb: positive.optional(),
            massKg: positive.optional()
        })
        .optional(),
    parts: z.record(name, entry),
    /** How far each part that moves has gone, a slide in `units` and a turn in degrees. All 0 in `start`. */
    poses: z.record(name, z.record(z.string(), z.number())).optional(),
    /** Each chain or belt, by the sprockets or pulleys it's around. */
    runs: z
        .record(
            name,
            z.strictObject({
                type: z.enum(["chain", "belt"]),
                around: z.array(z.string()).min(2),
                /** The part that takes up its slack. */
                tensioner: z.string().optional()
            })
        )
        .optional(),
    /** What's wired to what: each list is parts wired one to the next. */
    wires: z.array(z.array(z.string()).min(2)).optional(),
    /** Findings to leave out, each with why. */
    accept: z
        .array(
            z.strictObject({
                check: z.string(),
                parts: z.array(z.string()),
                why: z.string(),
                /** The finding's own, which a consideration has to have. */
                state: z.string().optional()
            })
        )
        .optional()
});

export function parseAssembly(text: string, path: string): AssemblyFile {
    let json: unknown;
    try {
        json = JSON.parse(text);
    } catch (error) {
        throw new PartsError(`${path} isn't JSON: ${(error as Error).message}`);
    }
    const parsed = assemblyFile.safeParse(json);
    if (parsed.success) return parsed.data;
    const issues = parsed.error.issues.map(
        (issue) => `  ${issue.path.join(".") || "the file"}: ${issue.message}`
    );
    throw new PartsError(
        `${path} isn't a valid assembly:\n${issues.join("\n")}`
    );
}
