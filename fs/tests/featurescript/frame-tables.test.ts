// Robot frame's tables, as the feature reads them: custom frames' rows of holes (on their tops, sides, both, or
// neither), and frames' materials
import { expect, it } from "vitest";
import { toPython } from "../../src/eval/index.ts";
import { sharedEvaluator } from "../../src/eval/testing.ts";
import { FSMap, untag, type Value } from "../../src/eval/values.ts";

const FRAME = "released/frame/robotFrame.fs";

type Json = Record<string, unknown>;

function evaluate(expression: string, module: string, variables: Record<string, unknown> = {}): Value {
    return sharedEvaluator().eval(expression, module, variables);
}

function* leafPaths(node: Value, path: Record<string, Value> = {}): Generator<Record<string, Value>> {
    const map = untag(node) as FSMap;
    for (const [key, entry] of (untag(map.getStr("entries")) as FSMap).sortedItems()) {
        const childPath = { ...path, [map.getStr("name") as string]: key };
        const child = untag(entry);
        if (child instanceof FSMap && child.getStr("entries") !== undefined && child.getStr("name") !== undefined) {
            yield* leafPaths(child, childPath);
        } else {
            yield childPath;
        }
    }
}

/** Every COTS frame with holes, as Robot frame builds it (its holes where they're sold), unflipped. */
function cotsFrames(): Value[] {
    const frames: Value[] = [];
    for (const [program, table] of [
        ["FRC", "frcFrameTable"],
        ["FTC", "ftcFrameTable"]
    ] as const) {
        for (const path of leafPaths(evaluate(table, FRAME))) {
            let definition = evaluate(
                `{ "program" : Program.${program}, "source" : FrameSource.COTS, "${program.toLowerCase()}Frame" : path as LookupTablePath, "flip" : false }`,
                FRAME,
                { path }
            );
            const entry = evaluate("frameTableEntry(definition)", FRAME, { definition });
            definition = evaluate(
                'mergeMaps(definition, { "holeStart" : entry.tieStart, "holeDiameter" : entry.holeDiameter })',
                FRAME,
                { definition, entry }
            );
            const stock = evaluate("getFrame(definition)", FRAME, { definition });
            const frame = toPython(untag(stock)) as Json;
            if ((frame.xRows as unknown[]).length || (frame.yRows as unknown[]).length) frames.push(stock);
        }
    }
    return frames;
}

function customTube(size: string, top: string, side: string, profile = "Tube"): Value {
    return evaluate(
        `{ "program" : Program.FRC, "source" : FrameSource.CUSTOM, "customFrame" : { "profile" : "${profile}", "size" : "${size}", "topRows" : "${top}", "sideRows" : "${side}" } as LookupTablePath, ` +
            '"wallThickness" : 0.0625 * inch, "holeSpacing" : 0.5 * inch, "holeStart" : 0.5 * inch, "holeDiameter" : 0.196 * inch, ' +
            '"tableTopRowSpacing" : 0.5 * inch, "tableSideRowSpacing" : 0.5 * inch }',
        FRAME
    );
}

/** Its hidden No top holes and No side holes, as editing logic sets them. */
function noHoles(definition: Value): [Value, Value] {
    return [
        evaluate("isNoTopHolesFrame(definition)", FRAME, { definition }),
        evaluate("isNoSideHolesFrame(definition)", FRAME, { definition })
    ];
}

it.each(["Tube > 1x1", "Tube > 2x1", "Tube > 2x2", "Angle > 1x1", "Angle > 2x2"])(
    "custom frames can have holes on their top, sides, both, or neither (%s)",
    (choice) => {
        const [profile, size] = choice.split(" > ") as [string, string];
        for (const [top, side] of [
            ["0", "0"],
            ["0", "1"],
            ["1", "0"],
            ["1", "1"]
        ] as const) {
            const definition = customTube(size, top, side, profile);
            expect(noHoles(definition)).toEqual([top === "0", side === "0"]);
            const stock = toPython(untag(evaluate("getFrame(definition)", FRAME, { definition }))) as Json;
            expect([(stock.xRows as unknown[]).length, (stock.yRows as unknown[]).length]).toEqual([Number(top), Number(side)]);
        }
    }
);

it("the custom size adds holes on its top and sides", () => {
    for (const [top, side] of [
        [false, false],
        [false, true],
        [true, false],
        [true, true]
    ] as const) {
        const definition = evaluate(
            '{ "program" : Program.FRC, "source" : FrameSource.CUSTOM, "customFrame" : { "profile" : "Tube", "size" : "Custom" } as LookupTablePath, ' +
                '"width" : 1 * inch, "height" : 2 * inch, "topHoles" : top, "sideHoles" : side, "topRows" : 2, "sideRows" : 1, ' +
                '"topRowSpacing" : 0.5 * inch, "sideRowSpacing" : 0.5 * inch, "wallThickness" : 0.0625 * inch, ' +
                '"holeSpacing" : 0.5 * inch, "holeStart" : 0.5 * inch, "holeDiameter" : 0.196 * inch }',
            FRAME,
            { top, side }
        );
        expect(noHoles(definition)).toEqual([!top, !side]);
        const stock = toPython(untag(evaluate("getFrame(definition)", FRAME, { definition }))) as Json;
        const xRows = stock.xRows as Json[];
        const yRows = stock.yRows as Json[];
        expect([xRows.length, yRows.length]).toEqual([top ? 1 : 0, side ? 1 : 0]);
        expect([...xRows, ...yRows].map((row) => (row.shapes as unknown[]).length)).toEqual([
            ...(top ? [2] : []),
            ...(side ? [1] : [])
        ]);
    }
});

it("frames are their vendor's material", () => {
    // Last Anvil's tube is 7075; the rest are Aluminum - 6061 (`setStockProperties`'s default)
    const materials = new Map<string, unknown>();
    for (const stock of cotsFrames()) {
        const frame = toPython(untag(stock)) as Json;
        materials.set(frame.partName as string, frame.material);
    }
    const lastAnvil = "2x1 Tube (Last Anvil, 1/16 in. wall)";
    expect((materials.get(lastAnvil) as Json).name).toBe("Aluminum - 7075");
    materials.delete(lastAnvil);
    expect(new Set(materials.values())).toEqual(new Set([undefined]));
});
