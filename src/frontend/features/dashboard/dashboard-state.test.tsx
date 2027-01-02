import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import {
    type Alert,
    AlertRule,
    ClientTiming
} from "@backend/features/performance/contract";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../__test_utils__/render";
import { AlertsSection } from "../performance/alerts-section";
import { CostsSection } from "../performance/costs-section";
import {
    getAlertsQuery,
    getCostsQuery
} from "../performance/performance-queries";
import { DashboardState } from "./dashboard-state";

interface SectionProps {
    load: () => Promise<number>;
    title?: string;
}

/** A section whose query answers with whatever `load` does. */
function Section(props: SectionProps): ReactNode {
    const query = useQuery({
        queryKey: ["section"],
        queryFn: props.load,
        retry: false,
        staleTime: 0
    });
    return query.data === undefined ? (
        <DashboardState
            query={query}
            loading="Loading the section..."
            title={props.title}
        />
    ) : (
        <p>Loaded {query.data}</p>
    );
}

describe("DashboardState", () => {
    it("offers to try again and to send a report when a section fails", async () => {
        const user = userEvent.setup();
        const load = vi
            .fn<() => Promise<number>>()
            .mockRejectedValueOnce(new Error("Internal Server Error"))
            .mockResolvedValueOnce(7);
        renderWithProviders(<Section load={load} />);

        expect(
            await screen.findByText("Failed to load analytics.")
        ).not.toBeNull();
        expect(screen.getByText("Send a report")).not.toBeNull();

        await user.click(screen.getByText("Try again"));

        expect(await screen.findByText("Loaded 7")).not.toBeNull();
        expect(load).toHaveBeenCalledTimes(2);
    });

    it("keeps the section's title over a failure", async () => {
        renderWithProviders(
            <Section
                load={() => Promise.reject(new Error("Internal Server Error"))}
                title="Version Manager"
            />
        );

        expect(
            await screen.findByText("Failed to load analytics.")
        ).not.toBeNull();
        expect(screen.getByText("Version Manager")).not.toBeNull();
    });

    it("says what is loading, and shows no error meanwhile", () => {
        renderWithProviders(
            <Section load={() => new Promise<number>(() => undefined)} />
        );

        expect(screen.getByText("Loading the section...")).not.toBeNull();
        expect(screen.queryByText("Failed to load analytics.")).toBeNull();
        expect(screen.queryByText("Send a report")).toBeNull();
    });
});

describe("performance page", () => {
    it("says what passed its limit, in its own unit", () => {
        const client = createTestQueryClient();
        const found: Alert[] = [
            { rule: AlertRule.WORKFLOW_CALLS, value: 2604, limit: 500 },
            {
                rule: AlertRule.SLOW_WAIT,
                subject: ClientTiming.LAUNCH,
                value: 8200,
                limit: 4000
            },
            { rule: AlertRule.PERIOD_COST, value: 41.5, limit: 25 }
        ];
        client.setQueryData(getAlertsQuery().queryKey, {
            alerts: found.map((alert, id) => ({
                ...alert,
                id,
                startedAt: Date.now()
            })),
            isPosted: true
        });
        renderWithProviders(<AlertsSection />, client);

        for (const text of [
            "Release workflow made 2,604 Onshape calls in a day",
            "Opening the app takes 8.2 s",
            "Limit 4.0 s",
            "Cloudflare's bill is heading for $41.50"
        ]) {
            expect(screen.getByText(text)).not.toBeNull();
        }
    });

    it("says costs aren't set up rather than that they're zero", () => {
        const client = createTestQueryClient();
        client.setQueryData(getCostsQuery().queryKey, {
            isSetUp: false,
            planCost: 5,
            monthToDate: 0,
            projected: 0,
            days: []
        });
        renderWithProviders(<CostsSection />, client);

        expect(screen.getByText("Costs aren't set up here")).not.toBeNull();
        expect(screen.queryByText("$5.00")).toBeNull();
    });
});
