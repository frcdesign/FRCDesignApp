import type { ReactNode } from "react";
import type { Mark } from "../../../../../skill/src/assembly/article-marks.ts";
import { IconSize } from "../../../lib/style-constants";
import { MARK_LOOK } from "../mark-look";

interface MarkIconProps {
    mark: Mark;
}

export function MarkIcon(props: MarkIconProps): ReactNode {
    const { icon: Icon, color } = MARK_LOOK[props.mark];
    return (
        <Icon
            size={IconSize.SMALL}
            weight="fill"
            color={`var(--mantine-color-${color}-6)`}
        />
    );
}
