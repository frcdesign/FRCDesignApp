import { Button } from "@mantine/core";
import { PaperPlaneTiltIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { type ReactNode } from "react";
import { type CadLaunch } from "../../../lib/cad-host";
import { handleAppError } from "../../../lib/errors";
import {
    showErrorToast,
    showLoadingToast,
    showSuccessToast
} from "../../../lib/notifications";
import { m } from "../../../paraglide/messages";
import { canExport, exportFromCad, openUrlFromCad } from "../bridge";
import { getCadName } from "../names";
import { fixable } from "../queries";
import { sendRobot } from "../transfer";

const TOAST_ID = "send-to-aster";

interface SendToAsterButtonProps {
    launch: CadLaunch;
}

/** Sends what's open to Aster, which opens in the person's own browser, where they're signed in. */
export function SendToAsterButton(props: SendToAsterButtonProps): ReactNode {
    const { host, version } = props.launch;
    const program = getCadName(host);
    const mutation = useMutation({
        mutationFn: async () => {
            showLoadingToast(m.cadExporting({ program }), TOAST_ID);
            const id = crypto.randomUUID();
            const url = new URL("/aster", window.location.origin);
            url.searchParams.set("transfer", id);
            const file = await exportFromCad(host, url.href);
            showLoadingToast(m.cadFinishInBrowser(), TOAST_ID);
            await sendRobot(id, file);
        },
        onSuccess: () => showSuccessToast(m.cadSentToAster(), TOAST_ID),
        onError: (error) => {
            const message = fixable(error, host);
            if (message === undefined) {
                handleAppError(error, m.cadSendFailed(), TOAST_ID);
                return;
            }
            showErrorToast(message, TOAST_ID);
        }
    });

    const send = () => {
        if (canExport(version)) {
            mutation.mutate();
            return;
        }
        showErrorToast(m.cadUpdateAddIn(), TOAST_ID);
        openUrlFromCad(host, `/${host}`);
    };

    return (
        <Button
            size="compact-sm"
            variant="light"
            leftSection={<PaperPlaneTiltIcon />}
            loading={mutation.isPending}
            onClick={send}
        >
            {m.cadSendToAster()}
        </Button>
    );
}
