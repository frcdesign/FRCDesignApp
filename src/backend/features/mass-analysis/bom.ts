import type { OnshapeBom } from "../../lib/onshape/types";
import {
    BomColumn,
    type BomRowNode,
    parseOccurrences,
    partKeyOf,
    toBomTree
} from "../bom/bom-tree";
import { QuantityType, Unit } from "../configurations/enums";
import { evaluateBaseValue } from "../configurations/input-parser";
import { type MassNode, MassNodeKind, type MassReportOut } from "./contract";

/** The cell shapes are undocumented, so each takes a number, a string with units, or an object holding either. */
export function parseMass(value: unknown): number | undefined {
    if (typeof value === "number") {
        return value > 0 ? value : undefined;
    }
    if (typeof value === "string") {
        const mass = evaluateBaseValue(value, QuantityType.MASS, Unit.KILOGRAM);
        return mass && mass.value > 0 ? mass.value : undefined;
    }
    if (typeof value === "object" && value !== null) {
        const object = value as Record<string, unknown>;
        const unit = object.unit ?? object.units;
        if (typeof object.value === "number" && typeof unit === "string") {
            return parseMass(`${object.value} ${unit}`);
        }
        return parseMass(object.value);
    }
    return undefined;
}

/**
 * The BOM with each part's mass. A subassembly is a library's when it, or one
 * it's in, is from one of `libraryDocumentIds`.
 */
export function toMassReport(
    bom: OnshapeBom,
    libraryDocumentIds: ReadonlySet<string>
): MassReportOut {
    const toNode = (node: BomRowNode, inLibrary: boolean): MassNode => {
        const { row, name, quantity, source } = node;
        const id = row.rowId ?? row.id ?? String(node.index);
        if (node.children) {
            const isLibrary =
                inLibrary || libraryDocumentIds.has(source.documentId);
            return {
                kind: MassNodeKind.ASSEMBLY,
                id,
                name,
                quantity,
                isLibrary,
                children: node.children.map((child) => toNode(child, isLibrary))
            };
        }
        return {
            kind: MassNodeKind.PART,
            id,
            name,
            quantity,
            mass: parseMass(node.cell(BomColumn.MASS)),
            partKey: partKeyOf(source),
            occurrences: parseOccurrences(row.relatedOccurrences)
        };
    };
    return { children: toBomTree(bom).map((node) => toNode(node, false)) };
}
