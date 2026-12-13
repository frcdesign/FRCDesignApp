/**
 * Wheels whose tread is a ring over a hub of another color: AndyMark's Stealth wheels and Sushi rollers, a TPU tread in
 * the durometer's color molded over a black polycarbonate hub. Each model's hub diameter, in millimeters, is its hub
 * solid's in AndyMark's STEP file (`fs/src/cli/measure-solids.ts`), and the hub's color is that file's.
 */

const ANDYMARK_HUB = "#191919";

const andymark = (diameter: number, models: string[]): [string, Tread][] => models.map((model) => [model, { diameter, hubColor: ANDYMARK_HUB }]);

export interface Tread {
    /** Where the tread meets the hub, in millimeters. */
    diameter: number;
    /** The hub's color, as hex: the wheel's own color is the tread's. */
    hubColor: string;
}

export const TREADS: Readonly<Record<string, Tread>> = Object.fromEntries([
    ...andymark(20, ["am/am-4541", "am/am-4590"]),
    ...andymark(41.91, ["am/am-3155", "am/am-3156", "am/am-3436", "am/am-3664"]),
    ...andymark(67.31, ["am/am-4716", "am/am-4717", "am/am-4718", "am/am-4719"]),
    ...andymark(92.71, ["am/am-2647", "am/am-2648", "am/am-3435", "am/am-3665"])
]);
