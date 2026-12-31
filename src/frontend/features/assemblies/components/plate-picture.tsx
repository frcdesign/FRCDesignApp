import { useComputedColorScheme, useMantineTheme } from "@mantine/core";
import { type ReactNode, useEffect, useRef } from "react";
import type { ScenePart } from "../../../../../skill/src/assembly/scene.ts";
import type { Packs } from "../assembly-stage";
import { drawPlate, lookAtPlate, turnIn } from "../plate-look";
import type { Plate } from "../plates";
import styles from "./plate-review.module.css";

/** Sharp on most screens at the size a card shows it. */
const WIDTH = 480;
const HEIGHT = 320;

interface PlatePictureProps {
    plate: Plate;
    /** The copy it's drawn as. */
    part: ScenePart;
    pose: string;
    packs?: Packs;
}

/** A plate seen square on, once its mesh has come. */
export function PlatePicture(props: PlatePictureProps): ReactNode {
    const { plate, part, pose, packs } = props;
    const { colors } = useMantineTheme();
    const isDark = useComputedColorScheme("light") === "dark";
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { model, shape } = plate;
    const { normal } = shape;
    const { packed } = model;
    const mesh = model.mesh ?? (packed && packs?.[packed[0]]?.[packed[1]]);
    useEffect(() => {
        if (!mesh || !canvasRef.current) return;
        const turn = turnIn(part, pose);
        drawPlate(canvasRef.current, mesh, turn, lookAtPlate(normal, turn), {
            face: isDark ? colors.dark[2] : colors.gray[4],
            edge: isDark ? colors.dark[9] : colors.gray[8]
        });
    }, [mesh, part, pose, normal, colors, isDark]);
    return (
        <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            className={styles.picture}
        />
    );
}
