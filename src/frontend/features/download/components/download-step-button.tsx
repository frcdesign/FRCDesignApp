import { ReactNode } from "react";
import { Button } from "@mantine/core";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { type InsertableOut } from "@backend/features/library/contract";
import { type PartialSelection } from "@backend/features/configurations/contract";
import { useIsConnectedToOnshape } from "../../../lib/onshape-params";
import { useAccessData } from "../../auth/access-level";
import { startSignIn } from "../../auth/sign-in";
import { useIsFetchingConfiguration } from "../../insert/queries";
import { type DownloadArgs, useStepExportMutation } from "../queries";
import { m } from "../../../paraglide/messages";

interface DownloadStepButtonProps extends DownloadArgs {
    insertable: InsertableOut;
    selection?: PartialSelection;
}

/** Standalone only: inside Onshape the part is inserted, and Onshape exports it. */
export function DownloadStepButton(props: DownloadStepButtonProps): ReactNode {
    const { insertable, selection, isSaved, source, fromList } = props;
    const isConnected = useIsConnectedToOnshape();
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

    if (isConnected || isPending) {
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
        <Button
            variant="filled"
            leftSection={<DownloadSimpleIcon />}
            loading={isLoadingConfiguration || exportMutation.isPending}
            onClick={() => exportMutation.mutate()}
        >
            {m.downloadStepButton()}
        </Button>
    );
}
