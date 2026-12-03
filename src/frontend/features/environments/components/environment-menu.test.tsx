import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { EnvironmentKind } from "@backend/features/environments/environment";
import { type EnvironmentList } from "@backend/features/environments/picker-contract";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { ENVIRONMENTS_QUERY_KEY } from "../picker-queries";
import { EnvironmentMenu } from "./environment-menu";

const { access } = vi.hoisted(() => ({
    access: { signedIn: true }
}));
vi.mock("../../auth/access-level", () => ({
    useIsSignedIn: () => access.signedIn
}));

const LIST: EnvironmentList = {
    previews: [
        {
            name: "pr-12",
            number: 12,
            title: "Wheels",
            branch: "claude/wheels",
            url: "https://pr-12.example",
            pullRequestUrl: "https://github.com/frcdesign/FRCDesignApp/pull/12"
        }
    ],
    canOpenSeed: false,
    settings: { featureScriptDocumentId: "doc", isBackendDocument: true }
};

function renderMenu(info: EnvironmentInfo, list?: EnvironmentList) {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(["environment"], info);
    if (list) queryClient.setQueryData(ENVIRONMENTS_QUERY_KEY, list);
    return renderWithProviders(<EnvironmentMenu />, queryClient);
}

describe("the build menu", () => {
    it("lists staging and the live Previews on staging, marking the one this panel opens", async () => {
        const user = userEvent.setup();
        renderMenu(
            { kind: EnvironmentKind.STAGING, emulatesOnshape: true },
            LIST
        );

        await user.click(screen.getByText("Staging"));

        expect(await screen.findByText("#12: Wheels")).toBeTruthy();
        expect(screen.getByText("claude/wheels")).toBeTruthy();
        expect(
            screen.getAllByText("Staging")[1].closest("button")?.disabled
        ).toBe(true);
        expect(screen.queryByText("Seed")).toBeNull();
        expect(screen.getByText("Preview settings")).toBeTruthy();
    });

    it("offers the seed to whoever staging says may open it", async () => {
        const user = userEvent.setup();
        renderMenu(
            { kind: EnvironmentKind.STAGING, emulatesOnshape: true },
            { ...LIST, canOpenSeed: true }
        );

        await user.click(screen.getByText("Staging"));

        expect(await screen.findByText("Seed")).toBeTruthy();
    });

    it("asks for sign-in before listing builds", async () => {
        access.signedIn = false;
        const user = userEvent.setup();
        renderMenu({ kind: EnvironmentKind.STAGING, emulatesOnshape: true });

        await user.click(screen.getByText("Staging"));

        expect(
            await screen.findByText("Sign in to choose a build")
        ).toBeTruthy();
        access.signedIn = true;
    });

    it("names a Preview's pull request, links it, and goes back to staging with the launch", async () => {
        useOnshapeLaunch.setState({
            documentId: "doc",
            instanceType: "w",
            instanceId: "ws"
        });
        const user = userEvent.setup();
        renderMenu({
            kind: EnvironmentKind.PREVIEW,
            emulatesOnshape: true,
            pr: {
                number: 12,
                url: "https://github.com/frcdesign/FRCDesignApp/pull/12"
            }
        });

        await user.click(screen.getByText("PR #12"));

        expect(
            (await screen.findByText("Pull request")).closest("a")?.href
        ).toBe("https://github.com/frcdesign/FRCDesignApp/pull/12");
        expect(screen.getByText("Push FeatureScripts")).toBeTruthy();
        expect(screen.getByText("Back to staging").closest("a")?.href).toBe(
            "https://staging.frcdesign.org/api/environments/back?documentId=doc&instanceId=ws&instanceType=w"
        );
    });

    it("shows nothing in production", () => {
        renderMenu({
            kind: EnvironmentKind.PRODUCTION,
            emulatesOnshape: false
        });
        expect(screen.queryByText("Staging")).toBeNull();
    });
});
