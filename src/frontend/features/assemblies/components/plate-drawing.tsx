import { ActionIcon } from "@mantine/core";
import {
    CornersOutIcon,
    type Icon,
    MagnifyingGlassMinusIcon,
    MagnifyingGlassPlusIcon
} from "@phosphor-icons/react";
import { type ReactNode, type Ref, useEffect, useMemo, useRef } from "react";
import { useMergedRef } from "@mantine/hooks";
import type { TaggedGeometry } from "../../../../../skill/src/assembly/comment.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Packs, Shown } from "../assembly-stage";
import { lookAtPlate, turnIn } from "../plate-look";
import type { ReviewedPlate } from "../use-plate-review";
import { useMouseControls } from "../use-mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import styles from "./plate-review.module.css";

const NONE: ReadonlySet<string> = new Set();
const NO_GUIDES = { hasOrigin: false, hasLimits: false };
/** Mantine's gray 6. */
const PLATE_COLOR = "#868e96";
const ZOOM_STEP = 1.6;
const ignore = () => undefined;
const NO_PINS: never[] = [];

interface PlateDrawingProps {
    ref: Ref<CanvasHandle>;
    scene: AssemblyScene;
    packs?: Packs;
    reviewed: ReviewedPlate;
    pose: string;
    tagged: TaggedGeometry[];
    /** Absent where comments can't be kept. */
    onTag?: (tag: TaggedGeometry) => void;
}

/** One plate square on, over the robot it's on. */
export function PlateDrawing(props: PlateDrawingProps): ReactNode {
    const { ref, scene, packs, reviewed, pose, tagged, onTag } = props;
    const { plate, part } = reviewed;
    const { id } = part;
    const canTag = onTag !== undefined;
    const [mouse] = useMouseControls();
    const canvasRef = useRef<CanvasHandle>(null);
    const mergedRef = useMergedRef(ref, canvasRef);
    /** The plate where it is on the robot, with nothing else. */
    const alone = useMemo(
        (): AssemblyScene => ({
            name: scene.name,
            units: scene.units,
            poses: [pose],
            models: [plate.model],
            parts: [{ ...part, model: 0, place: undefined }],
            assemblies: [],
            folders: []
        }),
        [scene, pose, plate, part]
    );
    const shown = useMemo(
        (): Shown => ({
            pose,
            selected: NONE,
            hidden: NONE,
            isGhosted: false,
            isFixed: true,
            isFlat: true,
            // Bare metal whites out when it's looked at square on
            tints: new Map([[id, { color: PLATE_COLOR, isFaint: false }]]),
            isTagging: canTag
        }),
        [id, pose, canTag]
    );
    const fit = () =>
        canvasRef.current?.fit(
            undefined,
            lookAtPlate(plate.shape.normal, turnIn(part, pose))
        );
    useEffect(() => {
        fit();
        // A new version of the robot isn't a reason to look again
        // eslint-disable-next-line react-x/exhaustive-deps, react-hooks/exhaustive-deps
    }, [id]);
    return (
        <div
            className={styles.drawing}
            // Turning the plate leaves the comment ready to be typed in
            onMouseDown={(event) => event.preventDefault()}
        >
            <AssemblyCanvas
                ref={mergedRef}
                scene={alone}
                packs={packs}
                shown={shown}
                mouse={mouse}
                guides={NO_GUIDES}
                pins={NO_PINS}
                tags={tagged}
                onTag={onTag}
                onPick={ignore}
                onDoubleTap={ignore}
                onMenu={ignore}
                onMove={ignore}
            />
            <ActionIcon.Group className={styles.zoom}>
                <PlateButton
                    icon={MagnifyingGlassMinusIcon}
                    label={m.plateReviewZoomOut()}
                    onClick={() => canvasRef.current?.zoomBy(1 / ZOOM_STEP)}
                />
                <PlateButton
                    icon={MagnifyingGlassPlusIcon}
                    label={m.plateReviewZoomIn()}
                    onClick={() => canvasRef.current?.zoomBy(ZOOM_STEP)}
                />
                <PlateButton
                    icon={CornersOutIcon}
                    label={m.assemblyViewerFit()}
                    onClick={fit}
                />
            </ActionIcon.Group>
        </div>
    );
}

interface PlateButtonProps {
    icon: Icon;
    label: string;
    onClick: () => void;
}

function PlateButton(props: PlateButtonProps): ReactNode {
    const { icon: ButtonIcon, label, onClick } = props;
    return (
        <ActionIcon variant="default" size="lg" title={label} onClick={onClick}>
            <ButtonIcon size={IconSize.MEDIUM} />
        </ActionIcon>
    );
}
