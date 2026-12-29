import { Center, Group, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { BrandTile } from "../../../components/app-brand";
import { FontWeight } from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";

import asterMark from "/aster.svg";

const MARK_SCALE = 0.85;

interface AsterBrandProps {
    /** Leaves out the name, where there's no room for it. */
    isMarkOnly?: boolean;
}

/** Aster's flower and its name, which go back to its robots. */
export function AsterBrand(props: AsterBrandProps): ReactNode {
    const { isMarkOnly = false } = props;
    const mark = <BrandTile mark={asterMark} scale={MARK_SCALE} />;
    if (isMarkOnly) {
        return (
            <Center
                renderRoot={(others) => <Link to={ASTER_URL} {...others} />}
            >
                {mark}
            </Center>
        );
    }
    return (
        <Group
            gap="xs"
            c="inherit"
            td="none"
            className={styles.noShrink}
            renderRoot={(others) => <Link to={ASTER_URL} {...others} />}
        >
            {mark}
            <Text fw={FontWeight.BOLD}>{m.asterTitle()}</Text>
        </Group>
    );
}
