/** What a STEP file from any CAD program says is in it: its parts, and the assemblies they're placed in. */
import { stepString } from "../../../fs/src/cli/part-step.ts";
import { PartsError } from "../library.ts";
import {
    type Frame,
    frame,
    inverse,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";

/** A part, an assembly, or both, as many times as it's placed. */
export interface StepProduct {
    /** Its product definition's. */
    id: number;
    name: string;
    solids: number[];
    /** What its solids are measured in. */
    context?: number;
    /** `#rrggbb`, where its first solid has one. */
    color?: string;
    children: StepPlacement[];
    /** Whether it has a shape that isn't a solid, such as a surface. */
    hasOther: boolean;
}

export interface StepPlacement {
    product: StepProduct;
    /** In the axes of the product it's in, in millimeters. */
    at: Frame;
}

const STRING = /'(?:[^']|'')*'/;
const NAMES = new RegExp(`${STRING.source}|#(\\d+)`, "g");
const SOLIDS = ["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS"];
const NOT_SOLIDS = [
    "SHELL_BASED_SURFACE_MODEL",
    "GEOMETRIC_CURVE_SET",
    "GEOMETRIC_SET",
    "FACETED_BREP",
    "TESSELLATED_SHELL",
    "TESSELLATED_SOLID"
];
/** The kinds found by looking through the file, rather than by a reference to one. */
const LISTED = new Set([
    "SHAPE_DEFINITION_REPRESENTATION",
    "SHAPE_REPRESENTATION_RELATIONSHIP",
    "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION",
    "NEXT_ASSEMBLY_USAGE_OCCURRENCE",
    "PRODUCT_DEFINITION",
    "MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION",
    "STYLED_ITEM",
    "OVER_RIDING_STYLED_ITEM"
]);
const PREFIXES: Record<string, number> = {
    ".MILLI.": 1,
    ".CENTI.": 10,
    ".DECI.": 100,
    ".MICRO.": 1e-3,
    ".KILO.": 1e6,
    $: 1000
};

/** An entity's text, without the spaces and line breaks each program puts in different places. */
function tidy(text: string): string {
    return text.replace(/'(?:[^']|'')*'|\/\*[\s\S]*?\*\/|\s+/g, (match) =>
        match.startsWith("'") ? match.replace(/[\r\n]+/g, "") : ""
    );
}

/**
 * The file as brepkit can read it. It takes a `#` in a name for a reference, and misses numbers with a space after them,
 * as SolidWorks writes.
 */
export function readable(text: string): string {
    return tidy(text)
        .replace(
            /'(?:[^']|'')*'/g,
            (name) => `'${name.slice(1, -1).replace(/[^\w .]/g, "_")}'`
        )
        .replaceAll(";", ";\n");
}

/** What's between an entity's brackets, split at its own commas. */
export function argumentsOf(entity: string): string[] {
    const found: string[] = [];
    let depth = 0;
    let isName = false;
    let start = 0;
    for (let i = entity.indexOf("("); i < entity.length; i++) {
        const character = entity[i];
        if (character === "'") isName = !isName;
        if (isName) continue;
        if (character === "(") {
            if (depth++ === 0) start = i + 1;
        } else if (character === ")" || (character === "," && depth === 1)) {
            if (character === ")" && --depth > 0) continue;
            found.push(entity.slice(start, i));
            start = i + 1;
            if (depth === 0) break;
        }
    }
    return found;
}

function referencesIn(entity: string): number[] {
    return [...entity.matchAll(NAMES)].flatMap(([, id]) =>
        id === undefined ? [] : [Number(id)]
    );
}

const reference = (argument: string) => Number(argument.slice(1));

/** A name as it's read, from how STEP spells quotes and letters past ASCII. */
function textOf(argument: string): string {
    if (!argument.startsWith("'")) return "";
    return argument
        .slice(1, -1)
        .replaceAll("''", "'")
        .replace(/\\X2\\([0-9A-F]+)\\X0\\/gi, (_, hex: string) =>
            String.fromCharCode(
                ...hex.match(/.{4}/g)!.map((each) => parseInt(each, 16))
            )
        )
        .replace(/\\X\\([0-9A-F]{2})/gi, (_, hex: string) =>
            String.fromCharCode(parseInt(hex, 16))
        )
        .replaceAll("\\\\", "\\")
        .trim();
}

export class StepFile {
    /** Where each entity's text starts and ends, by its number: a robot's file has millions. */
    private readonly starts: number[] = [];
    private readonly ends: number[] = [];
    private readonly listed = new Map<string, number[]>();
    private readonly scales = new Map<number, number>();

    constructor(private readonly text: string) {
        const start = text.search(/\bDATA\s*(\([^;]*\))?\s*;/);
        if (!text.includes("ISO-10303-21") || start < 0) {
            throw new PartsError("isn't a STEP file");
        }
        this.index(text.indexOf(";", start) + 1);
    }

    /** Notes where every entity is, since a robot's file is too large to take apart all at once. */
    private index(from: number): void {
        const { text } = this;
        const head = /\s*(?:\/\*[\s\S]*?\*\/\s*)*#(\d+)\s*=\s*/y;
        const next = /[;'/]/g;
        for (let at = from; ; ) {
            head.lastIndex = at;
            const match = head.exec(text);
            if (!match) return;
            const start = head.lastIndex;
            let end = start;
            for (;;) {
                next.lastIndex = end;
                const stop = next.exec(text);
                if (!stop) throw new PartsError("ends partway through");
                end = stop.index;
                if (stop[0] === ";") break;
                const isName = stop[0] === "'";
                if (isName || text[end + 1] === "*") {
                    end = text.indexOf(isName ? "'" : "*/", end + 1);
                    if (end < 0) throw new PartsError("ends partway through");
                }
                end++;
            }
            const id = Number(match[1]);
            this.starts[id] = start;
            this.ends[id] = end;
            const type = /^\w*/.exec(text.slice(start, start + 50))![0];
            if (LISTED.has(type)) {
                const known = this.listed.get(type);
                if (known) known.push(id);
                else this.listed.set(type, [id]);
            }
            at = end + 1;
        }
    }

    entity(id: number): string {
        const start = this.starts[id];
        if (start === undefined) {
            throw new PartsError(`names #${id}, which isn't in it`);
        }
        return tidy(this.text.slice(start, this.ends[id]));
    }

    typeOf(id: number): string {
        return /^\w*/.exec(this.entity(id))![0];
    }

    private all(type: string): number[] {
        return this.listed.get(type) ?? [];
    }

    private argumentsAt(id: number): string[] {
        return argumentsOf(this.entity(id));
    }

    /** One part of an entity that's several types at once. */
    private partOf(id: number, type: string): string[] | undefined {
        const entity = this.entity(id);
        const at = entity.search(new RegExp(`\\b${type}\\(`));
        return at < 0 ? undefined : argumentsOf(entity.slice(at));
    }

    /** The products nothing else holds. */
    roots(): StepProduct[] {
        const products = new Map<number, StepProduct>();
        const shapes = new Map<number, number>();
        const uses = new Map<number, [number, number]>();
        for (const id of this.all("NEXT_ASSEMBLY_USAGE_OCCURRENCE")) {
            const [, , , parent, child] = this.argumentsAt(id);
            uses.set(id, [reference(parent), reference(child)]);
        }
        const definedBy = (shape: number) =>
            reference(this.argumentsAt(shape)[2]);
        for (const id of this.all("SHAPE_DEFINITION_REPRESENTATION")) {
            const [shape, representation] = this.argumentsAt(id).map(reference);
            shapes.set(definedBy(shape), representation);
        }
        const same = new Map<number, number[]>();
        for (const id of this.all("SHAPE_REPRESENTATION_RELATIONSHIP")) {
            const [, , a, b] = this.argumentsAt(id);
            const pair = [reference(a), reference(b)];
            for (const [from, to] of [pair, [...pair].reverse()]) {
                same.set(from, [...(same.get(from) ?? []), to]);
            }
        }
        const colors = this.colors();
        const itemsOf = (representation: number | undefined) => {
            const found: { item: number; context: number }[] = [];
            const seen = new Set<number>();
            const next = representation === undefined ? [] : [representation];
            for (let id = next.pop(); id !== undefined; id = next.pop()) {
                if (seen.has(id)) continue;
                seen.add(id);
                const [, items, context] = this.argumentsAt(id);
                for (const item of referencesIn(items ?? "")) {
                    found.push({ item, context: reference(context) });
                }
                next.push(...(same.get(id) ?? []));
            }
            return found;
        };
        for (const id of this.all("PRODUCT_DEFINITION")) {
            const items = itemsOf(shapes.get(id)).map((each) => ({
                ...each,
                type: this.typeOf(each.item)
            }));
            const made = items.filter(({ type }) => SOLIDS.includes(type));
            const solids = made.map(({ item }) => item);
            products.set(id, {
                id,
                name: this.nameOf(id),
                solids,
                context: made.at(0)?.context,
                color: solids
                    .map((solid) => colors.get(solid))
                    .find((color) => color !== undefined),
                children: [],
                hasOther: items.some(({ type }) => NOT_SOLIDS.includes(type))
            });
        }
        const placed = new Map<number, number>();
        for (const id of this.all("CONTEXT_DEPENDENT_SHAPE_REPRESENTATION")) {
            const [relation, shape] = this.argumentsAt(id).map(reference);
            placed.set(definedBy(shape), relation);
        }
        const inside = new Set<number>();
        for (const [use, [parent, child]] of uses) {
            const [outer, inner] = [products.get(parent), products.get(child)];
            if (!outer || !inner) continue;
            inside.add(child);
            const relation = placed.get(use);
            outer.children.push({
                product: inner,
                at:
                    relation === undefined
                        ? WORLD
                        : this.placement(relation, shapes.get(child))
            });
        }
        return [...products.values()].filter(
            ({ id, solids, children, hasOther }) =>
                !inside.has(id) &&
                (solids.length > 0 || children.length > 0 || hasOther)
        );
    }

    private nameOf(definition: number): string {
        const [, , formation] = this.argumentsAt(definition);
        const [, , product] = this.argumentsAt(reference(formation));
        const [id, name] = this.argumentsAt(reference(product)).map(textOf);
        return name || id;
    }

    /** Where a relationship puts a product's own representation in the one it's in. */
    private placement(relation: number, own: number | undefined): Frame {
        const related = this.partOf(relation, "REPRESENTATION_RELATIONSHIP");
        const [operator] =
            this.partOf(
                relation,
                "REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION"
            ) ?? [];
        if (!related || operator === undefined) return WORLD;
        const [first, second] = related.slice(2).map(reference);
        const [, , a, b] = this.argumentsAt(reference(operator)).map((each) =>
            each.startsWith("#") ? reference(each) : 0
        );
        const from = this.axes(a, this.millimetersIn(first));
        const to = this.axes(b, this.millimetersIn(second));
        // Most programs give the child's first, but not all
        return second === own && first !== own
            ? within(from, inverse(to))
            : within(to, inverse(from));
    }

    private axes(id: number, scale: number): Frame {
        const [, origin, z, x] = this.argumentsAt(id);
        const vector = (argument: string | undefined): Vec3 | undefined =>
            argument?.startsWith("#")
                ? this.numbers(reference(argument))
                : undefined;
        const at = vector(origin)!.map((value) => value * scale) as Vec3;
        return frame(at, vector(z) ?? [0, 0, 1], vector(x) ?? [1, 0, 0]);
    }

    private numbers(id: number): Vec3 {
        const [, list] = this.argumentsAt(id);
        return list.slice(1, -1).split(",").map(Number) as Vec3;
    }

    /** How many millimeters a representation's unit is. */
    private millimetersIn(representation: number): number {
        return this.millimeters(reference(this.argumentsAt(representation)[2]));
    }

    /** How many millimeters a context's unit is. */
    millimeters(context: number): number {
        const known = this.scales.get(context);
        if (known !== undefined) return known;
        const [units] =
            this.partOf(context, "GLOBAL_UNIT_ASSIGNED_CONTEXT") ?? [];
        const length = referencesIn(units ?? "").find((id) =>
            this.entity(id).includes("LENGTH_UNIT(")
        );
        const scale = length === undefined ? 1 : this.millimetersOf(length);
        this.scales.set(context, scale);
        return scale;
    }

    private millimetersOf(unit: number): number {
        const [prefix] = this.partOf(unit, "SI_UNIT") ?? [];
        if (prefix !== undefined) return PREFIXES[prefix] ?? 1;
        const [, factor] = this.partOf(unit, "CONVERSION_BASED_UNIT") ?? [];
        if (factor === undefined) return 1;
        const [value, base] = this.argumentsAt(reference(factor));
        return (
            Number(argumentsOf(value)[0]) * this.millimetersOf(reference(base))
        );
    }

    private colors(): Map<number, string> {
        const colors = new Map<number, string>();
        for (const id of [
            ...this.all("STYLED_ITEM"),
            ...this.all("OVER_RIDING_STYLED_ITEM")
        ]) {
            const [, styles, item] = this.argumentsAt(id);
            const target = reference(item);
            if (colors.has(target) || !SOLIDS.includes(this.typeOf(target))) {
                continue;
            }
            const color = this.closure(referencesIn(styles))
                .map((each) => this.entity(each))
                .find((entity) => entity.startsWith("COLOUR_RGB("));
            if (!color) continue;
            const [, ...channels] = argumentsOf(color);
            const hex = channels.map((channel) =>
                Math.round(Math.min(1, Math.max(0, Number(channel))) * 255)
                    .toString(16)
                    .padStart(2, "0")
            );
            colors.set(target, `#${hex.join("")}`);
        }
        return colors;
    }

    /** The entities that say what color everything is. */
    styles(): number[] {
        return this.all(
            "MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION"
        );
    }

    /** Some entities, and all they refer to. */
    closure(ids: readonly number[]): number[] {
        const found = new Set<number>();
        const next = [...ids];
        for (let id = next.pop(); id !== undefined; id = next.pop()) {
            if (found.has(id)) continue;
            found.add(id);
            next.push(...referencesIn(this.entity(id)));
        }
        return [...found];
    }

    /** Two opposite corners of about the box around some solids, in millimeters, for one brepkit can't read. */
    boxAround(solids: readonly number[], scale: number): [Vec3, Vec3] {
        const low: Vec3 = [Infinity, Infinity, Infinity];
        const high: Vec3 = [-Infinity, -Infinity, -Infinity];
        const reach = (middle: Vec3, by: Vec3) => {
            for (const axis of [0, 1, 2]) {
                const [at, out] = [middle[axis] * scale, by[axis] * scale];
                low[axis] = Math.min(low[axis], at - out);
                high[axis] = Math.max(high[axis], at + out);
            }
        };
        for (const id of this.closure(solids)) {
            const entity = this.entity(id);
            if (entity.startsWith("VERTEX_POINT(")) {
                const [, point] = argumentsOf(entity);
                reach(this.numbers(reference(point)), [0, 0, 0]);
            } else if (entity.startsWith("CIRCLE(")) {
                const [, at, radius] = argumentsOf(entity);
                const { origin, z } = this.axes(reference(at), 1);
                const across = z.map(
                    (each) =>
                        Number(radius) * Math.sqrt(Math.max(0, 1 - each * each))
                ) as Vec3;
                reach(origin, across);
            }
        }
        return [low, high];
    }
}

/** Writes a STEP file, whose entities are numbered as they're added. */
export class StepWriter {
    private readonly lines: string[] = [];
    readonly context: number;
    private readonly application: number;
    private readonly partContext: number;
    private readonly origin: number;

    constructor(private readonly name: string) {
        const unit = this.add(
            "(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))"
        );
        const angle = this.add(
            "(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))"
        );
        const solid = this.add(
            "(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())"
        );
        const near = this.add(
            `UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),#${unit},'distance_accuracy_value','')`
        );
        this.context = this.add(
            `(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${near}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${unit},#${angle},#${solid}))REPRESENTATION_CONTEXT('',''))`
        );
        this.application = this.add("APPLICATION_CONTEXT('automotive_design')");
        this.add(
            `APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${this.application})`
        );
        this.partContext = this.add(
            `PRODUCT_CONTEXT('',#${this.application},'mechanical')`
        );
        this.origin = this.axes(WORLD);
    }

    add(entity: string): number {
        this.lines.push(entity);
        return this.lines.length;
    }

    axes({ origin, x, z }: Frame): number {
        const list = (values: Vec3) =>
            `(${values.map((value) => real(value)).join(",")})`;
        const at = this.add(`CARTESIAN_POINT('',${list(origin)})`);
        const up = this.add(`DIRECTION('',${list(z)})`);
        const right = this.add(`DIRECTION('',${list(x)})`);
        return this.add(`AXIS2_PLACEMENT_3D('',#${at},#${up},#${right})`);
    }

    /** Copies entities from another file, with all they refer to, and says what each is now. `given` are already here. */
    copy(
        file: StepFile,
        ids: readonly number[],
        given: ReadonlyMap<number, number> = new Map()
    ): Map<number, number> {
        const now = new Map(given);
        const order = [...ids];
        const wanted: number[] = [];
        const seen = new Set(given.keys());
        for (let id = order.pop(); id !== undefined; id = order.pop()) {
            if (seen.has(id)) continue;
            seen.add(id);
            wanted.push(id);
            order.push(...referencesIn(file.entity(id)));
        }
        const first = this.lines.length + 1;
        wanted.forEach((id, i) => now.set(id, first + i));
        for (const id of wanted) {
            this.add(
                file
                    .entity(id)
                    .replace(NAMES, (match, each?: string) =>
                        each === undefined ? match : `#${now.get(Number(each))}`
                    )
            );
        }
        return now;
    }

    /** A product with these solids, which is a part, or none, which is an assembly. */
    product(
        name: string,
        solids: readonly number[],
        { description = "", context = this.context } = {}
    ): WrittenProduct {
        const label = stepString(name);
        const product = this.add(
            `PRODUCT(${label},${label},${stepString(description)},(#${this.partContext}))`
        );
        this.add(`PRODUCT_RELATED_PRODUCT_CATEGORY('part','',(#${product}))`);
        const formation = this.add(
            `PRODUCT_DEFINITION_FORMATION('','',#${product})`
        );
        const design = this.add(
            `PRODUCT_DEFINITION_CONTEXT('part definition',#${this.application},'design')`
        );
        const definition = this.add(
            `PRODUCT_DEFINITION('design','',#${formation},#${design})`
        );
        const items = [this.origin, ...solids].map((id) => `#${id}`).join(",");
        const type = solids.length
            ? "ADVANCED_BREP_SHAPE_REPRESENTATION"
            : "SHAPE_REPRESENTATION";
        const representation = this.add(
            `${type}(${label},(${items}),#${context})`
        );
        const shape = this.add(
            `PRODUCT_DEFINITION_SHAPE('','',#${definition})`
        );
        this.add(
            `SHAPE_DEFINITION_REPRESENTATION(#${shape},#${representation})`
        );
        return { definition, representation };
    }

    place(
        parent: WrittenProduct,
        child: WrittenProduct,
        name: string,
        at: Frame
    ): void {
        const label = stepString(name);
        const move = this.add(
            `ITEM_DEFINED_TRANSFORMATION('','',#${this.origin},#${this.axes(at)})`
        );
        const relation = this.add(
            `(REPRESENTATION_RELATIONSHIP('','',#${child.representation},#${parent.representation})REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#${move})SHAPE_REPRESENTATION_RELATIONSHIP())`
        );
        const use = this.add(
            `NEXT_ASSEMBLY_USAGE_OCCURRENCE(${label},${label},'',#${parent.definition},#${child.definition},$)`
        );
        const shape = this.add(`PRODUCT_DEFINITION_SHAPE('','',#${use})`);
        this.add(
            `CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#${relation},#${shape})`
        );
    }

    /** Colors solids and faces, those with one of their own after what they're on. */
    paint(styled: readonly { item: number; color: string }[]): void {
        if (!styled.length) return;
        const items = styled.map(({ item, color }) => {
            const channels = [1, 3, 5].map((at) =>
                real(parseInt(color.slice(at, at + 2), 16) / 255)
            );
            const rgb = this.add(`COLOUR_RGB('',${channels.join(",")})`);
            const paint = this.add(`FILL_AREA_STYLE_COLOUR('',#${rgb})`);
            const fill = this.add(`FILL_AREA_STYLE('',(#${paint}))`);
            const area = this.add(`SURFACE_STYLE_FILL_AREA(#${fill})`);
            const side = this.add(`SURFACE_SIDE_STYLE('',(#${area}))`);
            const usage = this.add(`SURFACE_STYLE_USAGE(.BOTH.,#${side})`);
            const style = this.add(
                `PRESENTATION_STYLE_ASSIGNMENT((#${usage}))`
            );
            return this.add(`STYLED_ITEM('color',(#${style}),#${item})`);
        });
        this.add(
            `MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',(${items.map((id) => `#${id}`).join(",")}),#${this.context})`
        );
    }

    toString(): string {
        const data = this.lines.map((line, i) => `#${i + 1}=${line};`);
        return [
            "ISO-10303-21;",
            "HEADER;",
            "FILE_DESCRIPTION((''),'2;1');",
            `FILE_NAME(${stepString(this.name)},'',(''),(''),'FRCDesignApp','FRCDesignApp','');`,
            "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));",
            "ENDSEC;",
            "DATA;",
            ...data,
            "ENDSEC;",
            "END-ISO-10303-21;",
            ""
        ].join("\n");
    }
}

export interface WrittenProduct {
    definition: number;
    representation: number;
}

/** STEP's reals have a point, whatever else they have. */
function real(value: number): string {
    const text = String(Number(value.toFixed(12)) + 0);
    if (text.includes("e"))
        return value.toExponential().replace(/^(-?\d)e/, "$1.e");
    return text.includes(".") ? text : `${text}.`;
}
