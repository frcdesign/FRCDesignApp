import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import {
    type AnalyticsTotals,
    emptyTargets
} from "@backend/features/analytics/contract";
import { UseTarget } from "@backend/features/analytics/usage";
import { renderWithProviders } from "../../../__test_utils__/render";
import {
    FastenMethodBreakdown,
    InsertMethodBreakdown,
    UseTargetBreakdown
} from "./use-mix";

const TOTALS: AnalyticsTotals = {
    uses: 20,
    appOpens: 0,
    uniqueUsers: 1,
    favoriteUses: 0,
    quickInserts: 5,
    fastenableInserts: 10,
    preselectedInserts: 2,
    autoAssemblyInserts: 3,
    targets: { ...emptyTargets(), [UseTarget.ASSEMBLY]: 20 },
    favorites: 0
};

describe("insert breakdowns", () => {
    it("splits every insert into the menu, quick insert and Auto Assembly", () => {
        renderWithProviders(<InsertMethodBreakdown totals={TOTALS} />);
        expect(screen.getByText("12 (60.0%)")).toBeTruthy();
        expect(screen.getByText("5 (25.0%)")).toBeTruthy();
        expect(screen.getByText("3 (15.0%)")).toBeTruthy();
    });

    it("lists downloads beside inserts, even when there are none", () => {
        renderWithProviders(<UseTargetBreakdown totals={TOTALS} />);
        expect(screen.getByText("Download")).toBeTruthy();
        expect(screen.getAllByText("0 (0.0%)")).toHaveLength(2);
        expect(screen.getByText("20 (100.0%)")).toBeTruthy();
    });

    it("leaves downloads out of the inserts it splits", () => {
        renderWithProviders(
            <InsertMethodBreakdown
                totals={{
                    ...TOTALS,
                    uses: 30,
                    targets: { ...TOTALS.targets, [UseTarget.DOWNLOAD]: 10 }
                }}
            />
        );
        expect(screen.getByText("12 (60.0%)")).toBeTruthy();
    });

    it("splits a fastenable part's inserts by how they were placed", () => {
        renderWithProviders(<FastenMethodBreakdown totals={TOTALS} />);
        expect(screen.getByText("5 (50.0%)")).toBeTruthy();
        expect(screen.getByText("2 (20.0%)")).toBeTruthy();
        expect(screen.getByText("3 (30.0%)")).toBeTruthy();
    });

    it("says so when nothing is recorded", () => {
        renderWithProviders(
            <FastenMethodBreakdown
                totals={{
                    ...TOTALS,
                    fastenableInserts: 0,
                    preselectedInserts: 0,
                    autoAssemblyInserts: 0
                }}
            />
        );
        expect(screen.getByText("None recorded yet.")).toBeTruthy();
    });
});
