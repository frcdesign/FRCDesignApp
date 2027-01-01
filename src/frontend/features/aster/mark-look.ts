import {
    CheckCircleIcon,
    type Icon,
    WarningIcon,
    WarningOctagonIcon
} from "@phosphor-icons/react";
import type { Mark } from "../../../../skill/src/assembly/article-marks.ts";
import { StatusColor } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";

/** Each has a shape of its own, so that none is told by color alone. */
export const MARK_LOOK: Record<Mark, { icon: Icon; color: StatusColor }> = {
    green: { icon: CheckCircleIcon, color: StatusColor.SUCCESS },
    yellow: { icon: WarningIcon, color: StatusColor.WARNING },
    red: { icon: WarningOctagonIcon, color: StatusColor.ERROR }
};

export function markName(mark: Mark): string {
    switch (mark) {
        case "green":
            return m.asterMarkGreen();
        case "yellow":
            return m.asterMarkYellow();
        case "red":
            return m.asterMarkRed();
    }
}

export function markHelp(mark: Mark): string {
    switch (mark) {
        case "green":
            return m.asterMarkGreenHelp();
        case "yellow":
            return m.asterMarkYellowHelp();
        case "red":
            return m.asterMarkRedHelp();
    }
}
