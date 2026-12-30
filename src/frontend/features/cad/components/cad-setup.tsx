import { Button, Container, List, Stack, Text, Title } from "@mantine/core";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { CAD_DOWNLOADS, CadHost } from "@backend/features/cad/contract";
import { NavbarRow } from "../../../components/app-navbar";
import { m } from "../../../paraglide/messages";
import { getCadName } from "../names";

function setupSteps(host: CadHost): string[] {
    switch (host) {
        case CadHost.SOLIDWORKS:
            return [
                m.cadSetupSolidworksInstall(),
                m.cadSetupSolidworksOpen(),
                m.cadSetupSolidworksInsert()
            ];
        case CadHost.FUSION:
            return [
                m.cadSetupFusionInstall(),
                m.cadSetupFusionAdd(),
                m.cadSetupFusionInsert()
            ];
    }
}

interface CadSetupProps {
    host: CadHost;
}

/** `/solidworks` and `/fusion` in an ordinary browser: how to get the add-in. */
export function CadSetup(props: CadSetupProps): ReactNode {
    const { host } = props;
    const program = getCadName(host);
    return (
        <>
            <NavbarRow />
            <Container size="sm" py="xl">
                <Stack gap="lg" align="flex-start">
                    <Stack gap="xs">
                        <Title order={2}>{m.cadSetupTitle({ program })}</Title>
                        <Text size="md" c="dimmed">
                            {m.cadSetupDescription({ program })}
                        </Text>
                    </Stack>
                    <Button
                        component="a"
                        variant="filled"
                        href={CAD_DOWNLOADS[host]}
                        download
                        leftSection={<DownloadSimpleIcon />}
                    >
                        {m.cadSetupDownload()}
                    </Button>
                    <List type="ordered" spacing="sm">
                        {setupSteps(host).map((step) => (
                            <List.Item key={step}>{step}</List.Item>
                        ))}
                    </List>
                    <Stack gap={4}>
                        <Title order={4}>{m.cadSetupRecordedTitle()}</Title>
                        <Text>{m.cadSetupRecorded()}</Text>
                    </Stack>
                </Stack>
            </Container>
        </>
    );
}
