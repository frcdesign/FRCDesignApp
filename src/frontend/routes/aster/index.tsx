import { Container } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { DesignList } from "../../features/aster/components/design-list";

export const Route = createFileRoute("/aster/")({
    component: AsterPage
});

function AsterPage(): ReactNode {
    return (
        <Container size="xl" py="xl">
            <DesignList />
        </Container>
    );
}
