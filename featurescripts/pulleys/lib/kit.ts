/**
 * AndyMark's 39T plastic pulley kit, built by `buildTurnedPulley` (turnedPulley.fs): two molded halves for two 15 mm
 * belts, its teeth end to end, a hub shorter than them with a round bore countersunk each end, and beyond the teeth an
 * annular flange each side, chamfered toward them and rounded on its face. Its windows, screw holes and pins are
 * measured as turned pulleys' are.
 */

import { mm, string } from "../../../fs/src/cli/tables.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";
import type { PulleyKind, PulleyModel } from "./kind.ts";
import { coreRadius, holeRings, list, pocketSets, pocketsField, ringsField, sectionOf } from "./turned.ts";

const round = (value: number): number => pyRound(value, 3);

/** A side's flange, from the layers beyond the teeth's end `edge` (heights made positive, from the center). */
function flangeOf(layers: { bottom: number; top: number; inner: number; outer: number }[], edge: number) {
    const rim = Math.max(...layers.map((layer) => layer.outer));
    const face = Math.max(...layers.map((layer) => layer.top));
    const middle = (layer: (typeof layers)[number]) => (layer.bottom + layer.top) / 2;
    const first = layers.reduce((a, b) => (a.bottom < b.bottom ? a : b));
    const last = layers.reduce((a, b) => (a.top > b.top ? a : b));
    // A 45° chamfer through its first layer's middle, and a round through its last's
    const chamfer = rim - first.outer + (middle(first) - edge);
    const from = face - middle(last);
    const short = (r: number) => rim - r + Math.sqrt(Math.max(0, r * r - (r - from) ** 2)) - last.outer;
    let [lo, hi] = [from, face - edge];
    for (let i = 0; i < 60; i++) {
        const r = (lo + hi) / 2;
        if (short(r) > 0) lo = r;
        else hi = r;
    }
    return {
        diameter: round(2 * rim),
        thickness: round(face - edge),
        innerDiameter: round(2 * Math.min(...layers.map((layer) => layer.inner))),
        chamfer: round(chamfer),
        round: round((lo + hi) / 2)
    };
}

function kitFields(model: PulleyModel): Record<string, string> {
    const core = coreRadius(model);
    const layers = model.layers.map((layer) => {
        const [inner, outer] = [sectionOf(layer.faces).intervals[0]![0], sectionOf(layer.faces).intervals.at(-1)![1]];
        return { bottom: layer.bottom, top: layer.top, inner, outer };
    });
    const hub = layers.filter((layer) => layer.inner < core - 1);
    const flanges = layers.filter((layer) => layer.inner >= core - 1);
    const bore = Math.min(...hub.map((layer) => layer.inner));
    const [coreBottom, coreTop] = [Math.min(...hub.map((layer) => layer.bottom)), Math.max(...hub.map((layer) => layer.top))];
    const sides = [-1, 1].map((sign) => {
        const edge = sign * model.teethSpan[sign < 0 ? 0 : 1];
        const positive = (layer: (typeof layers)[number]) => ({ ...layer, bottom: sign < 0 ? -layer.top : layer.bottom, top: sign < 0 ? -layer.bottom : layer.top });
        const flange = flangeOf(flanges.filter((layer) => sign * layer.bottom > 0).map(positive), edge);
        const end = sign < 0 ? -coreBottom : coreTop;
        const opening = hub.find((layer) => (sign < 0 ? layer.bottom === coreBottom : layer.top === coreTop))!.inner;
        return fsFields({
            flange: fsFields(Object.fromEntries(Object.entries(flange).map(([name, value]) => [name, mm(value)]))),
            rings: "[]",
            countersink: fsFields({ diameter: mm(round(2 * opening)), depth: mm(round(opening - bore)), end: mm(round(end)) })
        });
    });
    const posts = holeRings(model.layers, "posts");
    return {
        teethBottom: mm(model.teethSpan[0]),
        teethTop: mm(model.teethSpan[1]),
        coreRadius: mm(round(core)),
        coreBottom: mm(round(coreBottom)),
        coreTop: mm(round(coreTop)),
        sides: list(sides),
        ...(posts.length ? { posts: ringsField(posts) } : {}),
        holes: ringsField(holeRings(model.layers, "holes")),
        pockets: pocketsField(pocketSets(model.layers)),
        bore: fsFields({ shape: string("round"), diameter: mm(round(2 * bore)) })
    };
}

export const KIT: PulleyKind = {
    id: "kit",
    models: ["am-2361a"],
    fields: kitFields,
    tolerance: 0.04
};
