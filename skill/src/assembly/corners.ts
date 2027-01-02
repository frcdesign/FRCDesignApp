import { PartsError } from "../library.ts";
import type { PartEntry, Units } from "./file.ts";
import type { Point } from "./footprint.ts";
import { areaOf, KINK } from "./outline.ts";
import { MM_IN } from "./shapes.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;
type Tube = Extract<PartEntry, { shape: "tube" }>;

/** What teams only ever print. Nylon and polycarbonate come as sheets too. */
export const FILAMENTS = ["abs", "asa", "onyx", "petg", "pla", "tpu"];
/** The radius a 1/8 in router bit leaves, in millimeters. */
export const BIT_RADIUS = 1.58;
/** Turns smaller than this, in degrees, are a curve drawn as straight lines. */
export const SHARP_TURN = 30;
/** A smaller turn is still a corner, and no curve, where a curve would be this far from it, in millimeters: 0.01 in. */
const OFF_CURVE = 0.25;
/** What a corner is rounded to where nothing says, in millimeters: 1/4 in for a hand, and 5/32 in where a bit goes around it. */
const OUTSIDE = 6.35;
const INSIDE = 3.96875;

interface Turn {
    /** In degrees. */
    turn: number;
    /** Whether the plate goes around it, so that a bit can't leave it sharp. */
    isInside: boolean;
    /** The shorter of its sides. */
    side: number;
}

/** How far a loop turns at each of its points. */
export function turnsOf(loop: readonly Point[], isCutout: boolean): Turn[] {
    const isLeftTurn = areaOf(loop) > 0;
    return loop.map((at, i) => {
        const before = loop.at(i - 1)!;
        const after = loop[(i + 1) % loop.length];
        const a = [at[0] - before[0], at[1] - before[1]];
        const b = [after[0] - at[0], after[1] - at[1]];
        const turn =
            (Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) *
                180) /
            Math.PI;
        return {
            turn: Math.abs(turn),
            isInside: (turn > 0 === isLeftTurn) === isCutout,
            side: Math.min(Math.hypot(...a), Math.hypot(...b))
        };
    });
}

/** Whether a turn is a corner to round, and not part of a curve drawn as straight lines. */
export function isCorner(
    { turn, isInside, side }: Turn,
    units: Units
): boolean {
    if (turn >= SHARP_TURN) return true;
    const off = (side * MM_IN[units] * turn * Math.PI) / 180 / 8;
    return isInside && turn > KINK && off > OFF_CURVE;
}

/** A sensible radius for each of a loop's corners, or as much of it as fits. */
export function cornersFor(
    loop: readonly Point[],
    units: Units,
    isCutout: boolean
): number[] {
    const turns = turnsOf(loop, isCutout);
    const isRounded = turns.map((each) => isCorner(each, units));
    const count = loop.length;
    return turns.map(({ turn, isInside }, i) => {
        if (!isRounded[i]) return 0;
        const back = Math.tan((turn * Math.PI) / 360);
        const most = [-1, 1].map((way) => {
            const next = (i + way + count) % count;
            const side = Math.hypot(
                loop[next][0] - loop[i][0],
                loop[next][1] - loop[i][1]
            );
            return side / (isRounded[next] ? 2 : 1) / back;
        });
        const usual = (isInside ? INSIDE : OUTSIDE) / MM_IN[units];
        return Math.min(usual, ...most);
    });
}

/** Whether a plate is cut from sheet: not a game piece, print or mockup, whose corners are as they're written. */
function isSheet({
    gamePiece,
    mockup,
    buy,
    category = "plate",
    material
}: Plate): boolean {
    return (
        !gamePiece &&
        !mockup &&
        !buy &&
        ["plate", "pocketed"].includes(category) &&
        !FILAMENTS.includes(material?.toLowerCase() ?? "")
    );
}

/** A plate with a radius for each corner its file gives none, and around each tube it's drawn around. */
export function withCorners(plate: Plate, units: Units): Plate {
    const { outline, corner, cutouts, tubes } = plate;
    const isDrawn = !Array.isArray(outline);
    checkCount(isDrawn ? undefined : outline, corner);
    for (const each of cutouts ?? []) checkCount(each.outline, each.corner);
    if (tubes && !isDrawn) {
        throw new PartsError(
            "its tubes shape an outline drawn around them, and its own has its corners already. Give it a wall instead"
        );
    }
    const around = {
        ...plate,
        tubes:
            tubes &&
            Object.fromEntries(
                Object.entries(tubes).map(([name, tube]) => [
                    name,
                    { corner: OUTSIDE / MM_IN[units], ...tube }
                ])
            )
    };
    // Sharp on purpose, as a traced one is, and so are its cutouts
    if (!isSheet(plate) || corner === 0) return around;
    return {
        ...around,
        corner:
            corner === undefined && !isDrawn
                ? cornersFor(outline, units, false)
                : corner,
        cutouts: cutouts?.map((cutout) =>
            cutout.corner === undefined && !cutout.dogEars
                ? {
                      ...cutout,
                      corner: cornersFor(cutout.outline, units, true)
                  }
                : cutout
        )
    };
}

function checkCount(
    outline: readonly Point[] | undefined,
    corner: Plate["corner"]
): void {
    if (!Array.isArray(corner) || corner.length === outline?.length) return;
    throw new PartsError(
        outline
            ? `its outline has ${outline.length} corners, and its corner lists ${corner.length}`
            : "its outline is drawn around its holes, so its corner is one radius and not a list"
    );
}

/** A tube with a radius for the corners of each window its file gives none. */
export function withWindowCorners(tube: Tube, units: Units): Tube {
    const { windows, mockup } = tube;
    if (!windows || mockup) return tube;
    return {
        ...tube,
        windows: windows.map((window) =>
            window.corner === undefined
                ? {
                      ...window,
                      corner: Math.min(
                          INSIDE / MM_IN[units],
                          ...window.size.map((size) => size / 2)
                      )
                  }
                : window
        )
    };
}
