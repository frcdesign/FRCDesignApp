import { Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";

interface HistoryEntryProps {
    title: string;
    badge?: ReactNode;
    /** When, and by whom. */
    about: string;
    /** What changed and why. */
    note: string | undefined;
}

/** A version or a workspace in a robot's history. */
export function HistoryEntry(props: HistoryEntryProps): ReactNode {
    const { title, badge, about, note } = props;
    return (
        <Stack gap={0} flex={1} miw={0}>
            <Group gap="xs" className={styles.onlyTextShrinks}>
                <Text truncate title={title} className={styles.shrinkingText}>
                    {title}
                </Text>
                {badge}
            </Group>
            <Text size="sm" c={StatusColor.DIMMED} truncate>
                {about}
            </Text>
            {note && (
                <Text size="sm" lineClamp={3}>
                    {note}
                </Text>
            )}
        </Stack>
    );
}
