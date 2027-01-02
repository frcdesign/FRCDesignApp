import { z } from "zod";
import { PartsError } from "../library.ts";
import {
    type FileSizes,
    type ReadBeside,
    sizesSchema,
    withSizes
} from "./sizes.ts";

/**
 * An assembly file, `*.assembly.json`, which people and agents write by hand. Every length is in its `units`, and every
 * angle in degrees. Z is up. Anywhere it has a number, it can have a formula of its `sizes`, such as `"=height - 4"`, which
 * is worked out before the rest is read.
 */
export type AssemblyFile = z.infer<typeof assemblyFile>;
export type PartEntry = AssemblyFile["parts"][string];
export type Bought = NonNullable<z.infer<typeof buy>>;
export type Limits = NonNullable<AssemblyFile["limits"]>;
export type Units = AssemblyFile["units"];
/** What a part that isn't the library's does. */
export type Acts = NonNullable<z.infer<typeof acts>>;
export type SpringEntry = NonNullable<AssemblyFile["springs"]>[string];
export type Run = NonNullable<AssemblyFile["runs"]>[string];
/** A run as a part of its own, which goes where its pulleys are. */
export type RunEntry = Run & z.infer<z.ZodObject<typeof place>>;
export type SequenceEntry = NonNullable<AssemblyFile["sequences"]>[string];
export type EnergyChain = NonNullable<AssemblyFile["energyChains"]>[string];
/** An energy chain as a part of its own, which goes where its ends are. */
export type EnergyChainEntry = EnergyChain & z.infer<z.ZodObject<typeof place>>;
export type Cable = NonNullable<AssemblyFile["cables"]>[string];
export type WirePath = NonNullable<AssemblyFile["wirePaths"]>[string];
/** A routed wire as a part of its own, which goes where its route takes it. */
export type CableEntry = Cable & z.infer<z.ZodObject<typeof place>>;

const positive = z.number().positive();
const point2 = z.tuple([z.number(), z.number()]);
const point3 = z.tuple([z.number(), z.number(), z.number()]);

// `.` parts a connector from its part, `#` one copy from the rest, and `/` a part from the assembly it's in
const name = z
    .string()
    .regex(
        /^[A-Z0-9]\w*( [A-Z0-9]\w*)*$/,
        "names are capitalized words with no hyphens, like Left Rail"
    );
/** `start` is already there, and can only leave things out. */
const poseName = z.union([z.literal("start"), name]);
/** A hole's or connector's. */
const word = z
    .string()
    .regex(/^\w+$/, "holes and connectors are one word, like motor");

/** One radius for every corner, or one for each in order. 0 is sharp, as are a plate's cutouts then. Without, each gets a sensible one that fits. */
const corner = z.union([
    z.number().nonnegative(),
    z.array(z.number().nonnegative())
]);

const hole = {
    /** Each hole's center. More than one makes a pattern. */
    at: z.union([point2, z.array(point2).min(1)]),
    diameter: positive,
    /** The thread it's tapped to, as a screw's is named: `#10-32`. */
    tap: z.string().optional()
};

const matched = {
    ...hole,
    at: hole.at.optional(),
    diameter: hole.diameter.optional(),
    /** Another part's holes that it has the same ones as, by their connector, such as `Gearbox.mount`. */
    match: z.union([z.string(), z.array(z.string()).min(1)]).optional()
};

/** Says where a set of holes is, once. Those that match get their places and size when they're loaded. */
function placedOnce<
    T extends {
        at?: z.infer<typeof hole.at>;
        diameter?: number;
        match?: string | string[];
    }
>(written: T, context: z.RefinementCtx) {
    const { at, diameter, match } = written;
    if (match ? at : !at || diameter === undefined) {
        context.addIssue({
            code: "custom",
            message:
                "needs at and diameter, or match for the same holes as another part"
        });
    }
    // Accepted findings go by a part's fields in order, so the rest stay as written
    const placed = match
        ? { ...written, at: [], diameter: diameter ?? 0 }
        : written;
    return placed as T & { at: z.infer<typeof hole.at>; diameter: number };
}

const outline = z.array(point2).min(3);

const connectors = z
    .record(
        word,
        z.strictObject({
            /** More than one makes a pattern, as holes do. */
            at: z.union([point3, z.array(point3).min(1)]),
            zAxis: point3.default([0, 0, 1]),
            xAxis: point3.optional(),
            /** The rib or tube a zip tie here goes around: how wide and thick it is, and how far it's turned from the wires. */
            tie: z
                .strictObject({
                    across: positive,
                    thickness: positive,
                    turn: z.number().gt(-90).lt(90).optional()
                })
                .optional(),
            /** The opening wires go through here, such as a grommet's, along its Z. */
            hole: z.strictObject({ diameter: positive }).optional(),
            /** Where the wires of a pair of its terminals come together, such as `drivePower`, to go on along its Z. */
            joins: z.string().optional()
        })
    )
    .optional();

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
    /** How far it is from others, from the gears or pulleys on it, instead of along its own X and Y. */
    spaced: z
        .strictObject({
            /** One on it, by its name, then the other it turns with: two gears, or the two that a belt or chain goes around. */
            pairs: z
                .array(z.tuple([z.string(), z.string()]))
                .min(1)
                .max(2),
            /** Which way from the first pair's other one, in degrees around from its own X. With two pairs, which side. */
            toward: z.number()
        })
        .optional(),
    /** How it moves in a pose, from where it's mounted, taking what's on it along. */
    moves: z
        .strictObject({
            type: z.enum(["slide", "turn"]),
            axis: z.enum(["x", "y", "z"]).default("z"),
            /** How far it can go each way, as in a pose. As far as the poses take it without. */
            range: z
                .tuple([z.number(), z.number()])
                .refine(
                    ([from, to]) => from <= 0 && to >= 0 && from < to,
                    "a range goes from 0 or less to 0 or more"
                )
                .optional(),
            /** How far it can go while another part is in a range of its own, so the two don't hit. */
            limits: z
                .array(
                    z.strictObject({
                        while: z.strictObject({
                            part: z.string(),
                            range: z.tuple([z.number(), z.number()])
                        }),
                        range: z.tuple([z.number(), z.number()])
                    })
                )
                .min(1)
                .optional(),
            /** The part that takes it along, or parts that each add to it, and how far it goes for each of theirs. */
            follows: z
                .strictObject({
                    part: z.union([z.string(), z.array(z.string()).min(1)]),
                    ratio: z.number()
                })
                .optional()
        })
        .refine(
            ({ range, limits, follows }) => !(range || limits) || !follows,
            "what it follows has the range and limits"
        )
        .optional(),
    /** For a gearbox: how many times what drives it turns for each turn of its output. */
    reduction: positive.optional(),
    /** Parts it's welded, glued or pressed to. */
    fixedTo: z.array(z.string()).optional(),
    /** Places to mount on it, besides its own. A real part keeps those of the mockup it takes over from. */
    connectors,
    massLb: positive.optional(),
    massKg: positive.optional()
};

/** What's done to a part that's bought, such as `Bored to 1/2 in hex`. */
const modified = z.string().min(1).optional();

/** For an absolute encoder: the part whose `turn` it measures, and how many times it turns as that turns once. */
const measures = z
    .strictObject({ part: z.string(), turns: positive.default(1) })
    .optional();

/** The chains a sprocket can be for, and the belts a pulley can be. */
const chainSize = z.enum(["#25", "#35"]);
const beltSize = z.enum(["2mm GT2", "3mm GT2", "3mm HTD", "5mm HTD", "RT25"]);

const axis = z.string().optional();

/**
 * What a part that isn't the library's does, so that the checks count it as they do the library's. It turns about its own
 * Z, or that of the connector in `axis`, whose point is then the middle of what its belt, chain or gear meets. A motor's
 * points out of its shaft, from its face.
 */
const acts = z
    .discriminatedUnion("as", [
        z
            .strictObject({
                as: z.literal("motor"),
                axis,
                /** At 12 V, after any gears inside it. Whatever isn't known is left out. */
                stallTorqueNm: positive.optional(),
                stallTorqueInLb: positive.optional(),
                stallAmps: positive.optional(),
                freeRpm: positive.optional(),
                /** The most it gives, which says its torque from its speed, or its speed from its torque. */
                peakWatts: positive.optional(),
                /** Whether it stays where it is without power, as one with a worm gear in it does. */
                holdsStill: z.boolean().optional(),
                /** Whether its motor controller is in it. */
                ownController: z.boolean().optional()
            })
            .refine(
                ({ stallTorqueNm, stallTorqueInLb }) =>
                    !stallTorqueNm || !stallTorqueInLb,
                "give its stall torque once"
            ),
        z.strictObject({ as: z.literal("bearing"), axis }),
        z.strictObject({ as: z.literal("wheel"), axis }),
        /** Its axis goes along it from its start. */
        z.strictObject({
            as: z.literal("shaft"),
            axis,
            profile: z.enum(["hex", "round"])
        }),
        z.strictObject({
            as: z.literal("gear"),
            axis,
            teeth: z.int().min(6),
            /** Its diametral pitch. */
            pitch: positive
        }),
        z.strictObject({
            as: z.literal("sprocket"),
            axis,
            teeth: z.int().min(6),
            chain: chainSize
        }),
        z.strictObject({
            as: z.literal("pulley"),
            axis,
            teeth: z.int().min(10),
            belt: beltSize,
            beltWidth: positive.optional()
        })
    ])
    .optional();

/** For a part that's bought, but isn't in the library. */
const buy = z
    .strictObject({
        name: z.string(),
        vendor: z.string(),
        partNumber: z.string().optional(),
        url: z.url({ protocol: /^https?$/ }).optional()
    })
    .optional();

const color = z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, "a color is #rrggbb")
    .optional();

const made = {
    ...place,
    measures,
    acts,
    /** Whether it only holds the place of a part still to be designed. A box or cylinder does unless it says how it's got. */
    mockup: z.boolean().optional(),
    /** Something the robot picks up, shown where it's held. It isn't part of the robot: only what it hits is checked. */
    gamePiece: z.boolean().optional(),
    /** What it does in the robot's electronics. A motor's is known from its choices. */
    electrical: z
        .enum([
            "battery",
            "main-breaker",
            "power-distribution",
            "robot-controller",
            "radio",
            "signal-light",
            "motor-controller",
            "imu",
            "sensor"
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
    buy,
    modified,
    material: z.string().optional(),
    color
};

const aroundTube = {
    /** How far in from the tube the plate's edge is, all around. Flush with it without. */
    inset: z.number().nonnegative().optional(),
    corner: z.number().nonnegative().optional()
};

const plateTube = z.union([
    z.strictObject({
        /** The tube, by its name in the assembly. */
        match: z.string(),
        /** How far along it the plate goes, from the end it's near. Without, to just past the last of its holes there. */
        length: positive.optional(),
        ...aroundTube
    }),
    z
        .strictObject({
            /** Where the plate goes to and from along the middle of the tube. */
            from: point2,
            to: point2,
            /** How wide the tube is, on the side the plate's on. */
            across: positive,
            ...aroundTube
        })
        .refine(
            ({ from, to, across, inset = 0 }) =>
                2 * inset <
                Math.min(across, Math.hypot(to[0] - from[0], to[1] - from[1])),
            "its rectangle has no size: move from and to apart, or make inset smaller"
        )
]);

const plate = z.strictObject({
    shape: z.literal("plate"),
    ...made,
    /**
     * Its corners in order, on XY, or what to leave around its holes: then it's a string pulled around them all, or around
     * those of each link. It's `thickness` tall, up from Z 0.
     */
    outline: z.union([
        outline,
        z
            .strictObject({
                wall: positive,
                /** Whether it dips in between them, in a long arc wherever that leaves out much of the plate. */
                tight: z.boolean().optional(),
                /**
                 * Straight parts of it to bend, by the two holes each runs between: in `by` this much, or out where it's
                 * less than 0. Without `by`, it goes in as far as fits.
                 */
                arcs: z
                    .array(
                        z.strictObject({
                            between: z.tuple([z.string(), z.string()]),
                            by: z.number().optional()
                        })
                    )
                    .min(1)
                    .optional(),
                /** Holes and bosses by name, or a circle to go around where there's none, as `[x, y, radius]`. */
                links: z
                    .array(
                        z.union([
                            z.array(z.union([z.string(), point3])).min(1),
                            /** A strip bent along the arc through three of them. */
                            z.strictObject({
                                arc: z
                                    .array(z.union([z.string(), point3]))
                                    .length(3)
                            })
                        ])
                    )
                    .min(1)
                    .optional()
            })
            .refine(
                ({ tight, arcs, links }) =>
                    (!tight && !arcs) ||
                    !links ||
                    (links.length === 1 && Array.isArray(links[0])),
                "a tight one, or one with arcs, goes around one link of holes, or all of them"
            )
            .refine(
                ({ tight, arcs }) => !tight || !arcs,
                "a tight one picks its own arcs"
            )
    ]),
    corner: corner.optional(),
    thickness: positive,
    holes: z
        .record(
            word,
            z
                .strictObject({
                    ...matched,
                    countersink: positive.optional(),
                    /** What an outline drawn around it leaves, instead of the outline's own. */
                    wall: z.number().nonnegative().optional()
                })
                .transform(placedOnce)
        )
        .optional(),
    /**
     * Motors bolted to it, each a hole by its name for the shaft and `<name>Screws` for its screws. An outline drawn
     * around it goes around the whole motor.
     */
    motors: z
        .record(
            word,
            z.strictObject({
                /** As a block motor's `motor` choice, such as `KRAKEN_X60`. */
                motor: z.string(),
                at: hole.at,
                /** Across the hole for its shaft: bigger than its pinion, so that they come out together. */
                bore: positive,
                /** Which of its screw holes to use, in degrees around from its own X. */
                screws: z.array(z.number()).min(2),
                /** How far it's turned on the plate, in degrees. */
                turn: z.number().optional(),
                /** How far past the motor the plate's edge goes. */
                offset: z.number().nonnegative().optional()
            })
        )
        .optional(),
    /**
     * Zip ties' pairs of holes, each tie a connector by the name: between its holes, on the plate's face its wires are
     * on, with its Z out of that face and its X along the wire. Lightening leaves a tab around each hole, so a tie has something to hold on to.
     */
    ties: z
        .record(
            word,
            z.strictObject({
                /** Each tie's middle, and which way its wire runs, in degrees from X: `[x, y, degrees]`. */
                at: z
                    .array(z.tuple([z.number(), z.number(), z.number()]))
                    .min(1),
                /** How wide what it holds is, between its holes. */
                across: positive,
                /** Its holes'. */
                diameter: positive,
                /** Whether its wires are under the plate, rather than on top. */
                under: z.boolean().optional()
            })
        )
        .optional(),
    /**
     * Box tubes it's flat against. An outline drawn around its holes goes around a rectangle as wide as each tube too, whose
     * corners are `<name>#1` and `#2` at one end, and `#3` and `#4` at the other.
     */
    tubes: z.record(word, plateTube).optional(),
    cutouts: z
        .array(
            z.strictObject({
                outline,
                corner: corner.optional(),
                /** How wide a bit cuts past its corners, so that something square fits into them. */
                dogEars: positive.optional()
            })
        )
        .optional(),
    /** Round posts up from its top, as a printed mount has, each with a hole all the way through. */
    bosses: z
        .record(
            word,
            z.strictObject({
                at: hole.at,
                across: positive,
                height: positive,
                diameter: positive
            })
        )
        .optional(),
    /** Straight holes in any direction, such as in the edges of a printed bracket. */
    drilled: z
        .record(
            word,
            z.strictObject({
                /** Their centers, on the faces they go into. */
                at: z.union([point3, z.array(point3).min(1)]),
                /** Which way those faces point. */
                zAxis: point3,
                depth: positive,
                diameter: positive,
                tap: z.string().optional()
            })
        )
        .optional(),
    /** Pocketed all the way through, leaving ribs. */
    lighten: z
        .strictObject({
            /**
             * What's between the ribs. Squares stand on their corners, and each hole gets a round tab. A truss's ribs go
             * straight from each hole to those next to it.
             */
            pattern: z
                .enum(["triangles", "squares", "truss"])
                .default("triangles"),
            /** What's left along its edges and around its holes. */
            wall: positive,
            /** Around its holes, where that's not as much as along its edges. */
            tab: positive.optional(),
            rib: positive,
            /** Along each side of a triangle or square, from rib to rib. */
            spacing: positive.optional(),
            corner: positive.optional(),
            /** Pairs of holes a truss has to have a rib between, as `motor#2`. The rest go around them. */
            ribs: z.array(z.tuple([z.string(), z.string()])).optional()
        })
        .refine(
            ({ pattern, ribs }) => pattern === "truss" || !ribs,
            "only a truss has ribs"
        )
        .refine(
            ({ pattern, spacing }) =>
                (pattern === "truss") === (spacing === undefined),
            "needs spacing, but for a truss, which has none"
        )
        .optional()
});

/** Written as its `length`: the room from where it starts to another part's connector, and `plus` more. */
const lengthTo = z
    .strictObject({ to: z.string(), plus: z.number().optional() })
    .optional();

/** What it's cut from, by its vendor's number: `stock` lists them. */
const stock = z.string().optional();

const tube = z
    .strictObject({
        shape: z.literal("tube"),
        ...made,
        /** Prepunched, or without, custom tube with only the holes here. */
        stock,
        /** Custom tube's, across Y and Z. It's centered on X, which it runs along from 0. */
        size: point2.optional(),
        wall: positive.optional(),
        length: positive,
        lengthTo,
        /** From its start to its stock's first hole. As it's sold without. */
        firstHole: positive.optional(),
        holes: z
            .record(
                word,
                z
                    .strictObject({
                        ...matched,
                        face: z.enum(["+y", "-y", "+z", "-z"]),
                        /** Through both walls, or only its face's. */
                        through: z.boolean().default(true)
                    })
                    .transform(placedOnce)
            )
            .optional(),
        /** Rectangles cut in its faces, such as for a belt to come out through. */
        windows: z
            .array(
                z.strictObject({
                    face: z.enum(["+y", "-y", "+z", "-z"]),
                    /** Their middles, as a hole's are. */
                    at: hole.at,
                    /** How long each is along the tube, and how wide across it. */
                    size: z.tuple([positive, positive]),
                    corner: z.number().nonnegative().optional(),
                    /** Through both walls, or only its face's. */
                    through: z.boolean().default(false)
                })
            )
            .optional(),
        /** Zip ties' pairs of holes through one face, each tie a connector by the name, as a plate's. */
        ties: z
            .record(
                word,
                z.strictObject({
                    face: z.enum(["+y", "-y", "+z", "-z"]),
                    /** Each tie's middle along it and across its face, and which way its wire runs, in degrees from X: `[along, across, degrees]`. */
                    at: z
                        .array(z.tuple([z.number(), z.number(), z.number()]))
                        .min(1),
                    across: positive,
                    diameter: positive
                })
            )
            .optional()
    })
    .superRefine(({ stock, size, wall }, context) => {
        if (stock ? !size && !wall : size && wall) return;
        context.addIssue({
            code: "custom",
            message:
                "needs stock, such as WCP-1025, or for custom tube, both size and wall"
        });
    });

/** A bar of tapped holes, along X from 0 as tube is, with `top1` and `bottom1` holes and `left1` and `right1` ones between. */
const nutStrip = z.strictObject({
    shape: z.literal("nutStrip"),
    ...made,
    stock: z.string(),
    length: positive,
    lengthTo,
    /** Holes drilled out of their threads, as `top1#2`, for screws to pass through. */
    drilled: z
        .strictObject({
            holes: z.array(z.string().regex(/^(top|left)1#\d+$/)).min(1),
            diameter: positive
        })
        .optional()
});

const shaft = z
    .strictObject({
        shape: z.literal("shaft"),
        ...made,
        stock,
        /** Without stock. */
        profile: z.enum(["round", "hex"]).optional(),
        /** Its diameter, or across its flats. */
        across: positive.optional(),
        /** Up from Z 0. */
        length: positive,
        lengthTo,
        /** A hole down its middle, and how far into each end; without, all the way. */
        bore: positive.optional(),
        boreDepth: positive.optional(),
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
    })
    .superRefine(({ stock, profile, across }, context) => {
        if (stock ? !profile && !across : profile && across) return;
        context.addIssue({
            code: "custom",
            message: "needs stock, such as WCP-0914, or both profile and across"
        });
    });

/** What fits around its shaft. */
const bore = z
    .strictObject({ profile: z.enum(["round", "hex"]), across: positive })
    .optional();

/** A metal insert for prints, by its vendor's number, such as WCP-1121: pressed into the pocket cut for it at its `end`. */
const adapter = z.string().optional();

/** How far a gear's teeth slant, in degrees: up counterclockwise when positive. The one it turns slants the other way. */
const helix = z.number().min(-45).max(45).optional();

/** A gear the team makes, centered on Z and up from Z 0. */
const gear = z.strictObject({
    shape: z.literal("gear"),
    ...made,
    teeth: z.int().min(6),
    /** Its diametral pitch: teeth for each inch across. */
    pitch: positive,
    pressureAngle: positive.default(14.5),
    helix,
    thickness: positive,
    bore,
    adapter,
    holes: z.record(word, z.strictObject(hole)).optional()
});

/** A belt pulley's teeth and flanges. */
const pulleyTeeth = {
    belt: z.enum(["5mm HTD", "3mm GT2", "RT25"]),
    /** An RT25 belt has only one. */
    beltWidth: positive.optional(),
    teeth: z.int().min(10),
    /** Without, it has none, and the belt's other pulley has to keep it on. */
    flanges: z.enum(["small", "medium", "large"]).optional()
};

function needsBeltWidth(
    { belt, beltWidth }: { belt: string; beltWidth?: number },
    context: z.RefinementCtx
): void {
    if ((belt === "RT25") === (beltWidth === undefined)) return;
    context.addIssue({
        code: "custom",
        message:
            belt === "RT25"
                ? "RT25 belts have only one width, so leave beltWidth out"
                : "needs beltWidth"
    });
}

/** A belt pulley to print, its axis on Z and its middle at Z 0, as the library's are. */
const pulley = z
    .strictObject({
        shape: z.literal("pulley"),
        ...made,
        ...pulleyTeeth,
        bore,
        adapter
    })
    .superRefine(needsBeltWidth);

/** What a hub's layer is called, for things to mount on it and belts to go around it. */
const layerName = { name: word.optional() };

/** One print of several things on one axis, such as a wheel's hub with its pulleys, up from Z 0. */
const hub = z.strictObject({
    shape: z.literal("hub"),
    ...made,
    /** From the bottom up: pulleys, a gear, and plain rounds. */
    layers: z
        .array(
            z.union([
                z
                    .strictObject({ ...layerName, ...pulleyTeeth })
                    .superRefine(needsBeltWidth),
                z.strictObject({
                    ...layerName,
                    teeth: z.int().min(6),
                    pitch: positive,
                    pressureAngle: positive.default(14.5),
                    helix,
                    thickness: positive
                }),
                z.strictObject({
                    ...layerName,
                    across: positive,
                    length: positive
                })
            ])
        )
        .min(1),
    bore,
    /** A pocket in each end, for a bearing. */
    seats: z.strictObject({ across: positive, depth: positive }).optional()
});

/** The insert itself, centered on Z and up from Z 0. */
const printAdapter = z.strictObject({
    shape: z.literal("printAdapter"),
    ...made,
    adapter: z.string()
});

/** Plain shapes, for a mockup, or a bought part the library doesn't have. */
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
    length: positive,
    lengthTo
});

const step = z.strictObject({
    /** A STEP file, from this file's folder. */
    step: z.string(),
    ...made
});

const library = z.strictObject({
    /** A library part, by its id and choices, or its vendor's number for it. */
    part: z.string().optional(),
    partNumber: z.string().optional(),
    choices: z.record(z.string(), z.string()).optional(),
    /**
     * For a screw, instead of its `length` choice: the one sold that fits what it goes through, in its own file. It goes as
     * far into threads as the team's settings say, or this far.
     */
    length: z
        .union([z.literal("fit"), z.strictObject({ threads: positive })])
        .optional(),
    lengthTo,
    modified,
    measures,
    ...place
});

const assembly = z.strictObject({
    /** Another assembly file, from this file's folder. */
    assembly: z.string(),
    ...place
});

/** Moves a length that reaches another part out of the way, for one to be worked out once that part's placed. */
function withLengthTo(value: unknown): unknown {
    if (typeof value !== "object" || !value || !("length" in value)) {
        return value;
    }
    const { length, ...rest } = value;
    if (typeof length !== "object" || !length || !("to" in length)) {
        return value;
    }
    const isShape = "shape" in value;
    return { ...rest, ...(isShape && { length: 1 }), lengthTo: length };
}

const entry = z.unknown().transform((value, context) => {
    const kind = kindOf(value);
    if (kind === undefined) {
        context.addIssue({
            code: "custom",
            message:
                "needs one of: part, partNumber, shape (plate, tube, shaft, nutStrip, gear, pulley, hub, printAdapter, box or cylinder), step, assembly"
        });
        return z.NEVER;
    }
    const parsed = KINDS[kind].safeParse(withLengthTo(value));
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
            const isDrawnAs =
                "shape" in data &&
                ["gear", "pulley", "hub", "shaft", "printAdapter"].includes(
                    data.shape
                );
            if (data.acts && isDrawnAs) {
                context.addIssue({
                    code: "custom",
                    message: `is a ${data.shape} already, so it can't have acts`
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
    nutStrip,
    gear,
    pulley,
    hub,
    printAdapter,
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
    const shapes = [
        "plate",
        "tube",
        "shaft",
        "nutStrip",
        "gear",
        "pulley",
        "hub",
        "printAdapter",
        "box",
        "cylinder"
    ] as const;
    return shapes.find((each) => each === shape);
}

/** How hard a spring pulls, wherever it is: a constant force one's. */
const force = {
    forceLb: positive.optional(),
    forceN: positive.optional()
};
/** How much harder it pulls for each inch or millimeter it's stretched past its `restLength`. */
const rate = {
    lbPerIn: positive.optional(),
    nPerMm: positive.optional(),
    restLength: positive.optional()
};

const isOnce = (...values: unknown[]) => values.filter(Boolean).length === 1;

const plainRun = z.strictObject({
    type: z.enum(["chain", "belt", "cable", "spring", "elastic"]),
    /**
     * Its pulleys or sprockets: a part, or its middle at one of a hub's layers or its connectors, as `Hub.name`. For a
     * constant force spring, its coil, then what its end is on.
     */
    around: z.array(z.string()).min(2),
    /** The part that takes up its slack. */
    tensioner: z.string().optional(),
    /** A constant force spring's. The library's say their own. */
    ...force,
    /** Surgical tubing's or a bungee's. */
    ...rate,
    /** The parts it's clamped, tied or hooked to. */
    fixedTo: z.array(z.string()).optional(),
    /** Where a chain is pinned to each side of what's in line with it, such as a clamp a team made: pairs of connectors. */
    breaks: z.array(z.tuple([z.string(), z.string()])).optional(),
    /** How wide a cable or elastic is. */
    diameter: positive.optional(),
    /** A cable's or elastic's, where it isn't rope or tubing, such as a hose of wires. */
    color,
    /**
     * From the axes of what a cable or a belt with ends goes around to its middle, or a list with each one's: 0 for a point
     * that its end starts at. Without, a cable's are cylinders it lies on.
     */
    radius: z
        .union([positive, z.array(z.number().nonnegative()).min(2)])
        .optional(),
    /**
     * A cable or belt that goes from the first of what it's around to the last, winding once around each of those two,
     * rather than in a loop.
     */
    ends: z.literal(true).optional(),
    /** Which way one with ends goes around each, seen from its Z. */
    ways: z
        .array(z.enum(["shortest", "clockwise", "counterclockwise"]))
        .min(2)
        .optional(),
    /** What size it is, where its pulleys don't say. */
    size: z.union([beltSize, chainSize]).optional(),
    /** A belt's. */
    width: positive.optional(),
    /** How many teeth or links it's bought with. */
    teeth: z.int().positive().optional(),
    buy
});

const run = plainRun
    .refine(
        ({ type, forceLb, forceN }) =>
            type === "spring"
                ? !(forceLb && forceN)
                : forceLb === undefined && forceN === undefined,
        "only a spring has a force, given once"
    )
    .refine(
        ({ type, lbPerIn, nPerMm, restLength }) =>
            type === "elastic"
                ? restLength !== undefined && !(lbPerIn && nPerMm)
                : !lbPerIn && !nPerMm && !restLength,
        "an elastic needs a restLength, and maybe one of lbPerIn or nPerMm. Nothing else has them"
    );

/** A spring between two places, for its force alone: what it looks like is in `parts`, or left out. */
const spring = z
    .strictObject({
        /** The connector each end is on, as `Part.connector`. */
        between: z.tuple([z.string(), z.string()]),
        /** Whether it pushes them apart, as a gas or compression spring does. It pulls them together without. */
        pushes: z.literal(true).optional(),
        ...force,
        ...rate
    })
    .refine(
        ({ forceLb, forceN, lbPerIn, nPerMm, restLength }) =>
            isOnce(forceLb, forceN, lbPerIn, nPerMm) &&
            Boolean(lbPerIn || nPerMm) === (restLength !== undefined),
        "needs either a force, as forceLb or forceN, or a rate, as lbPerIn or nPerMm, with its restLength"
    );

const energyChain = z
    .strictObject({
        /** The connector each end is on, as `Part.connector`. It leaves both along the connector's Z. */
        from: z.string(),
        to: z.string(),
        /**
         * A connector in the middle of a round it goes back over on its way to `to`, which it then comes to from behind. Two
         * for a guide with two round corners, which it goes straight between.
         */
        over: z
            .union([z.string(), z.tuple([z.string(), z.string()])])
            .optional(),
        links: z.int().min(4),
        /** One that's sold, whose sizes, weight and page are known. */
        partNumber: z.string().optional(),
        /** From one link to the next. */
        pitch: positive.optional(),
        /** Its bend radius, to the middle of its links. */
        bend: positive.optional(),
        /** Across a link, then its height, from outside. */
        size: z.tuple([positive, positive]).optional(),
        /** The whole chain's. */
        massLb: positive.optional(),
        massKg: positive.optional(),
        buy
    })
    .refine(
        ({ partNumber, pitch, bend, size, buy }) =>
            partNumber
                ? !(pitch || bend || size || buy)
                : pitch && bend && size,
        "an energy chain has either a partNumber from `stock energy chain`, or its own pitch, bend and size"
    );

/** What starts a wire's `through` where its paths take it up to what's next. */
export const FINDS_WAY = "...";

const cable = z.strictObject({
    /** What it is, which sets its size, colors and how tight it bends. */
    wire: z.enum(["power", "battery", "can", "ethernet"]),
    /** In AWG. Each wire but Ethernet has its own: 12 for power, 6 for the battery's, 22 for CAN. */
    gauge: z.int().optional(),
    /** One wire of a pair, such as a battery lead: red for positive, black for negative. Without, both. */
    conductor: z.enum(["positive", "negative"]).optional(),
    /**
     * The connectors it leaves and reaches, as `Part.connector`: it runs out along the first's Z, and in against the last's.
     * Without `to`, it ends in its `joint`, `slack` past its last tie. Another file's cable plugs into that as `Name.joint`.
     */
    from: z.string(),
    to: z.string().optional(),
    /** The connector at its `to` end, where two files' wires join: both halves must be the same. */
    joint: z.enum(["powerpole", "molex-sl", "ethernet", "sb120"]).optional(),
    /** How far past its last tie its joint is. Without, 2 in. */
    slack: positive.optional(),
    /** It runs into the joint it plugs into from that wire's own side, as another contact of one connector: a battery's two leads into its SB120. */
    beside: z.literal(true).optional(),
    /**
     * The zip ties it goes through, in order, as connectors: it lies on each one's Z side, along its X either way. Without,
     * it finds its way along `wirePaths`, or goes straight there where there are none. Empty, it goes straight. After a
     * first `...`, it finds its way to the next by itself, and goes through that toward the one after, or along its X.
     */
    through: z
        .array(z.string())
        .refine(
            (names) => names.slice(1).every((name) => name !== FINDS_WAY),
            "a wire finds its way along wirePaths only up to the first thing it's through"
        )
        .refine(
            ([first, next]) => first !== FINDS_WAY || next !== undefined,
            "name what the wire goes to after ..."
        )
        .optional()
});

/** Where wires run together. Its zip ties, and which wires go along it, are worked out. */
const wirePath = z
    .strictObject({
        /** The plate or tube its points are on, which its zip ties go through, or around the ribs of where it's imported. */
        on: z.string().optional(),
        /** Which side of a tube. */
        face: z.enum(["+y", "-y", "+z", "-z"]).optional(),
        /** Whether its wires are under the plate, rather than on top. */
        under: z.boolean().optional(),
        /**
         * Where it goes, in order: points on that, as its holes are, and the names of what's already there to go through: a
         * hole, a zip tie or an energy chain. One that ends on another joins it.
         */
        at: z.array(z.union([point2, z.string()])).min(2),
        /** The only wires it's for, which then go along no other. */
        for: z
            .array(z.enum(["power", "battery", "can", "ethernet"]))
            .min(1)
            .optional()
    })
    .refine(
        ({ on, at }) => on || at.every((each) => typeof each === "string"),
        {
            message:
                "a wire path with points needs the plate or tube they're on"
        }
    );

const linkage = z.strictObject({
    /** Two connectors that share an axis, such as those of a four bar's last pivot. */
    joins: z.tuple([z.string(), z.string()]),
    /** The two parts whose `moves` go wherever keeps them together. */
    solves: z.tuple([z.string(), z.string()])
});

const sequenceStep = z.strictObject({
    pose: poseName,
    /** Where the game piece is: a game piece, whose place it's at, or a connector. Its own place in the pose without. */
    at: z.string().optional(),
    /** The connector whose Z the game piece goes around on its way here, as around a flywheel. It goes straight without. */
    around: z.string().optional(),
    /** Two connectors kept together on the way here, by the slides the robot is on: a hook, and what it hangs on. */
    holds: z.tuple([z.string(), z.string()]).optional()
});

/** What a robot does, one pose after another, such as taking a game piece from the floor to where it scores, or climbing. */
const sequence = z.strictObject({
    /** The game piece that's taken along. */
    piece: z.string().optional(),
    steps: z.array(z.union([poseName, sequenceStep])).min(2)
});

const assemblyFile = z.strictObject({
    format: z.literal(1),
    name: z.string(),
    units: z.enum(["in", "mm"]),
    /** What it's an assembly of. A robot or drivetrain has to have its electronics. */
    kind: z.enum(["robot", "drivetrain", "mechanism", "bumpers"]).optional(),
    /** The game's, or the team's own. A robot's origin is the middle of its frame, on the floor, with its front toward -Y. */
    limits: z
        .strictObject({
            /** The parts whose outline is the frame perimeter; all of them without. */
            frame: z.array(z.string()).optional(),
            perimeter: positive.optional(),
            /** What it may be in its starting configuration: the box it starts in, X, Y and Z, turned either way around Z. */
            startSize: point3.optional(),
            startHeight: positive.optional(),
            /** The most it's ever past its frame perimeter, and tall. */
            reach: positive.optional(),
            height: positive.optional(),
            /** The steepest ramp its robot drives over, in degrees, and how far it bends over the top: twice as far at a peak. */
            ramp: z
                .strictObject({
                    slope: positive.max(45),
                    crest: positive.max(80).optional()
                })
                .optional(),
            massLb: positive.optional(),
            massKg: positive.optional()
        })
        .optional(),
    /**
     * `block` while it's laid out in blocks, when only what decides the layout is checked. It goes for each assembly in it
     * that doesn't say. `detailed` without.
     */
    stage: z.enum(["block", "detailed"]).optional(),
    /** What the team wants it to do, in Markdown, for whoever works on it next. */
    brief: z.string().max(5000).optional(),
    /** It's as another CAD program had it. Taken out once its parts are swapped and it's been gone through. */
    imported: z.literal(true).optional(),
    /** The few numbers that decide the rest, by what to call them, for formulas to use. As they're written here. */
    sizes: sizesSchema.optional(),
    parts: z.record(name, entry),
    /** Parts listed together, by what to call them. It moves and holds nothing. */
    folders: z.record(name, z.array(z.string()).min(1)).optional(),
    /**
     * How far each part that moves has gone, a slide in `units` and a turn in degrees. All 0 in `start`. `false` leaves a
     * game piece, or an assembly of them, out of it.
     */
    poses: z
        .record(
            poseName,
            z.record(z.string(), z.union([z.number(), z.literal(false)]))
        )
        .optional(),
    /** The pose a robot starts a match in, its starting configuration: `start` without. */
    startingPose: poseName.optional(),
    /** What it goes through in order. Each is checked on the way, and can be played. */
    sequences: z.record(name, sequence).optional(),
    /** The pose it's first shown in, and drawn in its picture: `startingPose` without. */
    shownPose: poseName.optional(),
    /** Each chain or belt, by the sprockets or pulleys it's around. */
    runs: z.record(name, run).optional(),
    /** Each chain that holds wires between two parts as one slides past the other. */
    energyChains: z.record(name, energyChain).optional(),
    /** Each loop of parts, such as a four bar's. */
    linkages: z.record(name, linkage).optional(),
    /** Each spring that's more than a strip or tubing, such as a gas spring. */
    springs: z.record(name, spring).optional(),
    /** What's wired to what: each list is parts wired one to the next. */
    wires: z.array(z.array(z.string()).min(2)).optional(),
    /** Each wire drawn where it runs. Its ends are wired to each other, as `wires` are. */
    cables: z.record(name, cable).optional(),
    /** Where wires run, for each in `cables` with no `through` to follow. */
    wirePaths: z.record(word, wirePath).optional(),
    /** Findings to leave out, each with why. */
    accept: z
        .array(
            z.strictObject({
                check: z.string(),
                parts: z.array(z.string()),
                why: z.string(),
                /** The finding's own, which a consideration has to have. */
                state: z.string().optional(),
                /** Only where this file is checked by itself, since what it's in settles it. */
                alone: z.boolean().optional()
            })
        )
        .optional()
});

export type SizedFile = { file: AssemblyFile } & FileSizes;

/** An assembly file with every formula worked out, and what each used. `readBeside` reads those it takes sizes from. */
export function parseSized(
    text: string,
    path: string,
    readBeside: ReadBeside
): SizedFile {
    let json: unknown;
    try {
        json = JSON.parse(text);
    } catch (error) {
        throw new PartsError(`${path} isn't JSON: ${(error as Error).message}`);
    }
    const { json: whole, ...sized } = withSizes(json, path, readBeside);
    const parsed = assemblyFile.safeParse(whole);
    if (parsed.success) return { file: parsed.data, ...sized };
    const issues = parsed.error.issues.map(
        (issue) =>
            `  ${issue.path.join(".") || "the file"}: ${issue.code === "invalid_key" ? issue.issues[0].message : issue.message}`
    );
    throw new PartsError(
        `${path} isn't a valid assembly:\n${issues.join("\n")}`
    );
}
