import { AspectRatio } from "@mantine/core";
import { type ReactNode } from "react";

interface LoopingClipProps {
    clip: string;
    /** Shown until the clip loads. */
    still: string;
    /** Its width over its height. */
    ratio: number;
}

/** A short silent clip that goes around on its own. */
export function LoopingClip(props: LoopingClipProps): ReactNode {
    const { clip, still, ratio } = props;
    return (
        <AspectRatio ratio={ratio} bdrs="md" style={{ overflow: "hidden" }}>
            <video src={clip} poster={still} autoPlay loop muted playsInline />
        </AspectRatio>
    );
}
