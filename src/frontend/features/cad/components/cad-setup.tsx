import { Button, List, Stack, Text, Title } from "@mantine/core";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { CAD_DOWNLOADS, CadHost } from "@backend/features/cad/contract";
import { StatusColor } from "../../../lib/style-constants";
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

/** How to get a program's add-in. */
export function CadSetup(props: CadSetupProps): ReactNode {
    const { host } = props;
    return (
        <Stack gap="lg" align="flex-start">
            <Text size="md" c={StatusColor.DIMMED}>
                {m.cadSetupDescription({ program: getCadName(host) })}
            </Text>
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
    );
}
