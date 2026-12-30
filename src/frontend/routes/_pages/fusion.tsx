import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { CadHost } from "@backend/features/cad/contract";
import { CadSetup } from "../../features/cad/components/cad-setup";
import { CadLaunchType, openFromCad } from "../../features/cad/launch";

export const Route = createFileRoute("/_pages/fusion")({
    component: Fusion,
    validateSearch: CadLaunchType,
    beforeLoad: ({ search }) => openFromCad(CadHost.FUSION, search)
});

function Fusion(): ReactNode {
    return <CadSetup host={CadHost.FUSION} />;
}
