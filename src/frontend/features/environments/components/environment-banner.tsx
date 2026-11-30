import { Anchor, Group, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { EnvironmentKind } from "@backend/features/environments/environment";
import { m } from "../../../paraglide/messages";
import { useEnvironmentInfo, useLaunchQuery } from "../queries";

/** A strip above the navbar saying which build this is, on staging and PR environments. */
export function EnvironmentBanner(): ReactNode {
    const info = useEnvironmentInfo();
    const launchQuery = useLaunchQuery();
    if (info === undefined || info.selectorUrl === undefined) return null;
    const switchUrl = `${info.selectorUrl}?${launchQuery}`;
    switch (info.kind) {
        case EnvironmentKind.PR:
            if (info.pr === undefined) return null;
            return (
                <BannerRow>
                    <Text size="xs" fw={600}>
                        {m.environmentBannerPr({ number: info.pr.number })}
                    </Text>
                    <BannerLink href={info.pr.url} external>
                        {m.environmentBannerPullRequest()}
                    </BannerLink>
                    {info.pr.backendWorkspaceUrl && (
                        <BannerLink href={info.pr.backendWorkspaceUrl} external>
                            {m.environmentBannerBackend()}
                        </BannerLink>
                    )}
                    <BannerLink href={switchUrl}>
                        {m.environmentBannerSwitch()}
                    </BannerLink>
                </BannerRow>
            );
        case EnvironmentKind.STAGING:
            return (
                <BannerRow>
                    <Text size="xs" fw={600}>
                        {m.environmentBannerStaging()}
                    </Text>
                    <BannerLink href={switchUrl}>
                        {m.environmentBannerSwitch()}
                    </BannerLink>
                </BannerRow>
            );
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.SEED:
        case EnvironmentKind.DEVELOPMENT:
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
