import {
    type Icon,
    IconBase,
    type IconProps,
    type IconWeight
} from "@phosphor-icons/react";
import type { ReactElement, ReactNode, Ref } from "react";

/** A ring around the back, its head coming round the front. */
const RING = "M173.6,155.1A104,48,0,1,0,118.9,159.8";
const HEAD = "M76,117.9L118.9,159.8L72.8,198.1";

function ring(strokeWidth: number): ReactElement {
    return (
        <g
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d={RING} />
            <path d={HEAD} />
        </g>
    );
}

// Phosphor's stroke widths, out of its 256 grid.
const WEIGHTS = new Map<IconWeight, ReactElement>([
    ["thin", ring(8)],
    ["light", ring(12)],
    ["regular", ring(16)],
    ["bold", ring(24)],
    ["fill", ring(24)],
    ["duotone", ring(16)]
]);

interface Rotate3dProps extends IconProps {
    ref?: Ref<SVGSVGElement>;
}

function Rotate3d(props: Rotate3dProps): ReactNode {
    return <IconBase {...props} weights={WEIGHTS} />;
}

/**
 * Turning in three dimensions, drawn as Phosphor draws, which has no such
 * icon. Typed as Phosphor's own: React 19 passes `ref` as a prop, where
 * Phosphor's type still names `forwardRef`.
 */
export const Rotate3dIcon = Rotate3d as Icon;
