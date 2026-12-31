import { Card, Group, Text } from "@mantine/core";
import {
    CheckCircleIcon,
    type Icon,
    QuestionIcon,
    XCircleIcon
} from "@phosphor-icons/react";
import { type ReactNode } from "react";
import type { Verdict } from "../../../../../skill/src/assembly/articles.ts";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

const LOOKS: Record<Verdict, { icon: Icon; color: StatusColor }> = {
    do: { icon: CheckCircleIcon, color: StatusColor.SUCCESS },
    dont: { icon: XCircleIcon, color: StatusColor.ERROR },
    maybe: { icon: QuestionIcon, color: StatusColor.WARNING }
};

interface VerdictFrameProps {
    /** A plain card without. */
    verdict?: Verdict;
    children: ReactNode;
}

/** What to do, what not to, or what depends, told by a word and an icon and never by color alone. */
export function VerdictFrame(props: VerdictFrameProps): ReactNode {
    const { verdict, children } = props;
    if (!verdict) return <Card>{children}</Card>;
    const { icon: Icon, color } = LOOKS[verdict];
    return (
        <Card bd={`2px solid var(--mantine-color-${color}-6)`}>
            <Card.Section
                withBorder
                inheritPadding
                py="xs"
                bg={`var(--mantine-color-${color}-light)`}
            >
                <Group gap="xs">
                    <Icon
                        size={IconSize.CONTROL}
                        weight="fill"
                        color={`var(--mantine-color-${color}-6)`}
                    />
                    <Text size="md" fw={FontWeight.BOLD}>
                        {verdictName(verdict)}
                    </Text>
                </Group>
            </Card.Section>
            {children}
        </Card>
    );
}

function verdictName(verdict: Verdict): string {
    switch (verdict) {
        case "do":
            return m.asterArticleDo();
        case "dont":
            return m.asterArticleDont();
        case "maybe":
            return m.asterArticleMaybe();
    }
}
