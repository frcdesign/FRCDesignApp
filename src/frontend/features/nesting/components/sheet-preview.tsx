import { Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { type ExportData, type PlacedPart, type Point } from "nest-pack";
import { m } from "../../../paraglide/messages";
import styles from "./sheet-preview.module.css";

interface SheetPreviewProps {
    data: ExportData;
    placed: PlacedPart[];
    sheets: number;
}

const n = (value: number) => +value.toFixed(2);

/** A loop as an SVG path, y flipped; flipping keeps a positive bulge counterclockwise on screen, SVG's sweep 0. */
function ringPath(loop: Point[], height: number): string {
    const y = (value: number) => n(height - value);
    const first = loop[0];
    const pieces = loop.map((p, i) => {
        const q = loop[(i + 1) % loop.length];
        if (!p.b) {
            return `L${n(q.x)} ${y(q.y)}`;
        }
        const r =
            Math.hypot(q.x - p.x, q.y - p.y) /
            (2 * Math.abs(Math.sin(2 * Math.atan(p.b))));
        const large = Math.abs(p.b) > 1 ? 1 : 0;
        const sweep = p.b < 0 ? 1 : 0;
        return `A${n(r)} ${n(r)} 0 ${large} ${sweep} ${n(q.x)} ${y(q.y)}`;
    });
    return `M${n(first.x)} ${y(first.y)}${pieces.join("")}Z`;
}

/** Each sheet with the parts placed on it, as nest-pack's checker placed them. */
export function SheetPreview({
    data,
    placed,
    sheets
}: SheetPreviewProps): ReactNode {
    const { width, height, margin } = data.settings.sheet;
    const count = Math.max(sheets, ...placed.map((p) => p.sheet + 1));
    return (
        <Stack gap="sm">
            {Array.from({ length: count }, (_, sheet) => (
                <Stack gap={4} key={sheet}>
                    <Text size="sm" c="dimmed">
                        {m.nestingSheetName({ number: sheet + 1 })}
                    </Text>
                    <svg
                        role="img"
                        aria-label={m.nestingSheetName({ number: sheet + 1 })}
                        className={styles.sheet}
                        viewBox={`0 0 ${width} ${height}`}
                    >
                        <rect
                            className={styles.sheetFill}
                            width={width}
                            height={height}
                        />
                        <rect
                            className={styles.margin}
                            x={margin}
                            y={margin}
                            width={width - 2 * margin}
                            height={height - 2 * margin}
                        />
                        {placed
                            .filter((p) => p.sheet === sheet)
                            .map((p) => (
                                <path
                                    key={`${p.id}/${p.copy}`}
                                    className={styles.part}
                                    d={[p.outline, ...p.holes]
                                        .map((loop) => ringPath(loop, height))
                                        .join("")}
                                >
                                    <title>{p.id}</title>
                                </path>
                            ))}
                    </svg>
                </Stack>
            ))}
        </Stack>
    );
}
