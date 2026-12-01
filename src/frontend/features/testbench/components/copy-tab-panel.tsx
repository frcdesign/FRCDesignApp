import { Button, Checkbox, Group, Stack, Text, TextInput } from "@mantine/core";
import { type ReactNode, useState } from "react";
import type { OnshapeCallBody } from "@backend/features/testbench/contract";
import { m } from "../../../paraglide/messages";
import {
    parseOnshapeElement,
    parseOnshapeUrl,
    parseOnshapeWorkspace
} from "../../../lib/onshape-url";
import { copyElementCall, moveElementCall, type CopyTarget } from "../copy-tab";
import { useOnshapeCallMutation } from "../queries";
import { CallResult } from "./call-result";
import { CallError } from "./onshape-call-form";
import { UrlInput } from "./rate-limit-panel";

function toCopyTarget(url: string): CopyTarget | undefined {
    const workspace = parseOnshapeWorkspace(url);
    return (
        workspace && {
            workspace,
            anchorElementId: parseOnshapeUrl(url)?.elementId
        }
    );
}

interface CopyTabPanelProps {
    onEditInRaw: (call: OnshapeCallBody) => void;
}

/** Copies a tab into another document with each endpoint Onshape's spec offers. */
export function CopyTabPanel(props: CopyTabPanelProps): ReactNode {
    const { onEditInRaw } = props;
    const [sourceUrl, setSourceUrl] = useState("");
    const [targetUrl, setTargetUrl] = useState("");
    const [isCopy, setIsCopy] = useState(true);
    const [isDeepCopy, setIsDeepCopy] = useState(false);

    const source = parseOnshapeElement(sourceUrl);
    const target = toCopyTarget(targetUrl);
    const moveCall =
        source &&
        target &&
        moveElementCall(source, target, { isCopy, isDeepCopy });
    const copyCall = source && target && copyElementCall(source, target);

    return (
        <Stack>
            <Text size="sm" c="dimmed">
                {m.testbenchCopyDescription()}
            </Text>
            <UrlInput
                label={m.testbenchCopySourceUrl()}
                value={sourceUrl}
                onChange={setSourceUrl}
                valid={source !== undefined}
            />
            <TextInput
                label={m.testbenchCopyTargetUrl()}
                description={m.testbenchCopyTargetDescription()}
                value={targetUrl}
                onChange={(event) => setTargetUrl(event.currentTarget.value)}
                error={
                    targetUrl && !target
                        ? m.testbenchWorkspaceUrlInvalid()
                        : undefined
                }
            />
            <Group>
                <Checkbox
                    label={m.testbenchCopyIsCopy()}
                    checked={isCopy}
                    onChange={(event) => setIsCopy(event.currentTarget.checked)}
                />
                <Checkbox
                    label={m.testbenchCopyIsDeepCopy()}
                    checked={isDeepCopy}
                    onChange={(event) =>
                        setIsDeepCopy(event.currentTarget.checked)
                    }
                />
            </Group>
            {!isCopy && (
                <Text size="sm" c="orange">
                    {m.testbenchCopyMoveWarning()}
                </Text>
            )}
            <CopyCall
                label={m.testbenchCopyMoveElement()}
                call={moveCall}
                unavailable={
                    source && target
                        ? m.testbenchCopyNeedsVersionOrWorkspace()
                        : m.testbenchCopyNeedsUrls()
                }
                onEditInRaw={onEditInRaw}
            />
            <CopyCall
                label={m.testbenchCopyCopyElement()}
                call={copyCall}
                unavailable={
                    source && target
                        ? m.testbenchCopyNeedsWorkspaceSource()
                        : m.testbenchCopyNeedsUrls()
                }
                onEditInRaw={onEditInRaw}
            />
        </Stack>
    );
}

interface CopyCallProps {
    label: string;
    call?: OnshapeCallBody;
    /** Why there's no call to make. */
    unavailable: string;
    onEditInRaw: (call: OnshapeCallBody) => void;
}

function CopyCall(props: CopyCallProps): ReactNode {
    const { label, call, unavailable, onEditInRaw } = props;
    const mutation = useOnshapeCallMutation();
    return (
        <Stack gap="xs">
            <Group justify="space-between" wrap="nowrap">
                <Stack gap={0}>
                    <Text size="sm" fw={600}>
                        {label}
                    </Text>
                    <Text
                        size="xs"
                        c="dimmed"
                        style={{ wordBreak: "break-all" }}
                    >
                        {call
                            ? `${call.method} /api/v${call.version}${call.path}`
                            : unavailable}
                    </Text>
                </Stack>
                <Group gap="xs" wrap="nowrap">
                    <Button
                        variant="default"
                        disabled={!call}
                        onClick={() => call && onEditInRaw(call)}
                    >
                        {m.testbenchEditInRaw()}
                    </Button>
                    <Button
                        disabled={!call}
                        loading={mutation.isPending}
                        onClick={() => call && mutation.mutate(call)}
                    >
                        {m.testbenchSend()}
                    </Button>
                </Group>
            </Group>
            {mutation.data && <CallResult result={mutation.data} />}
            {mutation.error && <CallError error={mutation.error} />}
        </Stack>
    );
}
