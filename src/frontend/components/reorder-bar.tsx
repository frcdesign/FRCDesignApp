import { ActionBar, Button, Center, Text } from "@mantine/core";
import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { IconSize, PrimaryColor } from "../lib/style-constants";
import styles from "../lib/styles.module.css";
import { m } from "../paraglide/messages";
import { AppIcon } from "./app-icon";

interface ReorderBarProps {
    /** Whether the order differs from the one it started from. */
    isChanged: boolean;
    onCancel: () => void;
    onSave: () => void;
}

/** At the bottom of the screen while a list is being dragged into order. */
export function ReorderBar(props: ReorderBarProps): ReactNode {
    const { isChanged, onCancel, onSave } = props;
    return (
        <ActionBar
            opened
            withBorder
            shadow="md"
            position={{ bottom: 16, left: 0, right: 0 }}
        >
            <Center
                w={IconSize.MEDIUM}
                h={IconSize.MEDIUM}
                className={styles.noShrink}
            >
                <AppIcon
                    icon={DotsSixVerticalIcon}
                    size={IconSize.MEDIUM}
                    color={PrimaryColor.FILLED}
                    className={styles.block}
                />
            </Center>
            <Text size="sm" truncate>
                {m.reorderBarLabel()}
            </Text>
            <ActionBar.Divider />
            <Button
                size="compact-sm"
                variant="default"
                className={styles.noShrink}
                onClick={onCancel}
            >
                {m.reorderBarCancel()}
            </Button>
            <Button
                size="compact-sm"
                className={styles.noShrink}
                disabled={!isChanged}
                onClick={onSave}
            >
                {m.reorderBarSave()}
            </Button>
        </ActionBar>
    );
}
