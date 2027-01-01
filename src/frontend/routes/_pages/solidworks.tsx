import { createFileRoute, redirect } from "@tanstack/react-router";
import { CadHost } from "@backend/features/cad/contract";
import { CadLaunchType, openFromCad } from "../../features/cad/launch";

export const Route = createFileRoute("/_pages/solidworks")({
    validateSearch: CadLaunchType,
    beforeLoad: ({ search }) => {
        openFromCad(CadHost.SOLIDWORKS, search);
        throw redirect({
            to: "/setup",
            search: { program: CadHost.SOLIDWORKS },
            replace: true
        });
    }
});
