import type { Icon, IconProps } from "@phosphor-icons/react";

/** ConfigLib's logo, shaped as a Phosphor icon so it sits wherever one does; it keeps its own colors. */
export const ConfigLibLogo = (({
    size = "1em",
    className,
    style,
    ref
}: IconProps) => (
    <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 2000 2000"
        width={size}
        height={size}
        className={className}
        style={style}
        strokeWidth="10"
        strokeLinejoin="round"
    >
        <path
            fill="#ffb600"
            stroke="#ffb600"
            d="M1000 79 1798 540 1502 711 1000 424Z"
        />
        <path
            fill="#fea100"
            stroke="#fea100"
            d="M1000 79V424L499 711V1287L202 1460V540Z"
        />
        <path
            fill="#ff9500"
            stroke="#ff9500"
            d="M202 1460 499 1287 1000 1577V1921Z"
        />
        <path
            fill="#e68f00"
            stroke="#e68f00"
            d="M1000 1577 1502 1288 1798 1460 1000 1921Z"
        />
        <path
            fill="#ffb600"
            stroke="#ffb600"
            d="M1020 639 1332 818 1020 998 708 818Z"
        />
        <path
            fill="#fea100"
            stroke="#fea100"
            d="M708 818 1020 998V1361L708 1181Z"
        />
        <path
            fill="#e68f00"
            stroke="#e68f00"
            d="M1332 818V1181L1020 1361V998Z"
        />
    </svg>
)) as Icon;
