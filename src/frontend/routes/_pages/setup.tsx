import {
    Box,
    Container,
    List,
    SegmentedControl,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactNode } from "react";
import * as z from "zod";
import { CadHost } from "@backend/features/cad/contract";
import { NavbarRow } from "../../components/app-navbar";
import { OpenUrlButton } from "../../components/open-url-button";
import { CadSetup } from "../../features/cad/components/cad-setup";
import { getCadName } from "../../features/cad/names";
import { useOnshapeOrigin } from "../../lib/onshape-params";
import { StatusColor } from "../../lib/style-constants";
import { APP_STORE_PATH } from "../../lib/url";
import { m } from "../../paraglide/messages";

import frcDesignAppIcon from "/frc-design-app-prod.svg";

const ONSHAPE = "onshape";

/** Fusion's is shown to somebody who came for it, and isn't offered until it's tested. */
const OFFERED = [CadHost.SOLIDWORKS];

export const Route = createFileRoute("/_pages/setup")({
    component: Setup,
    validateSearch: z.object({
        /** Onshape without one. */
        program: z.enum(CadHost).optional().catch(undefined)
    })
});

/** How to get the app in each program it runs in. */
function Setup(): ReactNode {
    const { program } = Route.useSearch();
    const navigate = useNavigate();
    const hosts = Object.values(CadHost).filter(
        (host) => OFFERED.includes(host) || host === program
    );

    const pickProgram = (picked: string) => {
        void navigate({
            to: "/setup",
            search: { program: hosts.find((host) => host === picked) },
            replace: true
        });
    };

    return (
        <>
            {/* The brand alone: there is nowhere else to go from here. */}
            <NavbarRow />
            {/* Read outside Onshape's panel, so it is given a page's width
                rather than run to whatever the window happens to be. */}
            <Container size="sm" py="xl">
                <Stack gap="lg">
                    <Title order={2}>{m.setupTitle()}</Title>
                    <SegmentedControl
                        value={program ?? ONSHAPE}
                        onChange={pickProgram}
                        data={[
                            { value: ONSHAPE, label: m.setupOnshape() },
                            ...hosts.map((host) => ({
                                value: host,
                                label: getCadName(host)
                            }))
                        ]}
                    />
                    {program ? <CadSetup host={program} /> : <OnshapeSetup />}
                </Stack>
            </Container>
        </>
    );
}

function OnshapeSetup(): ReactNode {
    const origin = useOnshapeOrigin();
    return (
        <Stack gap="lg">
            <Text size="md" c={StatusColor.DIMMED}>
                {m.setupOnshapeDescription()}
            </Text>
            {/* A list rather than a Stepper: a step renders as a button, which
                cannot hold the App Store button that belongs to the first. */}
            <List type="ordered" spacing="lg">
                <List.Item>
                    <Stack gap="xs" align="flex-start">
                        <Text size="md">{m.setupOnshapeSubscribe()}</Text>
                        <OpenUrlButton
                            text={m.setupOnshapeAppStore()}
                            url={origin + APP_STORE_PATH}
                        />
                    </Stack>
                </List.Item>
                <List.Item>{m.setupOnshapeOpen()}</List.Item>
                <List.Item>
                    {m.setupOnshapeFind()}
                    <AppIconMark />
                </List.Item>
                <List.Item>{m.setupOnshapeInsert()}</List.Item>
            </List>
        </Stack>
    );
}

/** Sized to the text it sits in rather than to Onshape's sidebar. */
const ICON_MARK_SIZE = 22;

/** The blue book to look for, shown inline where the step names it. */
function AppIconMark(): ReactNode {
    return (
        <Box
            component="img"
            src={frcDesignAppIcon}
            alt="the FRCDesignApp's icon"
            w={ICON_MARK_SIZE}
            h={ICON_MARK_SIZE}
            // Keeps the text off the icon.
            mx={4}
            // Centered on the text; on the baseline a square mark hangs low.
            display="inline-block"
            style={{ verticalAlign: "middle" }}
        />
    );
}
