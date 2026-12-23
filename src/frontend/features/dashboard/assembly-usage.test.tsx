import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { AutoAssemblyUsageOut } from "@backend/features/analytics/contract";
import {
    FastenerType,
    ProblemKind,
    RunPartRole
} from "@backend/features/auto-assembly/contract";
import {
    AssemblySizing,
    FlipKind,
    HoleResult,
    PickMethod
} from "@backend/features/auto-assembly/run-summary";
import { FastenerKind } from "@backend/features/auto-assembly/studios";
import { LibraryId } from "@backend/features/library/library-id";
import { renderWithProviders } from "../../../__test_utils__/render";
import { AssemblyUsage } from "./assembly-usage";

function zeroed<Key extends string>(
    keys: Record<string, Key>
): Record<Key, number> {
    return Object.fromEntries(
        Object.values(keys).map((key) => [key, 0])
    ) as Record<Key, number>;
}

const USAGE: AutoAssemblyUsageOut = {
    runs: 4,
    unreadyRuns: 2,
    users: 2,
    partialRuns: 1,
    failedRuns: 1,
    insertedParts: 7,
    fastenedParts: 7,
    replacedScrews: 0,
    warnedHoles: 0,
    pickMethods: { ...zeroed(PickMethod), [PickMethod.FACES_EXCLUDING]: 4 },
    sizings: { ...zeroed(AssemblySizing), [AssemblySizing.MANUAL]: 4 },
    flips: { ...zeroed(FlipKind), [FlipKind.HOLES]: 1, [FlipKind.NONE]: 3 },
    fasteners: { [FastenerType.SCREW]: 3, [FastenerType.RIVET]: 1 },
    maxThreadDepths: [
        { value: 0.25, runs: 1 },
        { value: 0.5, runs: 3 }
    ],
    maxLengths: [],
    holes: {
        ...zeroed(HoleResult),
        [HoleResult.THROUGH]: 1,
        [HoleResult.TAPPED]: 3,
        [HoleResult.NO_FIT]: 5
    },
    stacks: [
        {
            vendors: {
                [RunPartRole.SCREW]: "GENERIC",
                [RunPartRole.NUT]: "MCMASTER"
            },
            count: 1
        },
        { vendors: { [RunPartRole.SCREW]: "GENERIC" }, count: 3 }
    ],
    vendorNames: { GENERIC: "Generic", MCMASTER: "McMaster-Carr" },
    checkProblems: { ...zeroed(ProblemKind), [ProblemKind.NO_FIT]: 6 },
    pickedInserts: 13,
    declaredInserts: 7,
    errorPicks: 6,
    errorUsers: 1,
    studios: [
        {
            kind: FastenerKind.SCREW,
            libraryId: LibraryId.FRC_DESIGN_LIB,
            elementId: "screwStudio"
        }
    ]
};

describe("AssemblyUsage", () => {
    it("keeps runs with nothing to fasten with the validation errors", () => {
        renderWithProviders(<AssemblyUsage usage={USAGE} />);

        expect(screen.getByText("Runs with nothing to fasten")).toBeTruthy();
        expect(screen.getByText("Tapped hole")).toBeTruthy();
        expect(screen.getByText("Holes left out")).toBeTruthy();
        expect(screen.getByText("Not in the faces picked")).toBeTruthy();
    });

    it("lists every flip and each thread depth set, the default marked", () => {
        renderWithProviders(<AssemblyUsage usage={USAGE} />);

        expect(screen.getByText("Screws flipped")).toBeTruthy();
        expect(screen.getByText("0.25 in")).toBeTruthy();
        expect(screen.getByText("0.5 in (default)")).toBeTruthy();
    });

    it("splits parts in picked holes from FeatureScript parts", () => {
        renderWithProviders(<AssemblyUsage usage={USAGE} />);

        expect(screen.getByText("Picked holes")).toBeTruthy();
        expect(screen.getByText("13 (65.0%)")).toBeTruthy();
        expect(screen.getByText("FeatureScript parts")).toBeTruthy();
        expect(screen.getByText("7 (35.0%)")).toBeTruthy();
    });

    it("links to each fastener studio's own dashboard, and leaves the card out before they load", () => {
        const { unmount } = renderWithProviders(
            <AssemblyUsage usage={USAGE} />
        );

        expect(
            screen.getByRole("link", { name: "Screws" }).getAttribute("href")
        ).toBe("/dashboard/library/frc-design-lib/part?element=screwStudio");
        unmount();

        renderWithProviders(
            <AssemblyUsage usage={{ ...USAGE, studios: [] }} />
        );
        expect(screen.queryByText("Part configurations")).toBeNull();
    });
});
