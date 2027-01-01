/** Works out each step of drawing a plate for the wiki, as `assembly plate` draws one. Laying out its ribs is too slow for a page. */
import { writeFileSync } from "node:fs";
import type { PartEntry } from "../skill/src/assembly/file.ts";
import {
    discsOf,
    outlineOf,
    pocketedAs,
    type Point,
    ribbedOf,
    trussOf
} from "../skill/src/assembly/outline.ts";

const OUT = new URL(
    "../src/frontend/features/aster/plate-drawing.gen.ts",
    import.meta.url
);

/** An intake's side plate, in inches. */
const PLATE: Extract<PartEntry, { shape: "plate" }> = {
    shape: "plate",
    material: "aluminum",
    thickness: 0.25,
    holes: {
        pivot: { at: [0, 0], diameter: 1.375 },
        rollers: {
            at: [
                [4.2, 4],
                [8.4, 1.6]
            ],
            diameter: 1.125
        },
        spacers: {
            at: [
                [1.6, 2.3],
                [6.7, 3.3],
                [4.4, -0.6],
                [4.3, 1.5]
            ],
            diameter: 0.196
        }
    },
    outline: { wall: 0.25 }
};

const discs = discsOf(PLATE);
const { outline } = outlineOf(PLATE);
const { ribs, pockets } = trussOf(
    ribbedOf(PLATE, { ...pocketedAs(25.4), wall: 0.25 }, [])
);
/** The circle that a point of the edge is on. */
const discAt = ([x, y]: Point) =>
    discs.findIndex(
        ({ at, radius }) =>
            Math.abs(Math.hypot(x - at[0], y - at[1]) - radius) < 1e-3
    );
const lines = outline
    .map((from, i) => [from, outline[(i + 1) % outline.length]])
    .filter(([from, to]) => discAt(from) !== discAt(to));

const drawing = {
    circles: discs.map(({ at, hole, radius }) => ({ at, hole, radius })),
    lines,
    outline,
    ribs,
    pockets
};
const text = JSON.stringify(drawing, (_, value: unknown) =>
    typeof value === "number" ? Number(value.toFixed(3)) : value
);
writeFileSync(
    OUT,
    `import type { PlateDrawing } from "./plate-steps";\n\nexport const PLATE_DRAWING: PlateDrawing = ${text};\n`
);
