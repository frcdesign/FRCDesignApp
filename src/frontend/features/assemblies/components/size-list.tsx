import {
    Button,
    Group,
    NumberInput,
    Stack,
    Text,
    UnstyledButton
} from "@mantine/core";
import { Fragment, type ReactNode, useState } from "react";
import type { SceneSize } from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useHover } from "../hovering";
import type { SizeEditing } from "../size-editing";
import { formatSize, formulaName, sizeName } from "../size-name";
import styles from "./focus-list.module.css";

interface SizeListProps {
    sizes: SceneSize[];
    /** The one shown. */
    size: SceneSize;
    onPick: (size: string) => void;
    /** Absent for who can't change them. */
    editing?: SizeEditing;
}

/** The few sizes that decide the rest of a robot, and why each is what it is. */
export function SizeList(props: SizeListProps): ReactNode {
    const { sizes, size, onPick, editing } = props;
    const hover = useHover();
    return (
        <Stack gap={2} px="sm" py="xs">
            <Text fz="sm" c={StatusColor.DIMMED} pb="xs">
                {m.assemblyViewerSizesHelp()}
            </Text>
            {sizes.map((each) => (
                <Fragment key={each.id}>
                    <UnstyledButton
                        className={styles.row}
                        data-active={each.id === size.id || undefined}
                        onClick={() => onPick(each.id)}
                        {...hover(each.sets)}
                    >
                        <Stack gap={0} flex={1} miw={0}>
                            <Group justify="space-between">
                                <Text
                                    fz="sm"
                                    fw={FontWeight.SEMI_BOLD}
                                    truncate
                                >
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
                    {editing &&
                        each.id === size.id &&
                        each.formula === undefined && (
                            <SizeInput
                                // Starts over from what it is now
                                key={each.value}
                                size={each}
                                editing={editing}
                            />
                        )}
                </Fragment>
            ))}
        </Stack>
    );
}

interface SizeInputProps {
    size: SceneSize;
    editing: SizeEditing;
}

function SizeInput(props: SizeInputProps): ReactNode {
    const { size, editing } = props;
    const { id, value, step, unit } = size;
    const [typed, setTyped] = useState<number | string>(value);
    const isNew = typeof typed === "number" && typed !== value;
    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                if (isNew && !editing.isBusy) editing.onTry(id, typed);
            }}
        >
            <Group gap="xs" px="sm" pb="xs">
                <NumberInput
                    size="xs"
                    flex={1}
                    value={typed}
                    onChange={setTyped}
                    step={step ?? (unit === "in" ? 0.5 : 1)}
                    allowDecimal={unit !== "count"}
                />
                <Button
                    size="xs"
                    type="submit"
                    disabled={!isNew}
                    loading={editing.isBusy}
                >
                    {m.assemblyViewerSizeTry()}
                </Button>
            </Group>
        </form>
    );
}
