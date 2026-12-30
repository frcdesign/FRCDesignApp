/** Separate from the other modals, one of which opens these. */
import { LightbulbIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import type { DesignDocument } from "@backend/features/aster/contract";
import type {
    DesignRecord,
    ProvenMethod
} from "@backend/features/aster/methods-contract";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { MethodForm } from "./components/method-form";
import { RecordForm } from "./components/record-form";
import { MODAL_SIZE } from "./open-upload-key";

export function openMethodForm(
    designId: string,
    record: DesignRecord,
    documents: DesignDocument[],
    method?: ProvenMethod
): void {
    openAppModal({
        title: (
            <AppTitle
                title={method ? m.asterMethodEdit() : m.asterMethodAdd()}
                icon={<LightbulbIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: (
            <MethodForm
                designId={designId}
                record={record}
                documents={documents}
                method={method}
            />
        )
    });
}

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
