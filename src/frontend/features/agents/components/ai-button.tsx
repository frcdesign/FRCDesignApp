import { Button } from "@mantine/core";
import { SparkleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import { openAiSetup } from "../open-ai-setup";
import { useAiStatus } from "../use-ai-status";

/** Whether the person's AI agent is connected, which opens how to connect one. */
export function AiButton(): ReactNode {
    const status = useAiStatus();
    if (!status) return null;
    return (
        <Button
            my="auto"
            size="compact-sm"
            variant={status.isConnected ? "subtle" : "filled"}
            color={status.isConnected ? StatusColor.SUCCESS : undefined}
            leftSection={<SparkleIcon />}
            onClick={openAiSetup}
        >
            {status.label}
        </Button>
    );
}
