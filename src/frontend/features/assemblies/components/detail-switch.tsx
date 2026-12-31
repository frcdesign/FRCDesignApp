import { Input, SegmentedControl } from "@mantine/core";
import type { ReactNode } from "react";
import { m } from "../../../paraglide/messages";
import { DETAILS, type DetailSetting } from "../detail";
import { useDetail } from "../use-detail";

function detailName(detail: DetailSetting): string {
    switch (detail) {
        case "auto":
            return m.assemblyViewerDetailAuto();
        case "low":
            return m.assemblyViewerDetailLow();
        case "medium":
            return m.assemblyViewerDetailMedium();
        case "high":
            return m.assemblyViewerDetailHigh();
    }
}

/** How much of every assembly is drawn. */
export function DetailSwitch(): ReactNode {
    const [detail, setDetail] = useDetail();
    return (
        <Input.Wrapper label={m.assemblyViewerDetail()}>
            <SegmentedControl
                fullWidth
                value={detail}
                onChange={setDetail}
                data={(["auto", ...DETAILS] as const).map((value) => ({
                    value,
                    label: detailName(value)
                }))}
            />
        </Input.Wrapper>
    );
}
