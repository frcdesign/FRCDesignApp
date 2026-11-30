import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { EnvironmentKind } from "@backend/features/environments/environment";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { EnvironmentBanner } from "./environment-banner";

function renderBanner(info: EnvironmentInfo) {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(["environment"], info);
    return renderWithProviders(<EnvironmentBanner />, queryClient);
}

describe("the environment banner", () => {
    it("names a Preview's pull request, links it, and goes back to staging with the launch", () => {
        useOnshapeLaunch.setState({
            documentId: "doc",
            instanceType: "w",
            instanceId: "ws"
        });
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
        expect(screen.getByText("Push FeatureScripts")).toBeTruthy();
        expect(screen.getByText("Back to staging").closest("a")?.href).toBe(
            "https://staging.frcdesign.org/api/environments/back?documentId=doc&instanceId=ws&instanceType=w"
        );
    });

    it("says staging on staging, and opens the picker", () => {
        renderBanner({ kind: EnvironmentKind.STAGING });
        expect(screen.getByText("Staging")).toBeTruthy();
        expect(
            screen.getByText("Switch").closest("a")?.getAttribute("href")
        ).toMatch(/^\/environments\?/);
        expect(screen.queryByText("Push FeatureScripts")).toBeNull();
    });

    it("shows nothing in production", () => {
        renderBanner({ kind: EnvironmentKind.PRODUCTION });
        expect(screen.queryByText("Staging")).toBeNull();
    });
});
