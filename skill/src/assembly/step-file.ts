/** What a STEP file from any CAD program says is in it: its parts, and the assemblies they're placed in. */
import { stepString } from "../../../fs/src/cli/part-step.ts";
import { PartsError } from "../library.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    frame,
    inverse,
    scale,
    sub,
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
    /** What it's drawn as where it has no solids: faces that were never joined up. */
    surfaces: number[];
    /** What its solids or surfaces are measured in. */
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

/** How near two solids of one part are, in millimeters. */
const TOUCHING = 0.1;
const ARC_POINTS = 16;
/** In millimeters. */
const HAIR = 0.05;
const STRING = /'(?:[^']|'')*'/;
const NAMES = new RegExp(`${STRING.source}|#(\\d+)`, "g");
const SOLIDS = ["MANIFOLD_SOLID_BREP", "BREP_WITH_VOIDS"];
const SURFACES = "SHELL_BASED_SURFACE_MODEL";
const NOT_SOLIDS = [
    SURFACES,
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

/** Without surfaces a hair off another, as where a cut leaves a sliver, which brepkit can't read. */
function withoutOffsets(text: string): string {
    if (!text.includes(".MILLI.")) return text;
    const from = new Map<string, string>();
    for (const [, id, basis, distance] of text.matchAll(
        /#(\d+)=OFFSET_SURFACE\('[^']*',#(\d+),([^,]+),/g
    )) {
        if (Math.abs(Number(distance)) < HAIR) from.set(id, basis);
    }
    if (!from.size) return text;
    return text
        .replace(/#\d+=OFFSET_SURFACE\([^;]*;/g, (entity) =>
            from.has(/\d+/.exec(entity)![0]) ? "" : entity
        )
        .replace(
            /(=ADVANCED_FACE\([^;]*,#)(\d+)(,\.[TF]\.\))/g,
            (_, start: string, surface: string, end: string) =>
                `${start}${from.get(surface) ?? surface}${end}`
        );
}

/**
 * Without tori that cross themselves, which brepkit can't read. One that keeps its outside is drawn as any other. One
 * that keeps its inside, as around a rod end's ball, is the arc of its circle beyond its axis, turned around it.
 */
function withoutDegenerateTori(text: string): string {
    if (!text.includes("=DEGENERATE_TOROIDAL_SURFACE(")) return text;
    let last = 0;
    for (const [, id] of text.matchAll(/#(\d+)=/g)) {
        last = Math.max(last, Number(id));
    }
    const named = (id: string) =>
        new RegExp(`#${id}=\\w+\\(([^;]*)\\);`).exec(text)?.[1] ?? "";
    const vectorOf = (id: string) =>
        /\(([^()]*)\)/.exec(named(id))![1].split(",").map(Number) as Vec3;
    return text.replace(
        /=DEGENERATE_TOROIDAL_SURFACE\((.*?),#(\d+),([^,]+),([^,]+),\.([TF])\.\);/g,
        (_, name: string, at: string, major: string, minor: string, outer) => {
            const torus = `(${name},#${at},${major},${minor})`;
            const [point, axis, out] = [...named(at).matchAll(/#(\d+)/g)];
            if (outer === "T" || !out) return `=TOROIDAL_SURFACE${torus};`;
            const [middle, z, x] = [point, axis, out].map(([, id]) =>
                vectorOf(id)
            );
            const center = add(middle, scale(x, -Number(major)));
            const entity = (content: string) => `#${++last}=${content};`;
            const list = (vector: Vec3) =>
                vector.map((each) => each.toFixed(9)).join(",");
            const made = [
                entity(`CARTESIAN_POINT('',(${list(center)}))`),
                entity(`DIRECTION('',(${list(cross(z, x))}))`),
                entity(
                    `AXIS2_PLACEMENT_3D('',#${last - 1},#${last},#${out[1]})`
                ),
                entity(`CIRCLE('',#${last},${minor})`),
                entity(`AXIS1_PLACEMENT('',#${point[1]},#${axis[1]})`)
            ];
            return `=SURFACE_OF_REVOLUTION('',#${last - 1},#${last});${made.join("")}`;
        }
    );
}

/**
 * The file as brepkit can read it. It takes a `#` in a name for a reference, misses numbers with a space after them, as
 * SolidWorks writes, and takes every angle for radians, where Onshape writes degrees.
 */
export function readable(text: string): string {
    const tidied = withoutDegenerateTori(withoutOffsets(tidy(text)));
    const isDegrees = tidied.includes("CONVERSION_BASED_UNIT('DEGREE'");
    return tidied
        .replace(
            /(=CONICAL_SURFACE\('(?:[^']|'')*',#\d+,[^,]+,)([^)]+)\)/g,
            (whole, start: string, angle: string) =>
                isDegrees
                    ? `${start}${(Number(angle) * Math.PI) / 180})`
                    : whole
        )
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

/** A part's name, from one of its solids', which are numbered. */
const bodyName = (name: string) => name.replace(/_\d{1,2}$/, "");

type Box = [Vec3, Vec3];

function doTouch(a: Box, b: Box): boolean {
    return [0, 1, 2].every(
        (axis) =>
            a[0][axis] < b[1][axis] + TOUCHING &&
            b[0][axis] < a[1][axis] + TOUCHING
    );
}

const around = (a: Box, b: Box): Box => [
    a[0].map((each, axis) => Math.min(each, b[0][axis])) as Vec3,
    a[1].map((each, axis) => Math.max(each, b[1][axis])) as Vec3
];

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
    private readonly boxes = new Map<number, Box>();
    private readonly joined = new Map<string, StepProduct>();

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
        const usedAs = new Map<number, string>();
        for (const id of this.all("NEXT_ASSEMBLY_USAGE_OCCURRENCE")) {
            const [, , , parent, child] = this.argumentsAt(id);
            uses.set(id, [reference(parent), reference(child)]);
            const name = textOf(this.argumentsAt(id)[1]);
            // Onshape numbers each copy of an assembly
            const plain = name.replace(/ <\d+>$/, "");
            if (plain) usedAs.set(reference(child), plain);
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
        const loose = new Map<number, StepProduct[]>();
        const named = new Map<number, string>();
        for (const id of this.all("PRODUCT_DEFINITION")) {
            named.set(id, this.nameOf(id));
            const items = itemsOf(shapes.get(id)).map((each) => ({
                ...each,
                type: this.typeOf(each.item)
            }));
            const made = items.filter(({ type }) => SOLIDS.includes(type));
            const solids = made.map(({ item }) => item);
            const others = items.filter(({ type }) =>
                NOT_SOLIDS.includes(type)
            );
            loose.set(id, [
                ...made.map(({ item, context }) => ({
                    id: item,
                    name: this.itemName(item),
                    solids: [item],
                    surfaces: [],
                    context,
                    color: colors.get(item),
                    children: [],
                    hasOther: false
                })),
                ...this.surfacesOf(others),
                ...others
                    .filter(({ type }) => type !== SURFACES)
                    .map(({ item }) => ({
                        id: item,
                        name: this.itemName(item),
                        solids: [],
                        surfaces: [],
                        children: [],
                        hasOther: true
                    }))
            ]);
            const surfaces = solids.length
                ? []
                : others.filter(({ type }) => type === SURFACES);
            products.set(id, {
                id,
                name: named.get(id) || (usedAs.get(id) ?? ""),
                solids,
                surfaces: surfaces.map(({ item }) => item),
                context: [...made, ...surfaces].at(0)?.context,
                color: solids
                    .map((solid) => colors.get(solid))
                    .find((color) => color !== undefined),
                children: [],
                hasOther: others.length > 0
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
        for (const product of products.values()) {
            const { id, solids, children } = product;
            const isAssembly = children.length > 0 || !named.get(id);
            if (!isAssembly || (!children.length && solids.length < 2)) {
                continue;
            }
            // Onshape puts a part used once straight in the assembly it's in
            const own = loose.get(id)!;
            children.unshift(
                ...own.map((each) => ({ product: each, at: WORLD }))
            );
            Object.assign(product, {
                solids: [],
                surfaces: [],
                hasOther: false
            });
        }
        for (const { children } of products.values()) {
            this.joinBodies(children);
        }
        return [...products.values()].filter(
            ({ id, solids, children, hasOther }) =>
                !inside.has(id) &&
                (solids.length > 0 || children.length > 0 || hasOther)
        );
    }

    /** Surfaces of one name are one part, which has thousands of them. */
    private surfacesOf(
        items: readonly { item: number; context: number; type: string }[]
    ): StepProduct[] {
        const parts = new Map<string, StepProduct>();
        for (const { item, context, type } of items) {
            if (type !== SURFACES) continue;
            const name = this.itemName(item);
            const part = parts.get(name);
            if (part) {
                part.surfaces.push(item);
                continue;
            }
            parts.set(name, {
                id: item,
                name,
                solids: [],
                surfaces: [item],
                context,
                children: [],
                hasOther: true
            });
        }
        return [...parts.values()];
    }

    /** Surfaces in groups that are apart from each other, such as a robot's four modules drawn as one part. */
    apart(surfaces: readonly number[], scale: number): number[][] {
        let groups: { items: number[]; box: Box }[] = [];
        for (const item of surfaces) {
            let own = { items: [item], box: this.boxAround([item], scale) };
            // Joining one makes it larger, so that it can reach another
            for (let isLarger = true; isLarger; ) {
                const touching = groups.filter(({ box }) =>
                    doTouch(box, own.box)
                );
                isLarger = touching.length > 0;
                groups = groups.filter((each) => !touching.includes(each));
                own = [own, ...touching].reduce((a, b) => ({
                    items: a.items.concat(b.items),
                    box: around(a.box, b.box)
                }));
            }
            groups.push(own);
        }
        return groups.map(({ items }) => items);
    }

    /** Every face of some surfaces. */
    facesOf(surfaces: readonly number[]): number[] {
        const listIn = (id: number) =>
            referencesIn(this.argumentsAt(id)[1] ?? "");
        return surfaces.flatMap(listIn).flatMap(listIn);
    }

    /** Makes one part of the solids that were one, which Onshape writes as parts of the same name in the same place. */
    private joinBodies(children: StepPlacement[]): void {
        const groups = new Map<string, StepPlacement[]>();
        for (const child of children) {
            const { product, at } = child;
            if (!product.solids.length || !product.name) continue;
            const place = [at.origin, at.x, at.z]
                .flat()
                .map((each) => each.toFixed(4));
            const key = [bodyName(product.name), ...place].join();
            groups.set(key, [...(groups.get(key) ?? []), child]);
        }
        for (const group of groups.values()) {
            const loose = group.map((child) => ({
                child,
                box: this.boxOf(child.product)
            }));
            for (let next = loose.pop(); next; next = loose.pop()) {
                const bodies = [next];
                for (const body of bodies) {
                    for (let i = loose.length - 1; i >= 0; i--) {
                        if (doTouch(loose[i].box, body.box)) {
                            bodies.push(...loose.splice(i, 1));
                        }
                    }
                }
                if (bodies.length < 2) continue;
                const [first, ...others] = children.filter((child) =>
                    bodies.some((body) => body.child === child)
                );
                const parts = [first, ...others].map(({ product }) => product);
                const key = parts
                    .map(({ id }) => id)
                    .sort((a, b) => a - b)
                    .join();
                let whole = this.joined.get(key);
                if (!whole) {
                    whole = {
                        ...first.product,
                        name: bodyName(first.product.name),
                        solids: parts.flatMap(({ solids }) => solids)
                    };
                    this.joined.set(key, whole);
                }
                first.product = whole;
                for (const other of others) {
                    children.splice(children.indexOf(other), 1);
                }
            }
        }
    }

    private boxOf({ id, solids, context }: StepProduct): Box {
        const known = this.boxes.get(id);
        if (known) return known;
        const box = this.boxAround(solids, this.millimeters(context!));
        this.boxes.set(id, box);
        return box;
    }

    private itemName(item: number): string {
        return textOf(this.argumentsAt(item)[0] ?? "");
    }

    private nameOf(definition: number): string {
        const [, , formation] = this.argumentsAt(definition);
        const [, , product] = this.argumentsAt(reference(formation));
        const [id, name] = this.argumentsAt(reference(product)).map(textOf);
        // Onshape calls every one "0", and names them where they're used
        return [name, id].find((each) => each && each !== "0") ?? "";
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
        const isTurned = second === own && first !== own;
        const [child, parent] = isTurned ? [second, first] : [first, second];
        const [, , a, b] = this.argumentsAt(reference(operator)).map((each) =>
            each.startsWith("#") ? reference(each) : 0
        );
        // They should be in the representations' order, but Onshape gives the parent's first
        const isIn = (item: number, representation: number) =>
            referencesIn(this.argumentsAt(representation)[1] ?? "").includes(
                item
            );
        const isSwapped = isIn(a, parent) && isIn(b, child);
        const isPlain = isIn(a, child) && isIn(b, parent);
        const [from, to] = (isPlain === isSwapped ? isTurned : isSwapped)
            ? [b, a]
            : [a, b];
        return within(
            this.axes(to, this.millimetersIn(parent)),
            inverse(this.axes(from, this.millimetersIn(child)))
        );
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
        const reach = (point: Vec3) => {
            for (const axis of [0, 1, 2]) {
                const at = point[axis] * scale;
                low[axis] = Math.min(low[axis], at);
                high[axis] = Math.max(high[axis], at);
            }
        };
        // SolidWorks sometimes gives an edge something else for a vertex
        const pointAt = (vertex: string) =>
            this.typeOf(reference(vertex)) === "VERTEX_POINT"
                ? this.numbers(
                      reference(this.argumentsAt(reference(vertex))[1])
                  )
                : undefined;
        for (const id of this.closure(solids)) {
            const entity = this.entity(id);
            if (!entity.startsWith("EDGE_CURVE(")) continue;
            const [, from, to, curve, isForward] = argumentsOf(entity);
            const [start, end] = [pointAt(from), pointAt(to)];
            if (start) reach(start);
            if (end) reach(end);
            if (!start || !end) continue;
            const line = this.entity(reference(curve));
            if (!line.startsWith("CIRCLE(")) continue;
            const [, at, radius] = argumentsOf(line);
            const { origin, x, y } = this.axes(reference(at), 1);
            const angleOf = (point: Vec3) => {
                const out = sub(point, origin);
                return Math.atan2(dot(out, y), dot(out, x));
            };
            const first = angleOf(start);
            const way = isForward === ".F." ? -1 : 1;
            const turn = (angleOf(end) - first) * way;
            const whole = from === to ? 2 * Math.PI : turn;
            const swept = whole > 0 ? whole : whole + 2 * Math.PI;
            for (let i = 1; i < ARC_POINTS; i++) {
                const angle = first + (way * swept * i) / ARC_POINTS;
                const [across, up] = [Math.cos(angle), Math.sin(angle)];
                reach(
                    origin.map(
                        (each, axis) =>
                            each +
                            Number(radius) * (across * x[axis] + up * y[axis])
                    ) as Vec3
                );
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
