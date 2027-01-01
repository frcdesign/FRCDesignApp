import { Divider, Indicator, Tooltip, UnstyledButton } from "@mantine/core";
import {
    ChatCircleIcon,
    ClockCounterClockwiseIcon,
    CubeFocusIcon,
    CubeIcon,
    EyeIcon,
    type Icon,
    LightbulbIcon,
    StackSimpleIcon,
    WarningIcon
} from "@phosphor-icons/react";
import { Fragment, type ReactNode } from "react";
import { useIsNarrow } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";
import { type Section, sectionName, shortSectionName } from "../section-name";
import styles from "./viewer-rail.module.css";

export interface RailLink {
    section: Section;
    count?: number;
    color?: string;
    /** Whether what it counts is still being found. */
    isBusy?: boolean;
}

const ICONS: Record<Section, Icon> = {
    instances: CubeIcon,
    views: EyeIcon,
    plates: StackSimpleIcon,
    problems: WarningIcon,
    guidance: LightbulbIcon,
    comments: ChatCircleIcon,
    history: ClockCounterClockwiseIcon
};

interface ViewerRailProps {
    /** With a line between each group. */
    groups: RailLink[][];
    /** None while a phone shows the drawing. */
    section: Section | undefined;
    onChange: (section: Section) => void;
    /** Back to the drawing, on a phone, where a list is over it. */
    onDrawing?: () => void;
}

/** Everything the sidebar can list, as icons beside it, or named along the bottom of a phone held upright. */
export function ViewerRail(props: ViewerRailProps): ReactNode {
    const { groups, section, onChange, onDrawing } = props;
    const isNarrow = useIsNarrow();
    return (
        <nav className={styles.rail}>
            {onDrawing && (
                <RailButton
                    icon={CubeFocusIcon}
                    name={m.assemblyViewerModel()}
                    isActive={section === undefined}
                    isNamed={isNarrow}
                    onClick={onDrawing}
                />
            )}
            {groups
                .filter((links) => links.length > 0)
                .map((links, i) => (
                    <Fragment key={links[0].section}>
                        {i > 0 && (
                            <Divider
                                className={styles.divider}
                                orientation={
                                    isNarrow ? "vertical" : "horizontal"
                                }
                            />
                        )}
                        {links.map((link) => (
                            <RailButton
                                key={link.section}
                                {...link}
                                icon={ICONS[link.section]}
                                name={
                                    isNarrow
                                        ? shortSectionName(link.section)
                                        : sectionName(link.section)
                                }
                                isActive={link.section === section}
                                isNamed={isNarrow}
                                onClick={() => onChange(link.section)}
                            />
                        ))}
                    </Fragment>
                ))}
        </nav>
    );
}

interface RailButtonProps extends Omit<RailLink, "section"> {
    icon: Icon;
    name: string;
    isActive: boolean;
    /** Whether its name is under its icon, rather than in a tooltip. */
    isNamed: boolean;
    onClick: () => void;
}

function RailButton(props: RailButtonProps): ReactNode {
    const { icon: LinkIcon, name, isActive, isNamed, onClick } = props;
    const { count = 0, color, isBusy = false } = props;
    return (
        <Tooltip label={name} position="right" disabled={isNamed}>
            <UnstyledButton
                className={styles.link}
                data-active={isActive || undefined}
                aria-label={name}
                onClick={onClick}
            >
                <Indicator
                    label={isBusy ? undefined : count}
                    processing={isBusy}
                    disabled={!isBusy && count === 0}
                    color={color}
                    size={isBusy ? 8 : 16}
                    offset={2}
                >
                    <LinkIcon size={22} display="block" />
                </Indicator>
                {isNamed && name}
            </UnstyledButton>
        </Tooltip>
    );
}
