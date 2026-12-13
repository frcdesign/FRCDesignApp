import { ActionBar, Button, Center, Divider, Paper, Text } from "@mantine/core";
import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { IconSize, PrimaryColor } from "../lib/style-constants";
import styles from "../lib/styles.module.css";
import { m } from "../paraglide/messages";
import { AppIcon } from "./app-icon";
import classes from "./selecting-action-bar.module.css";

interface ReorderBarProps {
    /** Whether the order differs from the one it started from. */
    isChanged: boolean;
    onCancel: () => void;
    onSave: () => void;
}

/** While a list is being dragged into order: Mantine's action bar's look, stuck to the bottom of the list. */
export function ReorderBar(props: ReorderBarProps): ReactNode {
    const { isChanged, onCancel, onSave } = props;
    return (
        <div className={classes.dock}>
            <Paper
                withBorder
                shadow="md"
                className={ActionBar.classes.root}
                role="group"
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
                <Divider orientation="vertical" />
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
            </Paper>
        </div>
    );
}
