import { describe, expect, it } from "vitest";
import type { AssemblyStackUsage } from "@backend/features/analytics/contract";
import { RunPartRole } from "@backend/features/auto-assembly/contract";
import { FastenerStack } from "@backend/features/auto-assembly/run-summary";
import {
    roleCounts,
    screwVendorRows,
    screwVendors,
    stackCounts,
    VendorMatch,
    vendorMatches
} from "./assembly-stacks";

const { SCREW, SCREW_WASHER, NUT, NUT_WASHER } = RunPartRole;

const STACKS: AssemblyStackUsage[] = [
    // McMaster all through
    { vendors: { [SCREW]: "MCMASTER", [NUT]: "MCMASTER" }, count: 4 },
    // A Generic screw under a McMaster nut and both washers Generic
    {
        vendors: {
            [SCREW]: "GENERIC",
            [SCREW_WASHER]: "GENERIC",
            [NUT]: "MCMASTER",
            [NUT_WASHER]: "GENERIC"
        },
        count: 1
    },
    { vendors: { [SCREW]: "GENERIC" }, count: 3 },
    {
        vendors: { [SCREW]: "GENERIC", [SCREW_WASHER]: "GENERIC" },
        count: 2
    }
];

describe("assembly stacks", () => {
    it("counts each screw by its stack-up and each part by its kind", () => {
        expect(stackCounts(STACKS)).toMatchObject({
            [FastenerStack.NUT]: 4,
            [FastenerStack.BOTH_WASHERS]: 1,
            [FastenerStack.SCREW]: 3,
            [FastenerStack.SCREW_WASHER]: 2,
            [FastenerStack.NUT_WASHER]: 0
        });
        expect(roleCounts(STACKS)).toEqual({
            [SCREW]: 10,
            [SCREW_WASHER]: 3,
            [NUT]: 5,
            [NUT_WASHER]: 1
        });
    });

    it("tells stacks all from the screw's vendor from mixed ones and lone screws", () => {
        expect(vendorMatches(STACKS)).toEqual({
            [VendorMatch.SAME]: 6,
            [VendorMatch.MIXED]: 1,
            [VendorMatch.SCREW_ALONE]: 3
        });
    });

    it("lists screw vendors most first, with whose parts went on their screws", () => {
        expect(screwVendors(STACKS)).toEqual([
            { vendor: "GENERIC", count: 6 },
            { vendor: "MCMASTER", count: 4 }
        ]);
        const [generic, mcmaster] = screwVendorRows(STACKS);
        expect(generic).toEqual({
            vendor: "GENERIC",
            screws: 6,
            parts: {
                [SCREW_WASHER]: [{ vendor: "GENERIC", count: 3 }],
                [NUT]: [{ vendor: "MCMASTER", count: 1 }],
                [NUT_WASHER]: [{ vendor: "GENERIC", count: 1 }]
            }
        });
        expect(mcmaster.parts[SCREW_WASHER]).toEqual([]);
    });
});
