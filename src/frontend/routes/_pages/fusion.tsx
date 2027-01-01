import { createFileRoute, redirect } from "@tanstack/react-router";
import { CadHost } from "@backend/features/cad/contract";
import { CadLaunchType, openFromCad } from "../../features/cad/launch";

export const Route = createFileRoute("/_pages/fusion")({
    validateSearch: CadLaunchType,
    beforeLoad: ({ search }) => {
        openFromCad(CadHost.FUSION, search);
        throw redirect({
            to: "/setup",
            search: { program: CadHost.FUSION },
            replace: true
        });
    }
});
