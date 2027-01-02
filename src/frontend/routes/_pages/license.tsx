import { Container, Text } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";

import licenseText from "../../../../LICENSE?raw";

export const Route = createFileRoute("/_pages/license")({
    component: License
});

function License(): ReactNode {
    return (
        <Container size="sm" py="xl">
            <Text size="sm" ff="monospace" style={{ whiteSpace: "pre-wrap" }}>
                {licenseText}
            </Text>
        </Container>
    );
}
