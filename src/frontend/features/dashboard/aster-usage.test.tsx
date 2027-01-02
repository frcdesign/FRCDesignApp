import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AsterUsageOut } from "@backend/features/analytics/contract";
import { EventType } from "@backend/features/analytics/usage";
import { renderWithProviders } from "../../../__test_utils__/render";
import { AsterUsage } from "./aster-usage";

const USAGE: AsterUsageOut = {
    people: 12,
    teams: 3,
    actions: {
        [EventType.ASTER_OPEN]: { times: 40, people: 9, signedOutTimes: 0 },
        [EventType.ASTER_EXAMPLE_OPEN]: {
            times: 25,
            people: 4,
            signedOutTimes: 20
        },
        measure: { times: 7, people: 5, signedOutTimes: 0 }
    },
    series: [],
    articles: [
        {
            topic: "elevator",
            title: "Elevators",
            opens: 50,
            reads: 20,
            people: 11,
            agentReads: 2
        },
        {
            topic: "shafts",
            title: "Shafts",
            opens: 0,
            reads: 0,
            people: 0,
            agentReads: 0
        }
    ],
    teamArticles: { opens: 6, reads: 3, people: 2, agentReads: 0 },
    now: { robots: 8, publicRobots: 1, teamArticles: 4, peopleWithAgents: 2 }
};

function rowOf(name: string): string[] {
    const row = screen.getByText(name).closest("tr")!;
    return within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent);
}

describe("AsterUsage", () => {
    it("says how much of each article's openings were read, and nothing of one nobody opened", () => {
        renderWithProviders(<AsterUsage usage={USAGE} />);
        expect(rowOf("Elevators")).toEqual([
            "Elevators",
            "50",
            "40.0%",
            "11",
            "2"
        ]);
        expect(rowOf("Shafts").slice(1, 3)).toEqual(["0", "—"]);
    });

    it("has a column for those signed out only where there were some", () => {
        renderWithProviders(<AsterUsage usage={USAGE} />);
        expect(rowOf("Example robots")).toEqual([
            "Example robots",
            "25",
            "20",
            "4"
        ]);
        expect(rowOf("Measure")).toEqual(["Measure", "7", "5"]);
    });
});
