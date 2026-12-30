import { ReactNode } from "react";
import { Button, Tooltip } from "@mantine/core";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { type InsertableOut } from "@backend/features/library/contract";
import { type PartialSelection } from "@backend/features/configurations/contract";
import { useCadHost } from "../../../lib/cad-host";
import { useIsConnectedToOnshape } from "../../../lib/onshape-params";
import { useAccessData } from "../../auth/access-level";
import { startSignIn } from "../../auth/sign-in";
import { useIsFetchingConfiguration } from "../../insert/queries";
import { type DownloadArgs, useStepExportMutation } from "../queries";
import { m } from "../../../paraglide/messages";

interface DownloadStepButtonProps extends DownloadArgs {
    insertable: InsertableOut;
    selection?: PartialSelection;
    /** Why the part can't be built, which disables the button. */
    refusal?: string;
}

/** Standalone only: inside Onshape or another CAD program the part is inserted instead. */
export function DownloadStepButton(props: DownloadStepButtonProps): ReactNode {
    const { insertable, selection, isSaved, source, fromList, refusal } = props;
    const isConnected = useIsConnectedToOnshape();
    const cadHost = useCadHost();
    const { signedIn, isPending } = useAccessData();
    const exportMutation = useStepExportMutation(insertable, selection, {
        isSaved,
        source,
        fromList
    });
    const isLoadingConfiguration = useIsFetchingConfiguration(
        insertable.id,
        insertable.microversionId
    );

    if (isConnected || cadHost || isPending) {
        return null;
    }

    // Onshape's export runs as the caller; a generated part's file needs nothing of Onshape.
    if (!signedIn && !insertable.isGenerated) {
        return (
            <Button
                variant="filled"
                leftSection={<DownloadSimpleIcon />}
                onClick={startSignIn}
            >
                {m.downloadStepSignIn()}
            </Button>
        );
    }

    return (
        <Tooltip label={refusal} disabled={!refusal}>
            {/* data-disabled, so the reason still shows on hover. */}
            <Button
                variant="filled"
                leftSection={<DownloadSimpleIcon />}
                loading={isLoadingConfiguration || exportMutation.isPending}
                data-disabled={refusal !== undefined || undefined}
                onClick={refusal ? undefined : () => exportMutation.mutate()}
            >
                {m.downloadStepButton()}
            </Button>
        </Tooltip>
    );
}
