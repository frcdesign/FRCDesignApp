import { Button } from "@mantine/core";
import { SparkleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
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
    if (!status) return null;
    return (
        <Button
            my="auto"
            size="compact-sm"
            variant={status.isConnected ? "subtle" : "filled"}
            color={colorOf(status)}
            leftSection={<SparkleIcon />}
            onClick={() => openAiSetup(designId)}
        >
            {status.label}
        </Button>
    );
}

function colorOf({ isConnected, isIdle }: AiStatus): StatusColor | undefined {
    if (!isConnected) return undefined;
    return isIdle ? StatusColor.NEUTRAL : StatusColor.SUCCESS;
}
