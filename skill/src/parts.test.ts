import { resolve } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { loadGeometryKernel } from "../../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../part-library.ts";
import { byPartNumber, find } from "./find.ts";
import { chosen, getPart } from "./get.ts";
import { findPart, type PartLibrary, recordOf } from "./library.ts";
import { command, format } from "./main.ts";
import { options } from "./options.ts";

// Building parts takes a CI machine far longer, as in the fs project
vi.setConfig({ testTimeout: 60_000 });

let library: PartLibrary;

beforeAll(async () => {
    library = await partLibrary(resolve(import.meta.dirname, "../.."), "test");
}, 60_000);

const FRC = { program: "FRC", limit: 10 } as const;

describe("find", () => {
    it("takes a discontinued part's number with or without its mark", () => {
        const [plain, marked] = ["am-4625", "am-4625 (Discontinued)"].map(
            (number) => byPartNumber(library, number)
        );
        expect(plain.part).toBe("pulleys/pulley");
        expect(marked).toEqual(plain);
    });

    it("puts a part's vendors under one result", () => {
        const [first] = find(library, "1/2 hex flanged bearing", FRC).results;
        expect(first.name).toMatch(/^1\/2 in Hex Flanged Bearing/);
        expect(first.offers.map((offer) => offer.partNumber)).toEqual(
            expect.arrayContaining(["WCP-0783", "am-2986"])
        );
    });

    it("puts a preferred vendor first, and leaves nobody out", () => {
        const search = (prefer?: string) =>
            find(library, "60T 20DP gear", { ...FRC, prefer });
        for (const [prefer, vendor] of [
            ["WCP", "West Coast Products"],
            ["REV", "REV Robotics"]
        ]) {
            const { total, results } = search(prefer);
            expect(results[0].offers[0].vendor).toBe(vendor);
            expect(total).toBe(search().total);
        }
    });

    it("reads a thread size whole", () => {
        const { results } = find(library, "10-32 button screw", {
            ...FRC,
            limit: Infinity
        });
        expect(results.length).toBeGreaterThan(0);
        for (const { name } of results) expect(name).toContain("#10-32");
    });

    it("finds a pitch written with or without its space", () => {
        const { results } = find(library, "60T 20DP gear", FRC);
        const vendors = results.flatMap((each) =>
            each.offers.map((offer) => offer.vendor)
        );
        expect(vendors).toEqual(
            expect.arrayContaining(["West Coast Products", "REV Robotics"])
        );
    });

    it("keeps to one program", () => {
        const parts = (program: "FRC" | "FTC") =>
            find(library, "M3 nut", { program, limit: 100 }).results.map(
                (each) => each.part
            );
        expect(parts("FRC")).toEqual([]);
        expect(new Set(parts("FTC"))).toEqual(new Set(["ftcFasteners/nut"]));
    });

    it("names the words nothing matches, and the parts the rest do", () => {
        expect(find(library, "37T HTD pulley", FRC)).toMatchObject({
            total: 0,
            unmatched: ["37T"],
            without: expect.arrayContaining(["customPulleys/customPulley"])
        });
    });
});

describe("block parts", () => {
    beforeAll(loadGeometryKernel);

    it("finds a swerve module by its name and a motor it takes", () => {
        const { results } = find(library, "MK4i Kraken swerve module", FRC);
        expect(results[0]).toMatchObject({
            part: "blockSwerves/sdsMk4i",
            offers: [{ choices: {} }]
        });
    });

    it("gives a motor's published mass, and none for a solid swerve", () => {
        const motor = findPart(library, "blockMotors/blockMotor");
        expect(
            getPart(library, motor, { motor: "KRAKEN_X60" }).info
        ).toMatchObject({ massGrams: 544.3, massFrom: "vendor" });
        const swerve = findPart(library, "blockSwerves/sdsMk4i");
        expect(getPart(library, swerve, {}).info).not.toHaveProperty(
            "massGrams"
        );
    });
});

describe("options", () => {
    it("offers only what's made with the choices so far", () => {
        const bearing = findPart(library, "bearings/bearing");
        const { settled, open } = options(bearing, {
            bore: "HEX",
            size: "IN_1_2"
        });
        expect(settled.dimensions).toBe("OD_1_125_X_0_313");
        const vendors = open.find((each) => each.input === "vendor");
        expect(vendors?.options).toHaveProperty("WCP");
    });

    it("refuses choices never made together", () => {
        const bearing = findPart(library, "bearings/bearing");
        expect(() => options(bearing, { bore: "HEX", size: "MM_35" })).toThrow(
            "isn't made with"
        );
    });
});

describe("get", () => {
    beforeAll(loadGeometryKernel);

    it("builds a part in millimeters, with its connectors", () => {
        const { info, step, stem } = getPart(
            library,
            findPart(library, "bearings/bearing"),
            byPartNumber(library, "wcp-0783").choices
        );
        expect(info).toMatchObject({
            partNumber: "WCP-0783",
            massFrom: "model",
            defaulted: [],
            sizeMm: [31.115, 31.115, 7.9502]
        });
        expect(
            info.connectors.map(({ roles, originMm }) => [roles, originMm])
        ).toEqual([
            [["main"], [0, 0, 0]],
            [["top"], [0, 0, 1.6002]],
            [["bottom"], [0, 0, -6.35]]
        ]);
        expect(step).toContain("SI_UNIT(.MILLI.,.METRE.)");
        expect(stem).toMatch(/^wcp-0783-[0-9a-f]{6}$/);
    });

    it("gives the vendor's mass where the model is simplified", () => {
        const { info } = getPart(
            library,
            findPart(library, "elevatorBlocks/elevatorBlock"),
            byPartNumber(library, "WCP-0897").choices
        );
        expect(info).toMatchObject({ massGrams: 88, massFrom: "vendor" });
    });

    it("says which choices nobody made", () => {
        const pulley = findPart(library, "customPulleys/customPulley");
        const { combination, defaulted } = chosen(pulley, { teeth: "36" });
        expect(combination.teeth).toBe("36");
        expect(defaulted).toContain("beltType");
        expect(defaulted).not.toContain("teeth");
    });

    it("refuses a choice that would be ignored", () => {
        const pulley = findPart(library, "customPulleys/customPulley");
        expect(() => chosen(pulley, { hexWidth: "0.5 in" })).toThrow(
            "hexWidth=0.5 in has no effect"
        );
    });

    it("gets the configuration each offer names", () => {
        for (const [id, entry] of Object.entries(library.parts)) {
            const part = findPart(library, id);
            const step = Math.ceil(entry.records.length / 5);
            for (let at = 0; at < entry.records.length; at += step) {
                const record = entry.records[at];
                const { combination } = chosen(part, record.values);
                expect(recordOf(entry.records, combination)).toBe(record);
            }
        }
    });
});

it("refuses an unknown command, option or part", async () => {
    const run = (...argv: string[]) =>
        command(argv, {
            library,
            viewerPage: () => "",
            loadKernel: loadGeometryKernel
        });
    await expect(run("make")).rejects.toThrow("Usage:");
    await expect(run("find", "nut", "--nope")).rejects.toThrow("--nope");
    await expect(run("get", "CIM motor")).rejects.toThrow(
        "neither a part nor a part number"
    );
});

it("prints JSON that reads back the same", () => {
    const value = { a: [1, 2, 3], b: { c: "x".repeat(200), d: [{ e: null }] } };
    expect(JSON.parse(format(value))).toEqual(value);
    expect(format(value)).toContain('"a": [1,2,3]');
});
