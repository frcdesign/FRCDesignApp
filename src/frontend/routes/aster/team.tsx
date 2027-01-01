import { Container } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { TeamSetupPage } from "../../features/aster/components/team-setup-page";

export const Route = createFileRoute("/aster/team")({
    component: TeamPage
});

function TeamPage(): ReactNode {
    return (
        <Container size="sm" py="xl">
            <TeamSetupPage />
        </Container>
    );
}
