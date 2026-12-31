import {
    Button,
    Divider,
    SegmentedControl,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { type ReactNode, useState } from "react";
import {
    ASTER_MCP_PATH,
    PLUGIN_MARKETPLACE_PATH,
    PLUGIN_ZIP_PATH
} from "@backend/features/agents/contract";
import { AppModalBody } from "../../../components/app-modal";
import { m } from "../../../paraglide/messages";
import { CopyField } from "../../../components/copy-field";
import { StatusColor } from "../../../lib/style-constants";
import { useNewAgentKeyMutation } from "../queries";
import { useAiStatus } from "../use-ai-status";
import { AgentList } from "./agent-list";

/** What `parts login` signs in to unless it's told otherwise. */
const DEFAULT_APP = "https://app.frcdesign.org";

const AGENTS = ["claude", "other", "direct"] as const;
type AgentKind = (typeof AGENTS)[number];
/** The agents that install the plugin. */
type PluginAgent = Exclude<AgentKind, "direct">;

function agentName(kind: AgentKind): string {
    switch (kind) {
        case "claude":
            return "Claude Code";
        case "other":
            return m.asterAiOther();
        case "direct":
            return m.asterAiDirect();
    }
}

function installHelp(kind: PluginAgent): string {
    switch (kind) {
        case "claude":
            return m.asterAiInstall();
        case "other":
            return m.asterAiInstallOther();
    }
}

function installSteps(kind: PluginAgent, origin: string): string[] {
    switch (kind) {
        case "claude":
            return [
                `/plugin marketplace add ${origin}${PLUGIN_MARKETPLACE_PATH}`,
                "/plugin install frcdesign@frcdesign"
            ];
        case "other":
            return [m.asterAiInstallPrompt({ url: origin + PLUGIN_ZIP_PATH })];
    }
}

interface AiSetupProps {
    /** The robot that's open. */
    designId?: string;
}

/** The agents that are connected, and how to connect one. */
export function AiSetup(props: AiSetupProps): ReactNode {
    const { designId } = props;
    const status = useAiStatus(designId);
    const [kind, setKind] = useState<AgentKind>("claude");
    return (
        <AppModalBody gap="lg">
            {status?.detail && <Text>{status.detail}</Text>}
            <AgentList isEmptyShown={false} isTitled={false} />
            {status?.isIdle && (
                <Step
                    text={m.asterAiListen()}
                    copied={[m.asterAiListenPrompt()]}
                />
            )}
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
                {kind === "direct" ? (
                    <ConnectDirectly />
                ) : (
                    <InstallPlugin kind={kind} />
                )}
            </Stack>
        </AppModalBody>
    );
}

interface InstallPluginProps {
    kind: PluginAgent;
}

function InstallPlugin(props: InstallPluginProps): ReactNode {
    const { kind } = props;
    const { origin } = window.location;
    const signIn =
        origin === DEFAULT_APP
            ? m.asterAiSignIn()
            : m.asterAiSignInAt({ origin });
    return (
        <>
            <Step
                text={`1. ${installHelp(kind)}`}
                copied={installSteps(kind, origin)}
            />
            <Step text={`2. ${m.asterAiAsk()}`} copied={[signIn]} />
            <Step text={`3. ${m.asterAiOpenLink()}`} />
            <Step
                text={`4. ${m.asterAiListen()}`}
                copied={[m.asterAiListenPrompt()]}
            />
        </>
    );
}

/** Connects an agent to the app itself, by signing in or with a key. */
function ConnectDirectly(): ReactNode {
    const url = `${window.location.origin}/api${ASTER_MCP_PATH}`;
    return (
        <>
            <Step text={`1. ${m.asterAiAddApp()}`} copied={[url]} />
            <Step text={`2. ${m.asterAiKeepOpen()}`} />
            <Divider />
            <ConnectWithKey url={url} />
        </>
    );
}

interface ConnectWithKeyProps {
    /** Where the agent connects. */
    url: string;
}

/** Connects an agent with a key made here, which is shown once. */
function ConnectWithKey(props: ConnectWithKeyProps): ReactNode {
    const { url } = props;
    const newKey = useNewAgentKeyMutation();
    const key = newKey.data;
    if (key === undefined) {
        return (
            <>
                <Text>{m.asterAiDirectHelp()}</Text>
                <Button
                    variant="default"
                    loading={newKey.isPending}
                    onClick={() => newKey.mutate()}
                >
                    {m.asterAiNewKey()}
                </Button>
            </>
        );
    }
    const header = `Authorization: Bearer ${key}`;
    return (
        <>
            <Step
                text={m.asterAiAddServer()}
                copied={[
                    `claude mcp add --transport http aster ${url} --header "${header}"`
                ]}
            />
            <Step text={m.asterAiAddServerOther()} copied={[url, header]} />
            <Text c={StatusColor.DIMMED}>{m.asterAiKeyOnce()}</Text>
        </>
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
