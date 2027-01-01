/** How much of an assembly is drawn. A lower one is quicker on a slow computer. */
export const DETAILS = ["low", "medium", "high"] as const;

export type Detail = (typeof DETAILS)[number];

/** What someone picked: one of them, or whichever keeps up. */
export type DetailSetting = Detail | "auto";

/** The most pixels drawn for each of the page's, across. A whole robot is slow at a phone's own. */
export const PIXEL_RATIOS: Record<Detail, number> = {
    low: 1.5,
    medium: 1.5,
    high: 2
};

/** Slower than this, in milliseconds a frame, and it's lowered: 30 a second. */
const SLOW = 34;
/** As quick as this and it's raised: near a screen's own 60 a second. */
const QUICK = 18;
/** How many frames in a row it's judged by, once a few have gone by since it changed. */
const JUDGED = 30;
const SETTLING = 5;
/** Further apart than this, in milliseconds, and nothing was moving between them. */
const RESTING = 250;

/** Picks the most detail a computer keeps up with, by how long its frames take while something moves. */
export class DetailPicker {
    /** Lowered from once, and so not gone back to. */
    private most: number = DETAILS.length;
    private readonly frames: number[] = [];
    private last = -Infinity;

    constructor(public detail: Detail) {}

    /** Whether a frame drawn at a time, in milliseconds, changes it. */
    sees(now: number): boolean {
        const took = now - this.last;
        this.last = now;
        if (took > RESTING) return false;
        this.frames.push(took);
        if (this.frames.length < SETTLING + JUDGED) return false;
        const judged = this.frames.splice(0).slice(SETTLING);
        const middle = judged.sort((a, b) => a - b)[JUDGED / 2];
        const level = DETAILS.indexOf(this.detail);
        if (middle > SLOW && level > 0) {
            this.most = level;
            this.detail = DETAILS[level - 1];
            return true;
        }
        if (middle <= QUICK && level + 1 < this.most) {
            this.detail = DETAILS[level + 1];
            return true;
        }
        return false;
    }
}

/** Where to start from, by what the browser says of its computer. */
export function startingDetail(): Detail {
    // Only some browsers say how much memory there is, in gigabytes and no more than 8
    const { deviceMemory = 8, hardwareConcurrency } = navigator as Navigator & {
        deviceMemory?: number;
    };
    return deviceMemory <= 4 || hardwareConcurrency <= 4 ? "low" : "medium";
}
