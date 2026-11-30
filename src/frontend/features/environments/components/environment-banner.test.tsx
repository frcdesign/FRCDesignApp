import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { EnvironmentKind } from "@backend/features/environments/environment";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { EnvironmentBanner } from "./environment-banner";

function renderBanner(info: EnvironmentInfo) {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(["environment"], info);
    return renderWithProviders(<EnvironmentBanner />, queryClient);
}

describe("the environment banner", () => {
    it("names a Preview's pull request and links it", () => {
        renderBanner({
            kind: EnvironmentKind.PREVIEW,
            pr: {
                number: 12,
                url: "https://github.com/frcdesign/FRCDesignApp/pull/12"
            }
        });
        expect(screen.getByText("PR #12")).toBeTruthy();
        expect(screen.getByText("Pull request").closest("a")?.href).toBe(
            "https://github.com/frcdesign/FRCDesignApp/pull/12"
        );
    });

    it("says staging on staging", () => {
        renderBanner({ kind: EnvironmentKind.STAGING });
        expect(screen.getByText("Staging")).toBeTruthy();
    });

    it("shows nothing in production", () => {
        renderBanner({ kind: EnvironmentKind.PRODUCTION });
        expect(screen.queryByText("Staging")).toBeNull();
    });
});
