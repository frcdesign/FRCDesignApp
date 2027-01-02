import { Group, Stack, Text, UnstyledButton } from "@mantine/core";
import type { ReactNode } from "react";
import type { SceneSize } from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useHover } from "../hovering";
import { formatSize, formulaName, sizeName } from "../size-name";
import styles from "./focus-list.module.css";

interface SizeListProps {
    sizes: SceneSize[];
    /** The one shown. */
    size: SceneSize;
    onPick: (size: string) => void;
}

/** The few sizes that decide the rest of a robot, and why each is what it is. */
export function SizeList(props: SizeListProps): ReactNode {
    const { sizes, size, onPick } = props;
    const hover = useHover();
    return (
        <Stack gap={2} px="sm" py="xs">
            <Text fz="sm" c={StatusColor.DIMMED} pb="xs">
                {m.assemblyViewerSizesHelp()}
            </Text>
            {sizes.map((each) => (
                <UnstyledButton
                    key={each.id}
                    className={styles.row}
                    data-active={each.id === size.id || undefined}
                    onClick={() => onPick(each.id)}
                    {...hover(each.sets)}
                >
                    <Stack gap={0} flex={1} miw={0}>
                        <Group justify="space-between">
                            <Text fz="sm" fw={FontWeight.SEMI_BOLD} truncate>
                                {sizeName(each.name)}
                            </Text>
                            <Text fz="sm">{formatSize(each)}</Text>
                        </Group>
                        {each.formula !== undefined && (
                            <Text fz="xs" c={StatusColor.DIMMED}>
                                {formulaName(each.formula)}
                            </Text>
                        )}
                        {each.id === size.id && each.why && (
                            <Text fz="xs">{each.why}</Text>
                        )}
                    </Stack>
                </UnstyledButton>
            ))}
        </Stack>
    );
}
