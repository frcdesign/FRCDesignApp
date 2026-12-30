import { SegmentedControl, Stack, Text, Title } from "@mantine/core";
import { type ReactNode, useState } from "react";
import { AppModalBody } from "../../../components/app-modal";
import { m } from "../../../paraglide/messages";
import { CopyField } from "../../aster/components/copy-field";
import { useAiStatus } from "../use-ai-status";
import { AgentList } from "./agent-list";

/** What `parts login` signs in to unless it's told otherwise. */
const DEFAULT_APP = "https://app.frcdesign.org";
const PLUGIN = "frcdesign/agent-plugin";

const AGENTS = ["claude", "codex", "other"] as const;
type AgentKind = (typeof AGENTS)[number];

function agentName(kind: AgentKind): string {
    switch (kind) {
        case "claude":
            return "Claude Code";
        case "codex":
            return "Codex";
        case "other":
            return m.asterAiOther();
    }
}

function installHelp(kind: AgentKind): string {
    switch (kind) {
        case "claude":
            return m.asterAiInstall();
        case "codex":
            return m.asterAiInstallCodex();
        case "other":
            return m.asterAiInstallOther();
    }
}

function installSteps(kind: AgentKind): string[] {
    switch (kind) {
        case "claude":
            return [
                `/plugin marketplace add ${PLUGIN}`,
                "/plugin install frcdesign@frcdesign"
            ];
        case "codex":
            return [`codex plugin marketplace add ${PLUGIN}`];
        case "other":
            return [`https://github.com/${PLUGIN}`];
    }
}

/** The agents that are connected, and how to connect one. */
export function AiSetup(): ReactNode {
    const status = useAiStatus();
    const [kind, setKind] = useState<AgentKind>("claude");
    const { origin } = window.location;
    const signIn =
        origin === DEFAULT_APP
            ? m.asterAiSignIn()
            : m.asterAiSignInAt({ origin });
    return (
        <AppModalBody gap="lg">
            <AgentList isEmptyShown={false} isTitled={false} />
            <Stack>
                <Title order={3}>
                    {status?.isConnected
                        ? m.asterAiSetUpAnother()
                        : m.asterAiSetUp()}
                </Title>
                <SegmentedControl
                    fullWidth
                    value={kind}
                    onChange={setKind}
                    data={AGENTS.map((value) => ({
                        value,
                        label: agentName(value)
                    }))}
                />
                <Step
                    text={`1. ${installHelp(kind)}`}
                    copied={installSteps(kind)}
                />
                <Step text={`2. ${m.asterAiAsk()}`} copied={[signIn]} />
                <Step text={`3. ${m.asterAiOpenLink()}`} />
                <Step
                    text={`4. ${m.asterAiListen()}`}
                    copied={[m.asterAiListenPrompt()]}
                />
            </Stack>
        </AppModalBody>
    );
}

interface StepProps {
    text: string;
    /** What to give the agent, each to copy. */
    copied?: string[];
}

function Step(props: StepProps): ReactNode {
    const { text, copied = [] } = props;
    return (
        <Stack gap="xs">
            <Text>{text}</Text>
            {copied.map((value) => (
                <CopyField key={value} value={value} />
            ))}
        </Stack>
    );
}
