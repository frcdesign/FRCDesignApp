import { Divider, Indicator, Tooltip, UnstyledButton } from "@mantine/core";
import {
    ChatCircleIcon,
    CubeIcon,
    GearSixIcon,
    type Icon,
    LightbulbIcon,
    SpiralIcon,
    StackSimpleIcon,
    WarningIcon
} from "@phosphor-icons/react";
import { Fragment, type ReactNode } from "react";
import { useIsNarrow } from "../../../lib/layout";
import { type Section, sectionName } from "../section-name";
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
    mechanisms: GearSixIcon,
    rigging: SpiralIcon,
    plates: StackSimpleIcon,
    problems: WarningIcon,
    guidance: LightbulbIcon,
    comments: ChatCircleIcon
};

interface ViewerRailProps {
    /** With a line between each group. */
    groups: RailLink[][];
    section: Section;
    onChange: (section: Section) => void;
}

/** Everything the sidebar can list, as icons beside it, or named above it where it's under the drawing. */
export function ViewerRail(props: ViewerRailProps): ReactNode {
    const { groups, section, onChange } = props;
    const isNarrow = useIsNarrow();
    return (
        <nav className={styles.rail}>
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
                                link={link}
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

interface RailButtonProps {
    link: RailLink;
    isActive: boolean;
    /** Whether its name is under its icon, rather than in a tooltip. */
    isNamed: boolean;
    onClick: () => void;
}

function RailButton(props: RailButtonProps): ReactNode {
    const { link, isActive, isNamed, onClick } = props;
    const { section, count = 0, color, isBusy = false } = link;
    const name = sectionName(section);
    const Icon = ICONS[section];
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
                    <Icon size={22} display="block" />
                </Indicator>
                {isNamed && name}
            </UnstyledButton>
        </Tooltip>
    );
}
