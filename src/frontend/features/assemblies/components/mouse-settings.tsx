import {
    ActionIcon,
    Popover,
    Radio,
    Stack,
    Switch,
    Tooltip
} from "@mantine/core";
import { MouseIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    MOUSE_PROGRAMS,
    type MouseControls,
    type MouseProgram
} from "../mouse-controls";

const NAMES: Record<MouseProgram, string> = {
    onshape: "Onshape",
    solidworks: "SolidWorks",
    inventor: "Inventor"
};

interface MouseSettingsProps {
    mouse: MouseControls;
    onChange: (mouse: MouseControls) => void;
}

/** Whose mouse controls the drawing uses. */
export function MouseSettings(props: MouseSettingsProps): ReactNode {
    const { mouse, onChange } = props;
    const [isOpen, setIsOpen] = useState(false);
    return (
        <Popover
            position="top-end"
            shadow="md"
            width="20rem"
            onChange={setIsOpen}
        >
            <Popover.Target>
                <Tooltip label={m.assemblyViewerMouse()} disabled={isOpen}>
                    <ActionIcon variant="default" size="lg">
                        <MouseIcon size={IconSize.MEDIUM} />
                    </ActionIcon>
                </Tooltip>
            </Popover.Target>
            <Popover.Dropdown>
                <Stack gap="md">
                    <Radio.Group
                        label={m.assemblyViewerMouse()}
                        value={mouse.program}
                        onChange={(program) =>
                            onChange({
                                ...mouse,
                                program: program
                            })
                        }
                    >
                        <Stack gap="sm" mt="xs">
                            {MOUSE_PROGRAMS.map((program) => (
                                <Radio
                                    key={program}
                                    value={program}
                                    label={NAMES[program]}
                                    description={describe(program)}
                                />
                            ))}
                        </Stack>
                    </Radio.Group>
                    <Switch
                        label={m.assemblyViewerReverseWheel()}
                        checked={mouse.isWheelReversed}
                        onChange={(event) =>
                            onChange({
                                ...mouse,
                                isWheelReversed: event.currentTarget.checked
                            })
                        }
                    />
                </Stack>
            </Popover.Dropdown>
        </Popover>
    );
}

function describe(program: MouseProgram): string {
    switch (program) {
        case "onshape":
            return m.assemblyViewerMouseOnshape();
        case "solidworks":
            return m.assemblyViewerMouseSolidworks();
        case "inventor":
            return m.assemblyViewerMouseInventor();
    }
}
