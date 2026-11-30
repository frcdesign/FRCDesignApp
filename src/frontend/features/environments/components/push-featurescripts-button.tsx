import { Button, List, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { type ReactNode, useState } from "react";
import {
    type PushConflict,
    type PushResult
} from "@backend/features/featurescript-push/contract";
import { m } from "../../../paraglide/messages";
import {
    getPushTarget,
    pushFeatureScripts,
    useLaunchQuery
} from "../picker-queries";

function describeConflict({ path, lastPushedFrom }: PushConflict): string {
    return lastPushedFrom === undefined
        ? m.pushFeatureScriptsEditedInOnshape({ path })
        : m.pushFeatureScriptsPushedFromBranch({
              path,
              branch: lastPushedFrom
          });
}

/**
 * A pull request's Preview: writes its FeatureScripts to the user's
 * FeatureScript document, asking before overwriting a studio changed elsewhere.
 */
export function PushFeatureScriptsButton(): ReactNode {
    const launchQuery = useLaunchQuery();
    const [pushing, setPushing] = useState(false);

    const report = (result: PushResult) => {
        notifications.show({
            message: m.pushFeatureScriptsDone({
                created: result.created.length,
                updated: result.updated.length
            })
        });
    };

    const push = async (overwrite: string[]) => {
        setPushing(true);
        try {
            const result = await pushFeatureScripts(overwrite);
            if (result.conflicts.length === 0) {
                report(result);
                return;
            }
            modals.openConfirmModal({
                title: m.pushFeatureScriptsConflictTitle(),
                children: (
                    <>
                        <Text size="sm">
                            {m.pushFeatureScriptsConflictDescription()}
                        </Text>
                        <List size="sm" mt="xs">
                            {result.conflicts.map((conflict) => (
                                <List.Item key={conflict.path}>
                                    {describeConflict(conflict)}
                                </List.Item>
                            ))}
                        </List>
                    </>
                ),
                labels: {
                    confirm: m.pushFeatureScriptsOverwrite(),
                    cancel: m.pushFeatureScriptsCancel()
                },
                onConfirm: () =>
                    void push(result.conflicts.map((conflict) => conflict.path))
            });
        } catch (error) {
            notifications.show({
                color: "red",
                message: m.pushFeatureScriptsFailed()
            });
            console.error("Push FeatureScripts failed", error);
        } finally {
            setPushing(false);
        }
    };

    const start = async () => {
        const target = await getPushTarget();
        if (target.canEdit) {
            await push([]);
            return;
        }
        modals.openConfirmModal({
            title: m.pushFeatureScriptsNoAccessTitle(),
            children: (
                <Text size="sm">
                    {m.pushFeatureScriptsNoAccessDescription()}
                </Text>
            ),
            labels: {
                confirm: m.pushFeatureScriptsOpenSettings(),
                cancel: m.pushFeatureScriptsCancel()
            },
            onConfirm: () => {
                window.location.href = `${target.settingsUrl}?${launchQuery}#settings`;
            }
        });
    };

    return (
        <Button
            size="compact-xs"
            variant="subtle"
            loading={pushing}
            onClick={() => void start()}
        >
            {m.pushFeatureScripts()}
        </Button>
    );
}
