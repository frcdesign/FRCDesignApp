/**
 * A built part as a STEP file: its parts (solids), each named as its `NAME` property and colored as its appearance (a
 * face with its own, like a nylock's insert, keeps it), in millimeters. Mate connectors and cosmetic threads aren't STEP
 * geometry, so they're left out (the metadata `fs render` writes beside it lists them).
 *
 * brepkit writes each solid's geometry, unnamed and uncolored; this names it, adds its colors, and declares the file
 * AP214, whose colors it uses.
 */

import { toPlain, type Body, type GeometryModel } from "../eval/geometry.ts";
import { colorOf, type Color } from "./part-mesh.ts";

const FILE_SCHEMA = "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));";
const PROTOCOL = "'international standard','automotive_design',2000,";

/** Text as a STEP string: quotes and backslashes doubled, anything past ASCII as UTF-16 in hex. */
export function stepString(text: string): string {
    const escaped = text
        .replace(/['\\]/g, "$&$&")
        .replace(/[^ -~]+/g, (run) => `\\X2\\${Array.from({ length: run.length }, (_, i) => run.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0")).join("")}\\X0\\`);
    return `'${escaped}'`;
}

/** The STEP file's bytes. */
export function stepFile(model: GeometryModel): Uint8Array {
    const parts = model.parts();
    if (!parts.length) throw new Error("It made no parts");
    let header = "";
    const data: string[] = [];
    for (const body of parts) {
        const [before, entities] = split(model.solids.step(body.shape!.solid!));
        header ||= before.replace(/FILE_SCHEMA\([^;]*;/, FILE_SCHEMA);
        // Every part is a file's worth of entities, numbered on from the last's
        const styled = [...entities, ...styles(model, body, entities)].map((entity) => named(entity, body));
        const base = data.length;
        // One at a time, as a detailed part has more than one call can take
        for (const entity of styled) {
            data.push(base ? entity.replace(/'(?:[^']|'')*'|#(\d+)/g, (match, id?: string) => (id === undefined ? match : `#${Number(id) + base}`)) : entity);
        }
    }
    return new TextEncoder().encode(`${header}DATA;\n${data.join("\n")}\nENDSEC;\nEND-ISO-10303-21;\n`);
}

/** A STEP file's text before its data, and its entities, which brepkit writes a line each, numbered from 1. */
function split(text: string): [string, string[]] {
    const [before, after] = text.split("DATA;\n") as [string, string];
    return [before, after.slice(0, after.indexOf("ENDSEC;")).trimEnd().split("\n")];
}

function named(entity: string, body: Body): string {
    if (entity.includes("= APPLICATION_PROTOCOL_DEFINITION(")) return entity.replace(/'international standard', '[^']*', \d+, /, PROTOCOL);
    if (!entity.includes("= PRODUCT(")) return entity;
    const name = stepString(String(toPlain(body.properties.get("NAME")) ?? "Part"));
    return entity.replace(/PRODUCT\('[^']*', '[^']*'/, () => `PRODUCT(${name}, ${name}`);
}

/** The entities coloring a part's solid, and its faces which have a color of their own. */
function styles(model: GeometryModel, body: Body, entities: readonly string[]): string[] {
    const idsOf = (type: string) => entities.flatMap((entity, i) => (entity.includes(`= ${type}(`) ? [i + 1] : []));
    const added: string[] = [];
    const push = (entity: string): number => {
        added.push(`#${entities.length + added.length + 1} = ${entity};`);
        return entities.length + added.length;
    };
    const style = ([red, green, blue]: Color): number => {
        const color = push(`COLOUR_RGB('', ${[red, green, blue].map((c) => c.toFixed(12)).join(", ")})`);
        const fill = push(`FILL_AREA_STYLE('', (#${push(`FILL_AREA_STYLE_COLOUR('', #${color})`)}))`);
        const side = push(`SURFACE_SIDE_STYLE('', (#${push(`SURFACE_STYLE_FILL_AREA(#${fill})`)}))`);
        return push(`PRESENTATION_STYLE_ASSIGNMENT((#${push(`SURFACE_STYLE_USAGE(.BOTH., #${side})`)}))`);
    };
    const solid = idsOf("MANIFOLD_SOLID_BREP")[0] ?? idsOf("BREP_WITH_VOIDS")[0];
    if (solid === undefined) throw new Error("brepkit wrote no solid to its STEP file");
    const color = colorOf(body.properties.get("APPEARANCE"));
    const items: number[] = [];
    if (color !== undefined) items.push(push(`STYLED_ITEM('color', (#${style(color)}), #${solid})`));
    // Written in the solid's order
    const faces = idsOf("ADVANCED_FACE");
    body.faces.forEach((tid, i) => {
        const faceColor = colorOf(model.faceProperties.get(tid)?.get("APPEARANCE"));
        if (faceColor === undefined || faceColor.join() === color?.join()) return;
        const [kind, over] = items.length ? ["OVER_RIDING_STYLED_ITEM", `, #${items[0]}`] : ["STYLED_ITEM", ""];
        items.push(push(`${kind}('color', (#${style(faceColor)}), #${faces[i]}${over})`));
    });
    if (items.length) {
        const context = entities.findIndex((entity) => entity.includes("GEOMETRIC_REPRESENTATION_CONTEXT(3)")) + 1;
        push(`MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('', (${items.map((id) => `#${id}`).join(", ")}), #${context})`);
    }
    return added;
}
