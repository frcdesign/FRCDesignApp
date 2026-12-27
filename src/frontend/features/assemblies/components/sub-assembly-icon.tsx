import type { IconProps } from "@phosphor-icons/react";
import type { ReactNode } from "react";

/** One cube's middle, on a grid of 256. */
const CUBES = [
    [128, 70],
    [74, 164],
    [182, 164]
];

/** Three cubes together, as CAD programs mark an assembly inside another. Phosphor has none. */
export function SubAssemblyIcon(props: IconProps): ReactNode {
    const { size, className } = props;
    return (
        <svg
            viewBox="0 0 256 256"
            width={size}
            height={size}
            className={className}
            fill="none"
            stroke="currentColor"
            strokeWidth={16}
            strokeLinejoin="round"
        >
            {CUBES.map(([x, y]) => (
                <path
                    key={x}
                    d={`M${x} ${y - 54}l47 27v54l-47 27l-47 -27v-54z m-47 27l47 27l47 -27m-47 27v54`}
                />
            ))}
        </svg>
    );
}
