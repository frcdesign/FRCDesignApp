/** Separate from the other modals, one of which opens this. */
import { PencilSimpleIcon } from "@phosphor-icons/react";
import type { DesignRecord } from "@backend/features/aster/records-contract";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { RecordForm } from "./components/record-form";
import { MODAL_SIZE } from "./open-upload-key";

export function openRecordForm(
    designId: string,
    link: string | undefined,
    record?: DesignRecord
): void {
    openAppModal({
        title: (
            <AppTitle
                title={record ? m.asterRecordEdit() : m.asterPastRobot()}
                icon={<PencilSimpleIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <RecordForm designId={designId} link={link} record={record} />
    });
}
