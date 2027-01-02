import { CHAIN_STOCK } from "./energy-chain-stock.ts";
import type { CablePart } from "./cables.ts";
import type { EnergyChain } from "./file.ts";
import { dot } from "./frames.ts";
import type { Assembly, Entry, Model, Part } from "./load.ts";
import {
    type ChainPath,
    framesOf,
    type Held,
    lanesOf,
    lanesOver,
    straightOf
} from "./motion.ts";
import { eachFile } from "./names.ts";
import { PartsError } from "../library.ts";
import { type Finding, labelOf } from "./report.ts";
import type { RunPart } from "./runs.ts";
import { piecesOf } from "./rope-path.ts";
import { type LinkSize, MM_IN } from "./shapes.ts";
import { length, PARALLEL } from "./world.ts";

const LB = 453.59237;
/** A link's walls, beside its height, where a file doesn't name one that's sold. */
const WALL = 0.13;
/** How far its ends can be from where its bend puts them, in millimeters: 1/16 in. */
const OFF_BEND = 1.6;

/** One link of an energy chain. They're parts apart, since each moves its own way. */
export interface LinkPart extends Part {
    /** What they share. */
    chain: EnergyChainPlace;
    index: number;
}

export interface EnergyChainPlace {
    id: string;
    /** With any rounds it goes back over last. */
    ends: readonly Held[];
    /** The connectors they're on. */
    from: string;
    to: string;
    path: ChainPath;
    /** How wide and high it is inside its links, in millimeters. */
    inside: [number, number];
    /** All its links'. */
    massGrams?: number;
}

export function isLink(part: Part): part is LinkPart {
    return "chain" in part;
}

/** Whether it's one of many that move apart but are one part, as an energy chain's links and a rope's pieces are. */
export function isPiece(part: Part): part is Part & { index: number } {
    return "index" in part;
}

/** Whether it's a piece past the first, or a later stretch of a wire, where the first stands for all of them. */
export function isLaterPiece(part: Part): boolean {
    if ("stretch" in part) return (part as CablePart).stretch > 0;
    return isPiece(part) && (part.index > 0 || "loop" in part);
}

/** A part's mass in grams, with every piece of it. */
export function wholeMassOf(part: Part): number | undefined {
    if (isLink(part)) return part.chain.massGrams;
    const { massGrams } = part.model;
    return isPiece(part)
        ? massGrams &&
              massGrams * piecesOf((part as Part as RunPart).rope!.path)
        : massGrams;
}

/** The chain a file names, or describes, in millimeters. */
function chainOf(
    id: string,
    { partNumber, pitch, bend, size, massKg, massLb, links, buy }: EnergyChain,
    mm: number
) {
    const massGrams =
        massKg !== undefined ? massKg * 1000 : massLb && massLb * LB;
    if (!partNumber) {
        const [across, height] = size!.map((side) => side * mm);
        const wall = height * WALL;
        return {
            pitch: pitch! * mm,
            bend: bend! * mm,
            size: [across, height] as [number, number],
            inside: [across - 2 * wall, height - 2 * wall] as [number, number],
            massGrams,
            buy: { name: "Energy chain", ...buy }
        };
    }
    const sold = CHAIN_STOCK.find(
        (each) => each.partNumber.toLowerCase() === partNumber.toLowerCase()
    );
    if (!sold) {
        throw new PartsError(
            `${id}: no energy chain ${partNumber}. \`stock energy chain\` lists them. For another, leave partNumber out and give its pitch, bend and size`
        );
    }
    const { name, vendor, url, gramsPerLink } = sold;
    return {
        ...sold,
        massGrams: massGrams ?? (gramsPerLink && gramsPerLink * links),
        buy: { name, vendor, partNumber: sold.partNumber, url }
    };
}

/** Every energy chain's links. `linkOf` makes one, along X from 0. */
export function energyChainParts(
    assembly: Pick<Assembly, "file" | "assemblies">,
    heldAt: (from: string, folder: string, reference: string) => Held[],
    linkOf: (id: string, size: LinkSize) => Model
): LinkPart[] {
    return eachFile(assembly).flatMap(({ file, folder }) =>
        Object.entries(file.energyChains ?? {}).flatMap(([name, chain]) => {
            const { units } = file;
            const id = folder + name;
            const mm = MM_IN[units];
            const { links } = chain;
            const { pitch, bend, size, inside, massGrams, buy } = chainOf(
                id,
                chain,
                mm
            );
            const { from, to, over } = chain;
            const ends = [from, to, ...[over ?? []].flat()].map((reference) => {
                const held = heldAt(id, folder, reference);
                if (held.length === 1) return held[0];
                throw new PartsError(
                    `${id} is on ${reference}, which is ${held.length} places. Name one, like ${reference}#1`
                );
            });
            const way = over ? -1 : 1;
            if (way * dot(ends[0].at.z, ends[1].at.z) < PARALLEL) {
                throw new PartsError(
                    `${id} has to leave ${chain.from} and ${chain.to} ${over ? "opposite ways" : "the same way"}: turn one of those connectors, so their Z axes ${over ? "are opposite" : "match"}`
                );
            }
            const link: Model = {
                ...linkOf(id, { pitch, size, inside }),
                name: chain.buy?.name ?? `${buy.name}, ${links} links`,
                vendor: buy.vendor,
                partNumber: buy.partNumber,
                url: buy.url,
                isStandIn: false,
                material: undefined,
                wallMm: undefined,
                connectors: new Map(),
                massGrams: massGrams && massGrams / links
            };
            const entry: Entry = {
                id,
                folder,
                entry: chain,
                units,
                model: link,
                connectors: link.connectors
            };
            const place: EnergyChainPlace = {
                id,
                ends,
                from: folder + chain.from.replace(/[.#].*$/, ""),
                to: folder + chain.to.replace(/[.#].*$/, ""),
                path: {
                    links,
                    pitch,
                    bend,
                    // Its ends are round, about the pins
                    link: pitch + size[1]
                },
                inside,
                massGrams
            };
            return Array.from(
                { length: links },
                (_, index): LinkPart => ({
                    id: `${id}#${index + 1}`,
                    entry,
                    model: link,
                    chain: place,
                    index
                })
            );
        })
    );
}

/** Energy chains whose ends aren't as far apart as they bend, or that don't reach somewhere they have to. */
export function checkEnergyChains(
    { parts, file, poses, positionIn }: Assembly,
    findings: Finding[]
): void {
    const say = (value: number) => length(value, file.units);
    for (const { chain } of parts.filter(isLink).filter((p) => !p.index)) {
        const { id, ends, path, from, to } = chain;
        const own = labelOf(id);
        const lanesIn = poses.map((pose) => {
            const position = positionIn(pose);
            const [a, b, over, last] = ends.map(
                (end) => framesOf(end, position)[0]
            );
            if (!over) {
                const { ahead, apart } = lanesOf(a, b);
                const needs = Math.abs(ahead);
                return { pose, turned: dot(a.z, b.z), apart, needs };
            }
            const { apart, round, beyond } = lanesOver(a, b, over, last);
            const needs = beyond - round + 2 * Math.max(round, 0);
            return { pose, turned: -dot(a.z, b.z), apart, needs };
        });
        const where = (pose: string) => (pose === "start" ? "" : ` in ${pose}`);
        const inPose = (pose: string) => (pose === "start" ? {} : { pose });
        const bent = lanesIn.find(
            ({ apart, turned }) =>
                turned < PARALLEL || Math.abs(apart - 2 * path.bend) > OFF_BEND
        );
        if (bent) {
            const { pose, apart, turned } = bent;
            findings.push({
                check: "energy-chain",
                severity: "error",
                parts: [id, from, to],
                message:
                    turned < PARALLEL
                        ? `${own}'s ends don't stay in line${where(pose)}.`
                        : `${own}'s ends are too ${apart > 2 * path.bend ? "far apart" : "close together"} for how it bends${where(pose)}.`,
                fix:
                    turned < PARALLEL
                        ? "It only works between parts that slide past each other."
                        : `Put them ${say(2 * path.bend)} apart, across it. They're ${say(apart)} apart.`,
                ...inPose(pose)
            });
            continue;
        }
        const straight = straightOf(path);
        const furthest = lanesIn.reduce((a, b) => (b.needs > a.needs ? b : a));
        const short = furthest.needs - straight;
        if (short <= 0) continue;
        const more = Math.ceil(short / path.pitch);
        findings.push({
            check: "energy-chain",
            severity: "error",
            parts: [id, from, to],
            message: `${own} is too short${where(furthest.pose)}.`,
            fix: `Add ${more} link${more === 1 ? "" : "s"}, or start it nearer the middle of the travel.`,
            ...inPose(furthest.pose)
        });
    }
}
