import type { World } from "./world.ts";

/** A screw, and what it's through or in. */
export interface Fastened {
    screw: World;
    nuts: World[];
    /** Not fasteners. */
    held: World[];
    /** How far its tip is from its seat, and its radius, in millimeters. */
    tip: number;
    radius: number;
    /** Nut strips it stops short in, though there's nothing past its tip, and how far it goes into each. */
    shortIn: { strip: World; engaged: number; depth: number }[];
}
