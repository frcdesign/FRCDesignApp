import { readFileSync, writeFileSync } from "node:fs";
import { PartsError } from "../library.ts";
import { changeTo } from "./changes.ts";
import { changed } from "./fix.ts";
import { dot } from "./frames.ts";
import { type Loader, withoutPieces } from "./load.ts";
import type { Change } from "./report.ts";
import {
    axleNamed,
    type Row,
    rowOn,
    shaftLayouts,
    tidy
} from "./shaft-layout.ts";
import { MM_IN } from "./shapes.ts";
import { isBearing, length, PARALLEL, worldOf } from "./world.ts";

/** Parts can be this much too long for their room and still count as fitting, in millimeters. */
const TOO_LONG = 0.02;

/**
 * Puts parts on a shaft in the order they're named, each touching the one before, in the file. A bearing, and what's mounted on
 * something else, stays where it is, and the parts go from there. Changes nothing where they're too long for the room.
 */
export function stackShaft(
    loader: Loader,
    path: string,
    only: string | undefined,
    names: readonly string[]
) {
    if (only === undefined || names.length < 2) {
        throw new PartsError(
            'Name the shaft, and what goes on it from its start: --stack "Bearing,Spacer,Gear"'
        );
    }
    const original = readFileSync(path, "utf8");
    const look = () => {
        const whole = loader.load(path);
        const assembly = withoutPieces(whole);
        const at = assembly.placed("start");
        const worlds = assembly.parts.map((part, i) => worldOf(part, at[i]));
        return { whole, worlds, axle: axleNamed(worlds, only) };
    };
    const { worlds, axle, whole } = look();
    const { units } = whole.file;
    const inMm = MM_IN[units];
    const named = names.map((name) => {
        const copies = worlds.filter(({ part }) => part.entry.id === name);
        const world = copies.find(({ part }) => part.id === name) ?? copies[0];
        if (!world) throw new PartsError(`There's no part named ${name}`);
        if (
            world === axle.world ||
            names.indexOf(name) !== names.lastIndexOf(name)
        ) {
            throw new PartsError(`${name} can only be on the shaft once`);
        }
        const { folder, entry } = world.part.entry;
        const isOnShaft =
            entry.on === undefined ||
            entry.on === only ||
            (typeof entry.on === "string" && entry.on.startsWith(`${only}.`));
        const stays =
            isBearing(world.part) ||
            folder !== "" ||
            copies.length > 1 ||
            !isOnShaft;
        return { name, world, stays, way: dot(world.at.z, axle.z) };
    });
    const loose = named.filter(({ stays }) => !stays);
    if (axle.world.part.entry.folder !== "") {
        throw new PartsError(
            `${only} is in an assembly of its own. Use that one's file`
        );
    }

    const write = (changes: readonly Change[]) =>
        writeFileSync(path, changed(readFileSync(path, "utf8"), changes));
    const rows = () => {
        const { worlds: now, axle: along } = look();
        return named.map(({ name, world }): Row => {
            const same = now.find(({ part }) => part.id === world.part.id)!;
            const row = rowOn(along, same);
            if (!row) throw new PartsError(`${name} doesn't go around ${only}`);
            return row;
        });
    };
    try {
        const first = named[0].stays ? undefined : rowOn(axle, named[0].world);
        // At its start, each says how far it reaches either way
        write(
            loose.flatMap(({ world: { part } }) => [
                changeTo(part, ["on"], only),
                changeTo(part, ["at"], [0, 0, 0]),
                ...["zAxis", "xAxis", "turn"].map((field) =>
                    changeTo(part, [field], undefined)
                )
            ])
        );
        const facing = look().worlds;
        write(
            loose.flatMap(({ world: { part }, way }) => {
                const now = facing.find((each) => each.part.id === part.id)!;
                const isTurned =
                    Math.abs(way) > PARALLEL && way * dot(now.at.z, axle.z) < 0;
                const { flip } = part.entry.entry;
                return isTurned ? [changeTo(part, ["flip"], !flip)] : [];
            })
        );
        const reach = rows();
        const start = named.findIndex(({ stays }) => stays);
        const placed = new Map<string, { from: number; shift: number }>();
        const place = (i: number, from: number) =>
            placed.set(named[i].name, { from, shift: from - reach[i].from });
        const long = (i: number) => reach[i].to - reach[i].from;
        let end = first?.from ?? 0;
        if (start > 0) {
            let next = reach[start].from;
            for (let i = start - 1; i >= 0; i--) place(i, (next -= long(i)));
        }
        for (let i = Math.max(start, 0); i < named.length; i++) {
            if (!named[i].stays) {
                place(i, end);
                end += long(i);
                continue;
            }
            const over = end - reach[i].from;
            if (i > start && over > TOO_LONG) {
                writeFileSync(path, original);
                return {
                    saved: false,
                    tooLong: { before: named[i].name, by: length(over, units) },
                    ...shaftLayouts(whole, only)
                };
            }
            end = reach[i].to;
        }
        write(
            loose.map(({ name, world: { part } }) =>
                changeTo(
                    part,
                    ["at"],
                    [0, 0, tidy(placed.get(name)!.shift / inMm, units)]
                )
            )
        );
        return {
            saved: true,
            stayed: named.flatMap(({ name, stays }) => (stays ? [name] : [])),
            ...shaftLayouts(look().whole, only)
        };
    } catch (error) {
        writeFileSync(path, original);
        throw error;
    }
}
