import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { Hint } from "@backend/features/hints/contract";
import { AboutAster } from "../../features/aster/components/about-aster";
import { useAsterVersions } from "../../features/aster/versions";
import { useMarkHintSeen } from "../../features/hints/queries";

// Not remembered as the tab to resume in; see `rememberTab`.
export const Route = createFileRoute("/app/aster")({
    component: AboutAsterPage
});

function AboutAsterPage(): ReactNode {
    useAsterVersions();
    const markOpened = useMarkHintSeen(Hint.OPENED_ASTER);

    useEffect(markOpened, [markOpened]);

    return <AboutAster />;
}
