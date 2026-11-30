import { Anchor, Group, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { EnvironmentKind } from "@backend/features/environments/environment";
import { STAGING_URL } from "@backend/features/environments/names";
import { useLaunchQuery } from "../picker-queries";
import { PushFeatureScriptsButton } from "./push-featurescripts-button";
import { m } from "../../../paraglide/messages";
import { useEnvironmentInfo } from "../queries";

/** A strip above the navbar saying which build this is, on staging and Previews. */
export function EnvironmentBanner(): ReactNode {
    const info = useEnvironmentInfo();
    const launchQuery = useLaunchQuery();
    switch (info?.kind) {
        case EnvironmentKind.PREVIEW:
            return (
                <BannerRow>
                    <Text size="xs" fw={600}>
                        {info.pr
                            ? m.environmentBannerPr({ number: info.pr.number })
                            : m.environmentBannerSeed()}
                    </Text>
                    {info.pr ? (
                        <BannerLink href={info.pr.url} external>
                            {m.environmentBannerPullRequest()}
                        </BannerLink>
                    ) : (
                        <BannerLink href="/seed">
                            {m.environmentBannerBuildSeed()}
                        </BannerLink>
                    )}
                    {info.pr && <PushFeatureScriptsButton />}
                    <BannerLink
                        href={`${STAGING_URL}/environments?${launchQuery}`}
                    >
                        {m.environmentBannerSwitch()}
                    </BannerLink>
                    <BannerLink
                        href={`${STAGING_URL}/api/environments/back?${launchQuery}`}
                    >
                        {m.environmentBannerBackToStaging()}
                    </BannerLink>
                </BannerRow>
            );
        case EnvironmentKind.STAGING:
            return (
                <BannerRow>
                    <Text size="xs" fw={600}>
                        {m.environmentBannerStaging()}
                    </Text>
                    <BannerLink href={`/environments?${launchQuery}`}>
                        {m.environmentBannerSwitch()}
                    </BannerLink>
                </BannerRow>
            );
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.DEVELOPMENT:
        case undefined:
            return null;
    }
}

interface BannerRowProps {
    children: ReactNode;
}

function BannerRow(props: BannerRowProps): ReactNode {
    return (
        <Group
            gap="sm"
            px="sm"
            py={2}
            bg="var(--mantine-color-yellow-light)"
            wrap="nowrap"
        >
            {props.children}
        </Group>
    );
}

interface BannerLinkProps {
    href: string;
    /** Opens in a new tab rather than replacing the panel. */
    external?: boolean;
    children: ReactNode;
}

function BannerLink(props: BannerLinkProps): ReactNode {
    return (
        <Anchor
            size="xs"
            href={props.href}
            target={props.external ? "_blank" : "_self"}
            rel={props.external ? "noreferrer" : undefined}
        >
            {props.children}
        </Anchor>
    );
}
