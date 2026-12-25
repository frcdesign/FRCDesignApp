import { Text } from "@mantine/core";
import { type ReactNode } from "react";
import styles from "../../../lib/styles.module.css";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface RowCountProps {
    count: number;
}

export function RowCount({ count }: RowCountProps): ReactNode {
    return (
        <Text c={StatusColor.DIMMED} className={styles.noShrink}>
            {m.bomQuantity({ count })}
        </Text>
    );
}
