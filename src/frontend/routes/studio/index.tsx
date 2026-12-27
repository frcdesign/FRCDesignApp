import { Container } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { StudioList } from "../../features/studio/components/studio-list";

export const Route = createFileRoute("/studio/")({
    component: StudioPage
});

function StudioPage(): ReactNode {
    return (
        <Container size="xl" py="xl">
            <StudioList />
        </Container>
    );
}
