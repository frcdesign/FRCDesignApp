/** Makes the BOM the app shows from Onshape's: what's bought, what's made, and what a cut list measures. Pure. */
import type { OnshapeBom } from "../../lib/onshape/types";
import { INSTANCE_TYPES, type InstanceType } from "../../lib/onshape/path";
import { clean } from "../../lib/text";
import {
    getVendorPartUrl,
    parseVendor,
    parseVendorFromPartNumber,
    Vendor
} from "../library/vendors";
import {
    BomColumn,
    type BomRowNode,
    parseOccurrences,
    parseText,
    partKeyOf,
    toBomTree
} from "./bom-tree";
import {
    type BomItem,
    type BomNode,
    BomNodeKind,
    type BomReportOut,
    type BomStudio,
    type CutSource
} from "./contract";

/** What a library says of the parts in one of its tabs. */
export interface LibraryTab {
    /** Its only vendor. */
    vendor?: Vendor;
    /** Its parts come in any length, as shaft and tube do. */
    isCutToLength: boolean;
}

export interface LibraryParts {
    documentIds: ReadonlySet<string>;
    /** By element id, for the tabs its libraries have loaded. */
    tabs: ReadonlyMap<string, LibraryTab>;
}

function isWebUrl(text: string | undefined): text is string {
    return text !== undefined && /^https?:\/\/\S+$/.test(text);
}

function toStudio(source: BomRowNode["source"]): BomStudio | undefined {
    const instanceType = INSTANCE_TYPES.find((type) => type === source.wvmType);
    if (!instanceType || !source.wvmId) {
        return undefined;
    }
    const microversion = source.sourceElementMicroversionId;
    return {
        documentId: source.documentId,
        instanceType: instanceType satisfies InstanceType,
        instanceId: source.wvmId,
        elementId: source.elementId,
        ...(instanceType === "w" && microversion
            ? { elementMicroversionId: microversion }
            : {}),
        ...(source.configuration ? { configuration: source.configuration } : {})
    };
}

export function toBomReport(
    bom: OnshapeBom,
    library: LibraryParts
): BomReportOut {
    const studios: Record<string, BomStudio> = {};

    const toCut = (node: BomRowNode): CutSource | undefined => {
        const { source } = node;
        const isCuttable = library.documentIds.has(source.documentId)
            ? library.tabs.get(source.elementId)?.isCutToLength
            : !source.isStandardContent;
        const studio = toStudio(source);
        if (node.children || !source.partId || !isCuttable || !studio) {
            return undefined;
        }
        const studioKey = [
            source.documentId,
            studio.instanceId,
            source.elementId,
            source.configuration ?? ""
        ].join("|");
        studios[studioKey] = studio;
        return {
            studioKey,
            partId: source.partId,
            isMixed: (source.distinctConfigurations?.length ?? 0) > 1
        };
    };

    const toItem = (node: BomRowNode): BomItem => {
        const { source } = node;
        const isLibrary = library.documentIds.has(source.documentId);
        const partNumber = clean(parseText(node.cell(BomColumn.PART_NUMBER)));
        const vendorText = clean(parseText(node.cell(BomColumn.VENDOR)));
        const vendor =
            parseVendor(vendorText) ??
            vendorText ??
            parseVendorFromPartNumber(partNumber) ??
            library.tabs.get(source.elementId)?.vendor;
        const isMade =
            vendor === undefined
                ? !isLibrary && !source.isStandardContent
                : vendor === Vendor.CUSTOM;
        const material = clean(parseText(node.cell(BomColumn.MATERIAL)));
        // Some of FRCDesign's features write their part's store page here
        const description = clean(parseText(node.cell(BomColumn.DESCRIPTION)));
        const url = isWebUrl(description)
            ? description
            : getVendorPartUrl(parseVendor(vendor), partNumber);
        const cut = toCut(node);
        return {
            kind: BomNodeKind.ITEM,
            id: String(node.index),
            name: node.name,
            quantity: node.quantity,
            // One stock number comes in many lengths, which its name tells apart
            itemKey:
                !isMade && partNumber
                    ? [vendor ?? "", partNumber, node.name].join("|")
                    : partKeyOf(source),
            isMade,
            ...(partNumber ? { partNumber } : {}),
            ...(vendor ? { vendor } : {}),
            ...(material ? { material } : {}),
            ...(url ? { url } : {}),
            occurrences: parseOccurrences(node.row.relatedOccurrences),
            ...(cut ? { cut } : {})
        };
    };

    const toNode = (node: BomRowNode): BomNode => {
        // An assembly is one item when it's bought whole, or the BOM lists only it
        const isWhole =
            !node.children?.length ||
            library.documentIds.has(node.source.documentId) ||
            !isMadeByTeam(node);
        if (isWhole) {
            return toItem(node);
        }
        return {
            kind: BomNodeKind.ASSEMBLY,
            id: String(node.index),
            name: node.name,
            quantity: node.quantity,
            children: node.children!.map(toNode)
        };
    };

    return { children: toBomTree(bom).map(toNode), studios };
}

/** A subassembly with a vendor is bought, unless that's "Custom". */
function isMadeByTeam(node: BomRowNode): boolean {
    const vendor = clean(parseText(node.cell(BomColumn.VENDOR)));
    return vendor === undefined || parseVendor(vendor) === Vendor.CUSTOM;
}
