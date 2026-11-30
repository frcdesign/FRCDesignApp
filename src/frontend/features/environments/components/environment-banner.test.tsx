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

const SELECTOR = "https://staging.frcdesign.org/environments";

describe("the environment banner", () => {
    it("names a PR environment's pull request, links its backend, and switches back through the launch", () => {
        useOnshapeLaunch.setState({
            documentId: "doc",
            instanceType: "w",
            instanceId: "ws"
        });
        renderBanner({
            kind: EnvironmentKind.PR,
            pr: {
                number: 12,
                url: "https://github.com/frcdesign/FRCDesignApp/pull/12",
                backendWorkspaceUrl: "https://cad.onshape.com/documents/d/w/ws"
            },
            selectorUrl: SELECTOR
        });

        expect(screen.getByText("PR #12")).toBeTruthy();
        expect(screen.getByText("Backend workspace").closest("a")?.href).toBe(
            "https://cad.onshape.com/documents/d/w/ws"
        );
        expect(screen.getByText("Switch environment").closest("a")?.href).toBe(
            `${SELECTOR}?documentId=doc&instanceId=ws&instanceType=w`
        );
    });

    it("shows nothing in production", () => {
        renderBanner({ kind: EnvironmentKind.PRODUCTION });
        expect(screen.queryByText("Switch environment")).toBeNull();
    });
});
