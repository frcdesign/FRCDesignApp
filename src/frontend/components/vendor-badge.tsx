import { Badge } from "@mantine/core";
import type { ReactNode } from "react";
import {
    getVendorName,
    parseVendor,
    vendorLabel
} from "@backend/features/library/vendors";
import { StatusColor } from "../lib/style-constants";

interface VendorBadgeProps {
    /** A vendor's code or name; one the app doesn't know shows as it is. */
    vendor: string;
}

/** How every part's vendor is tagged: its code, with its name on hover. */
export function VendorBadge(props: VendorBadgeProps): ReactNode {
    const { vendor } = props;
    const known = parseVendor(vendor);
    return (
        <Badge
            color={StatusColor.INFO}
            title={known ? getVendorName(known) : vendor}
            // Its label ellipsizes, which otherwise lets a narrow grid squeeze its column.
            miw="max-content"
        >
            {vendorLabel(vendor)}
        </Badge>
    );
}
