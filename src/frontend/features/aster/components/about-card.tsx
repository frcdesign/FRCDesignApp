import { Card, Text } from "@mantine/core";
import type { Icon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { FontWeight } from "../../../lib/style-constants";
import { CardPicture } from "./card-picture";

const PICTURE_HEIGHT = 140;

interface AboutCardProps {
    href: string;
    picture: string | undefined;
    /** Stands in for the picture. */
    icon: Icon;
    title: string;
    children?: ReactNode;
}

/** Something in Aster to open from the page about it, in a tab of its own. */
export function AboutCard(props: AboutCardProps): ReactNode {
    const { href, picture, icon, title, children } = props;
    return (
        <Card
            component="a"
            href={href}
            target="_blank"
            c="inherit"
            td="none"
            padding="sm"
        >
            <Card.Section>
                <CardPicture
                    src={picture}
                    height={PICTURE_HEIGHT}
                    icon={icon}
                />
            </Card.Section>
            <Text fw={FontWeight.SEMI_BOLD} mt="sm">
                {title}
            </Text>
            {children}
        </Card>
    );
}
