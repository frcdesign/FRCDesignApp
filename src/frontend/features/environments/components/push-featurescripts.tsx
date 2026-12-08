import { List, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
    type PushBuild,
    PushBuildState,
    type PushConflict,
    type PushResult,
    type PushTarget
} from "@backend/features/featurescript-push/contract";
import { ApiErrorKind } from "@backend/lib/api-error";
import { AppError } from "../../../lib/errors";
import { startSignIn } from "../../auth/sign-in";
import { openTestingSettings } from "../../settings/open-settings-menu";
import {
    showErrorToast,
    showLoadingToast,
    showSuccessToast
} from "../../../lib/notifications";
import { m } from "../../../paraglide/messages";
import {
    getPushBuild,
    getPushTarget,
    pushFeatureScripts
} from "../picker-queries";

/** How often a push's build is asked after: it takes a few calls per studio. */
const BUILD_POLL_MS = 3000;

function describeConflict({ path, lastPushedFrom }: PushConflict): string {
    return lastPushedFrom === undefined
        ? m.pushFeatureScriptsEditedInOnshape({ path })
        : m.pushFeatureScriptsPushedFromBranch({
              path,
              branch: lastPushedFrom
          });
}

function report(result: PushResult): void {
    notifications.show({
        message: m.pushFeatureScriptsDone({
            created: result.created.length,
            updated: result.updated.length
        })
    });
    if (result.building) void follow(result.building);
}

/** Shows the build until it's placed or fails. */
async function follow(build: PushBuild): Promise<void> {
    const toast = `push-build-${build.id}`;
    showLoadingToast(
        build.partSets.length
            ? m.pushFeatureScriptsBuilding({ count: build.partSets.length })
            : m.pushFeatureScriptsRecording(),
        toast
    );
    for (;;) {
        await new Promise((resolve) => setTimeout(resolve, BUILD_POLL_MS));
        try {
            const status = await getPushBuild(build.id);
            if (status.state === PushBuildState.RUNNING) continue;
            if (status.state === PushBuildState.COMPLETE) {
                showSuccessToast(m.pushFeatureScriptsBuilt(), toast);
            } else {
                showErrorToast(
                    m.pushFeatureScriptsBuildFailed({
                        error: status.error ?? ""
                    }),
                    toast,
                    { autoClose: false }
                );
            }
            return;
        } catch (error) {
            console.error("Failed to read the push's build", error);
        }
    }
}

async function push(overwrite: string[]): Promise<void> {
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
    }
}

async function readTarget(): Promise<PushTarget | undefined> {
    try {
        return await getPushTarget();
    } catch (error) {
        if (
            error instanceof AppError &&
            error.body.kind === ApiErrorKind.SIGN_IN_REQUIRED
        ) {
            modals.openConfirmModal({
                title: m.pushFeatureScriptsSignInTitle(),
                children: (
                    <Text size="sm">
                        {m.pushFeatureScriptsSignInDescription()}
                    </Text>
                ),
                labels: {
                    confirm: m.pushFeatureScriptsSignIn(),
                    cancel: m.pushFeatureScriptsCancel()
                },
                onConfirm: startSignIn
            });
        } else {
            showErrorToast(m.pushFeatureScriptsFailed());
            console.error("Push FeatureScripts failed", error);
        }
        return undefined;
    }
}

/**
 * A pull request's Preview: writes its FeatureScripts to the user's
 * FeatureScript document, asking before overwriting a studio changed elsewhere.
 * Testing, in the settings, sets the document.
 */
export async function startPushFeatureScripts(): Promise<void> {
    const target = await readTarget();
    if (target === undefined) return;
    if (target.canEdit) {
        await push([]);
        return;
    }
    const chosen = target.documentId !== undefined;
    modals.openConfirmModal({
        title: chosen
            ? m.pushFeatureScriptsNoAccessTitle()
            : m.pushFeatureScriptsNoDocumentTitle(),
        children: (
            <Text size="sm">
                {chosen
                    ? m.pushFeatureScriptsNoAccessDescription()
                    : m.pushFeatureScriptsNoDocumentDescription()}
            </Text>
        ),
        labels: {
            confirm: m.pushFeatureScriptsOpenSettings(),
            cancel: m.pushFeatureScriptsCancel()
        },
        onConfirm: openTestingSettings
    });
}
