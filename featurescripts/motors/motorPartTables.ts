/**
 * FRCDesign's library motors, generated for FRCDesignApp: FRC's motors, each one part modeled from its dimensions, with
 * its accessories (back caps, shafts, encoders, controllers) built into it.
 *
 * Each motor is a file in `shapes/` (see `MotorShape`), measured from FRCDesignLib's simplified model of it and colored
 * as that model is, face by face. The studio asks Motor first, then shows only that motor's own options, as
 * FRCDesignLib's Part Studio or assembly of it does, less its Simplified Model and Vendor: the part is already simple,
 * and Vendor only names who sells it.
 *
 * This is the source of three things, which must agree:
 *
 * - motorPartTables.gen.fs: the enums and data the motor feature builds from.
 * - The configuration of the Part Studio exposing it (`STUDIOS`), built by `fs build motors` and released by
 *   `fs release motors`.
 * - motors.gen.json: the same catalog for FRCDesign, which inserts the studio with a configuration of these option
 *   ids. FRCDesign stores those configurations in documents, so never rename or remove a released option id; add new
 *   ones.
 */

import { ConfiguredStudio, Input, Option, readLocations, type Combination } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const FOLDER = dirname(modulePath(import.meta.url));

/** A point in a sketch, in millimeters: in a revolve's profile, (radius, z); in an extrude's, (x, y) on its plane. */
export type Point = [number, number];

/**
 * A closed outline, point to point: straight between two points, or an arc through a `{ through }` point between
 * them. The last point joins the first.
 */
export type Path = (Point | { through: Point })[];

/** A closed shape in an extrude's sketch. Every region inside one shape but no other is extruded. */
export type Shape = { path: Path } | { circle: [number, number, number] } | { rect: [number, number, number, number] };

/** Which choices an operation, a part's name or its mass needs: each input's options, any of which is enough. */
export type When = Record<string, string[]>;

interface Operation {
    /** `#rrggbb`: the faces it makes, as FRCDesignLib colors them. The motor's first operation's is the part's own. */
    color: string;
    /** Only built with these choices (every input named, one of its options). */
    when?: When;
}

/** Its profile revolved about the Z axis. */
export interface Revolve extends Operation {
    op: "revolve";
    profile: Path;
    cut?: boolean;
}

/**
 * Its shapes extruded from `from` to `to` along the plane's normal: on the XY plane by default, or on `plane`
 * (origin and normal in millimeters and directions; `x`, the sketch's x direction). Patterned `count` times about the
 * Z axis, a turn apart, starting turned `start` degrees.
 */
export interface Extrude extends Operation {
    op: "extrude";
    shapes: Shape[];
    from: number;
    to: number;
    cut?: boolean;
    plane?: { origin: [number, number, number]; normal: [number, number, number]; x: [number, number, number] };
    pattern?: { count: number; start?: number };
}

export type MotorOperation = Revolve | Extrude;

/** One of a motor's options: a List, or a checkbox (`kind: "boolean"`), shown with the motor alone, or `shownWhen`. */
export interface MotorInput {
    /** The configuration input's id, and the feature parameter's: unique across motors, so prefixed by the motor's. */
    id: string;
    name: string;
    kind?: "enum" | "boolean";
    /** A List's options: ids are FeatureScript identifiers, kept once released. */
    options?: { id: string; name: string }[];
    default: string;
    /** The motor's other inputs' options that show it, as `When` reads. */
    shownWhen?: When;
}

/** A name, part number or vendor of the part for some choices, over the motor's own. */
export interface Variant {
    when: When;
    name?: string;
    partNumber?: string;
    vendor?: string;
}

/** A motor: `shapes/<id>.json`. Lengths are millimeters, its mounting face's center the origin, its shaft up (+Z). */
export interface MotorShape {
    /** Its `Motor` enum value: a FeatureScript identifier, kept once released. */
    id: string;
    /** As the Motor list shows it. */
    name: string;
    /** As FRCDesignLib names the part, and its vendor's part number. */
    part: { name: string; vendor: string; partNumber?: string };
    variants?: Variant[];
    /** In kilograms, FRCDesignLib's, with what each choice adds. */
    mass: number;
    masses?: { when: When; mass: number }[];
    /**
     * Where its mounting face is for some choices, when it isn't at the origin (the first that's met): the part is
     * moved down the Z axis by `z` to put it there. As the NEO Vortex's own face is, without the front mount it's
     * modeled behind.
     */
    origins?: { when: When; z: number }[];
    inputs?: MotorInput[];
    operations: MotorOperation[];
    /** Where its measurements came from. */
    source: string;
}

// The Motor list's order: FRCDesign's (`fs cots motor`)
export const ORDER = [
    "KRAKEN_X60",
    "KRAKEN_X44",
    "FALCON_500",
    "FALCON_500_V3",
    "NEO",
    "NEO_2",
    "NEO_VORTEX",
    "NEO_550",
    "CIM",
    "MINI_CIM",
    "RS_775",
    "MINION",
    "PULSAR_775"
];

/** Its file in `shapes/`: `KRAKEN_X60` is `kraken-x60.json`. */
export const shapeFile = (id: string): string => join(FOLDER, "shapes", id.toLowerCase().replaceAll("_", "-") + ".json");

function readShapes(): MotorShape[] {
    const files = definitionFiles();
    return ORDER.map((id) => {
        const shape = JSON.parse(files.readText(shapeFile(id))) as MotorShape;
        if (shape.id !== id) throw new Error(`${shapeFile(id)} is ${shape.id}`);
        return shape;
    });
}

export const MOTORS = readShapes();

const enumName = (inputId: string): string => "Motor" + inputId[0]!.toUpperCase() + inputId.slice(1);

export const Motor = new Enum(
    "Motor",
    MOTORS.map((motor) => motor.id),
    Object.fromEntries(MOTORS.map((motor) => [motor.id, motor.name]))
);

export const INPUT_ENUMS: Enum[] = MOTORS.flatMap((motor) =>
    (motor.inputs ?? [])
        .filter((input) => input.kind !== "boolean")
        .map(
            (input) =>
                new Enum(
                    enumName(input.id),
                    input.options!.map((option) => option.id),
                    Object.fromEntries(input.options!.map((option) => [option.id, option.name]))
                )
        )
);

function check(motor: MotorShape): void {
    const inputs = new Map((motor.inputs ?? []).map((input) => [input.id, input]));
    const checkWhen = (when: When | undefined, where: string): void => {
        for (const [id, options] of Object.entries(when ?? {})) {
            const input = inputs.get(id);
            if (input === undefined) throw new Error(`${motor.id} ${where}: no input ${id}`);
            const ids = input.kind === "boolean" ? ["false", "true"] : input.options!.map((option) => option.id);
            for (const option of options) {
                if (!ids.includes(option)) throw new Error(`${motor.id} ${where}: ${id} has no option ${option}`);
            }
        }
    };
    motor.operations.forEach((operation, index) => checkWhen(operation.when, `operation ${index}`));
    motor.variants?.forEach((variant, index) => checkWhen(variant.when, `variant ${index}`));
    motor.masses?.forEach((mass, index) => checkWhen(mass.when, `mass ${index}`));
    motor.origins?.forEach((origin, index) => checkWhen(origin.when, `origin ${index}`));
    for (const input of inputs.values()) checkWhen(input.shownWhen, `input ${input.id}`);
    if (motor.operations[0]?.when !== undefined || motor.operations[0]?.cut) {
        throw new Error(`${motor.id}: its first operation is always built, and adds`);
    }
}
MOTORS.forEach(check);

// The configuration

const motorInput = new Input({
    id: "motor",
    name: "Motor",
    parameter: "motor",
    enumName: Motor.name,
    options: MOTORS.map((motor) => new Option({ id: motor.id, name: motor.name, value: motor.id })),
    default: MOTORS[0]?.id
});

function shownWhen(motor: MotorShape, when: When | undefined): Combination[] {
    // Each combination of the options `when` names, with the motor
    let combinations: Record<string, string>[] = [{ motor: motor.id }];
    for (const [id, options] of Object.entries(when ?? {})) {
        combinations = combinations.flatMap((combination) => options.map((option) => ({ ...combination, [id]: option })));
    }
    return combinations;
}

function configurationInput(motor: MotorShape, input: MotorInput): Input {
    if (input.kind === "boolean") {
        return new Input({
            id: input.id,
            name: input.name,
            parameter: input.id,
            kind: "boolean",
            default: input.default,
            shownWhen: shownWhen(motor, input.shownWhen)
        });
    }
    return new Input({
        id: input.id,
        name: input.name,
        parameter: input.id,
        enumName: enumName(input.id),
        options: input.options!.map((option) => new Option({ id: option.id, name: option.name, value: option.id })),
        default: input.default,
        shownWhen: shownWhen(motor, input.shownWhen)
    });
}

export const MATE_CONNECTOR = "mateConnector";

export const STUDIOS = {
    motor: new ConfiguredStudio({
        name: "motor",
        feature: "libraryMotor",
        inputs: [motorInput, ...MOTORS.flatMap((motor) => (motor.inputs ?? []).map((input) => configurationInput(motor, input)))],
        tab: "Motor",
        mateConnector: MATE_CONNECTOR
    })
};

// Where the studio was last released: `fs release motors` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

/** Whether `choices` (input id to option id, "true" or "false" for a checkbox) meet `when`. */
export function meets(when: When | undefined, choices: Readonly<Record<string, string>>): boolean {
    return Object.entries(when ?? {}).every(([id, options]) => options.includes(choices[id]!));
}

/** A motor's name, vendor, part number and mass with `choices`, each input's default where it's left out. */
export function partFor(motor: MotorShape, choices: Readonly<Record<string, string>>): {
    name: string;
    vendor: string;
    partNumber?: string;
    mass: number;
} {
    const all = { ...Object.fromEntries((motor.inputs ?? []).map((input) => [input.id, input.default])), ...choices };
    const part: { name: string; vendor: string; partNumber?: string } = { ...motor.part };
    for (const variant of motor.variants ?? []) {
        if (!meets(variant.when, all)) continue;
        if (variant.name !== undefined) part.name = variant.name;
        if (variant.vendor !== undefined) part.vendor = variant.vendor;
        if (variant.partNumber !== undefined) part.partNumber = variant.partNumber;
        break;
    }
    const mass = motor.mass + (motor.masses ?? []).filter((each) => meets(each.when, all)).reduce((sum, each) => sum + each.mass, 0);
    return { ...part, mass };
}

export const MATERIAL = "Motor";

/** Every configuration the studio shows, with the part it makes. */
export function records(): { values: Record<string, string>; name: string; vendor: string; partNumber?: string; material: string }[] {
    return STUDIOS.motor.combinations().map((values) => {
        const motor = MOTORS.find((each) => each.id === values.motor)!;
        const { name, vendor, partNumber } = partFor(motor, values);
        return { values, name, vendor, ...(partNumber ? { partNumber } : {}), material: MATERIAL };
    });
}

// FeatureScript

const point = ([x, y]: Point): string => `vector(${number(x)}, ${number(y)}) * millimeter`;
const vector3 = (v: readonly number[]): string => `vector(${v.map(number).join(", ")})`;

function color(hex: string): string {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `color(${r} / 255, ${g} / 255, ${b} / 255)`;
}

function path(points: Path): string {
    return (
        "[" +
        points
            .map((each) => (Array.isArray(each) ? point(each) : `{ "through" : ${point(each.through)} }`))
            .join(", ") +
        "]"
    );
}

function shape(each: Shape): string {
    if ("path" in each) return `{ "path" : ${path(each.path)} }`;
    if ("circle" in each) {
        const [x, y, r] = each.circle;
        return `{ "center" : ${point([x, y])}, "radius" : ${number(r)} * millimeter }`;
    }
    const [x0, y0, x1, y1] = each.rect;
    return `{ "path" : ${path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])} }`;
}

function when(motor: MotorShape, value: When): string {
    const inputs = new Map((motor.inputs ?? []).map((input) => [input.id, input]));
    const entries = Object.entries(value).map(([id, options]) => {
        const input = inputs.get(id)!;
        const values = options.map((option) => (input.kind === "boolean" ? option : `${enumName(id)}.${option}`));
        return `${string(id)} : [${values.join(", ")}]`;
    });
    return `{ ${entries.join(", ")} }`;
}

function operation(motor: MotorShape, op: MotorOperation): string {
    const fields: string[] = [
        `"operation" : MotorOperation.${op.op.toUpperCase()}`,
        `"color" : ${color(op.color)}`,
        `"cut" : ${op.cut ? "true" : "false"}`
    ];
    if (op.when) fields.push(`"when" : ${when(motor, op.when)}`);
    if (op.op === "revolve") {
        fields.push(`"profile" : ${path(op.profile)}`);
    } else {
        fields.push(`"shapes" : [${op.shapes.map(shape).join(", ")}]`);
        fields.push(`"from" : ${number(op.from)} * millimeter`, `"to" : ${number(op.to)} * millimeter`);
        if (op.plane) {
            fields.push(
                `"plane" : plane(${vector3(op.plane.origin)} * millimeter, ${vector3(op.plane.normal)}, ${vector3(op.plane.x)})`
            );
        }
        if (op.pattern) {
            fields.push(`"count" : ${op.pattern.count}`);
            if (op.pattern.start) fields.push(`"start" : ${number(op.pattern.start)} * degree`);
        }
    }
    return `{ ${fields.join(", ")} }`;
}

function motorEntry(motor: MotorShape): string {
    const variants = (motor.variants ?? []).map((variant) => {
        const fields = [`"when" : ${when(motor, variant.when)}`];
        if (variant.name !== undefined) fields.push(`"name" : ${string(variant.name)}`);
        if (variant.vendor !== undefined) fields.push(`"vendor" : ${string(variant.vendor)}`);
        if (variant.partNumber !== undefined) fields.push(`"partNumber" : ${string(variant.partNumber)}`);
        return `{ ${fields.join(", ")} }`;
    });
    const masses = (motor.masses ?? []).map(
        (each) => `{ "when" : ${when(motor, each.when)}, "mass" : ${number(each.mass)} * kilogram }`
    );
    const fields = [
        `"name" : ${string(motor.part.name)}`,
        `"vendor" : ${string(motor.part.vendor)}`,
        ...(motor.part.partNumber ? [`"partNumber" : ${string(motor.part.partNumber)}`] : []),
        `"mass" : ${number(motor.mass)} * kilogram`,
        `"masses" : [${masses.join(", ")}]`,
        `"origins" : [${(motor.origins ?? [])
            .map((origin) => `{ "when" : ${when(motor, origin.when)}, "z" : ${number(origin.z)} * millimeter }`)
            .join(", ")}]`,
        `"variants" : [${variants.join(", ")}]`,
        `"operations" : [\n            ${motor.operations.map((op) => operation(motor, op)).join(",\n            ")}\n        ]`
    ];
    return `    ${Motor.get(motor.id)} : {\n        ${fields.join(",\n        ")}\n    }`;
}

export const CONTENTS = [
    Motor,
    ...INPUT_ENUMS,
    new Code(
        "/** What each motor is built from, in order (see motorPartTables.ts's `MotorShape`). */\n" +
            "export enum MotorOperation\n{\n    REVOLVE,\n    EXTRUDE\n}\n"
    ),
    new Code(
        "/** Each motor's part, its mass with each choice, and the operations it's built from. */\n" +
            `export const MOTORS = {\n${MOTORS.map(motorEntry).join(",\n")}\n};`
    )
];

// FRCDesign's manifest

export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/motors/motorPartTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                { ...studio.manifest(), location: LOCATIONS[name] ?? null, records: records() }
            ])
        ),
        motors: MOTORS.map((motor) => ({ id: motor.id, name: motor.name, partName: motor.part.name, mass: motor.mass }))
    };
}

export const EXPORTS = { "motors.gen.json": jsonDumps(manifest(), 2) + "\n" };
