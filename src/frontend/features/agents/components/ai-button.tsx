import { ActionIcon, Button, useMantineTheme } from "@mantine/core";
import { SparkleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { useIsNarrow } from "../../../lib/layout";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { openAiSetup } from "../open-ai-setup";
import { type AiStatus, useAiStatus } from "../use-ai-status";

interface AiButtonProps {
    /** The robot that's open. */
    designId?: string;
}

/** What AI is there, which opens how to connect one. */
export function AiButton(props: AiButtonProps): ReactNode {
    const { designId } = props;
    const status = useAiStatus(designId);
    const isNarrow = useIsNarrow();
    const { primaryColor } = useMantineTheme();
    if (!status) return null;
    const { label, detail = label, isConnected } = status;
    const open = () => openAiSetup(designId);
    if (isNarrow) {
        return (
            <ActionIcon
                my="auto"
                title={detail}
                variant={isConnected ? "subtle" : "filled"}
                // An icon is gray without one
                color={colorOf(status) ?? primaryColor}
                onClick={open}
            >
                <SparkleIcon size={IconSize.CONTROL} />
            </ActionIcon>
        );
    }
    return (
        <Button
            my="auto"
            size="compact-sm"
            title={detail}
            variant={isConnected ? "subtle" : "filled"}
            color={colorOf(status)}
            leftSection={<SparkleIcon />}
            onClick={open}
        >
            {label}
        </Button>
    );
}

function colorOf({ isConnected, isIdle }: AiStatus): StatusColor | undefined {
    if (!isConnected) return undefined;
    return isIdle ? StatusColor.NEUTRAL : StatusColor.SUCCESS;
}
