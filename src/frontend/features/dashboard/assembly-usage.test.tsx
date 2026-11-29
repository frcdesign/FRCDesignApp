import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type {
    AssemblyPartUsage,
    AutoAssemblyUsageOut
} from "@backend/features/analytics/contract";
import { RunPartRole } from "@backend/features/auto-assembly/contract";
import {
    AssemblySizing,
    FastenerStack,
    HoleResult,
    PickMethod
} from "@backend/features/auto-assembly/run-summary";
import { renderWithProviders } from "../../../__test_utils__/render";
import { AssemblyUsage } from "./assembly-usage";

function zeroed<Key extends string>(
    keys: Record<string, Key>
): Record<Key, number> {
    return Object.fromEntries(
        Object.values(keys).map((key) => [key, 0])
    ) as Record<Key, number>;
}

function part(overrides: Partial<AssemblyPartUsage>): AssemblyPartUsage {
    return {
        role: RunPartRole.SCREW,
        vendor: "GENERIC",
        size: "NO_10_32",
        variant: "BUTTON",
        vendorName: "Generic",
        sizeName: "#10-32",
        variantName: "Button head",
        count: 3,
        ...overrides
    };
}

const USAGE: AutoAssemblyUsageOut = {
    runs: 4,
    users: 2,
    partialRuns: 1,
    failedRuns: 1,
    flippedRuns: 0,
    insertedParts: 7,
    fastenedParts: 7,
    replacedScrews: 0,
    warnedHoles: 0,
    pickMethods: { ...zeroed(PickMethod), [PickMethod.FACES_EXCLUDING]: 4 },
    sizings: { ...zeroed(AssemblySizing), [AssemblySizing.MANUAL]: 4 },
    holes: {
        ...zeroed(HoleResult),
        [HoleResult.THROUGH]: 1,
        [HoleResult.TAPPED]: 3
    },
    stacks: { ...zeroed(FastenerStack), [FastenerStack.NUT]: 1 },
    parts: [
        part({}),
        part({ size: "QUARTER_20", sizeName: "1/4-20", count: 1 }),
        part({
            role: RunPartRole.NUT,
            vendor: "MCMASTER",
            vendorName: "McMaster-Carr",
            variant: "NYLOCK",
            variantName: "Nylock",
            count: 1
        })
    ]
};

describe("AssemblyUsage", () => {
    it("lists every stack-up and hole result, unused ones at zero", () => {
        renderWithProviders(<AssemblyUsage usage={USAGE} />);

        expect(screen.getByText("Screw, both washers and nut")).toBeTruthy();
        expect(screen.getByText("Tapped hole")).toBeTruthy();
        expect(screen.getByText("3 (75.0%)")).toBeTruthy();
        expect(screen.getByText("Faces, with edges excluded")).toBeTruthy();
    });

    it("lists one kind of part at a time, with its share of that kind", async () => {
        const user = userEvent.setup();
        renderWithProviders(<AssemblyUsage usage={USAGE} />);

        const table = screen.getByRole("table");
        expect(within(table).getByText("Head")).toBeTruthy();
        expect(within(table).getByText("1/4-20")).toBeTruthy();
        expect(within(table).getByText("25.0%")).toBeTruthy();

        await user.click(screen.getByRole("radio", { name: "Nuts" }));

        const nuts = screen.getByRole("table");
        expect(within(nuts).getByText("Nylock")).toBeTruthy();
        expect(within(nuts).queryByText("1/4-20")).toBeNull();
        expect(within(nuts).getByText("100.0%")).toBeTruthy();
    });

    it("says so when none of a kind went in", async () => {
        const user = userEvent.setup();
        renderWithProviders(<AssemblyUsage usage={USAGE} />);

        await user.click(screen.getByRole("radio", { name: "Nut washers" }));

        expect(screen.getByText("None inserted yet.")).toBeTruthy();
    });
});
