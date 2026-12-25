import { Group, Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { AppLink } from "../../../components/app-link";
import {
    HighlightList,
    HighlightRow
} from "../../../components/highlight-list";
import { PartNumber } from "../../../components/part-number";
import { Section } from "../../../components/section";
import { VendorBadge } from "../../../components/vendor-badge";
import { StatusColor } from "../../../lib/style-constants";
import { BomGroupBy } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import { type BomGroup, type BomPart, countOf } from "../bom-data";
import { RowCount } from "./row-count";

interface PartsViewProps {
    groups: BomGroup<BomPart[]>[];
    groupBy: BomGroupBy;
}

/** What the assembly takes, under what it's grouped by. */
export function PartsView({ groups, groupBy }: PartsViewProps): ReactNode {
    return groups.map((group) => (
        <Section
            key={group.key}
            title={group.name ?? m.bomPartsView()}
            caption={m.bomPartsCaption({ count: countOf(group.items) })}
        >
            <HighlightList>
                {group.items.map((part) => (
                    <PartRow
                        key={part.item.itemKey}
                        part={part}
                        groupBy={groupBy}
                    />
                ))}
            </HighlightList>
        </Section>
    ));
}

interface PartRowProps {
    part: BomPart;
    groupBy: BomGroupBy;
}

/** Leaves out what its group's title already says. */
function PartRow({ part, groupBy }: PartRowProps): ReactNode {
    const { item, count, occurrences } = part;
    const { name, url, partNumber } = item;
    const vendor = groupBy === BomGroupBy.VENDOR ? undefined : item.vendor;
    const material =
        groupBy === BomGroupBy.MATERIAL ? undefined : item.material;

    return (
        <HighlightRow occurrences={occurrences}>
            <Stack gap={0} miw={0}>
                {url && !partNumber ? (
                    <AppLink href={url}>{name}</AppLink>
                ) : (
                    <Text truncate title={name}>
                        {name}
                    </Text>
                )}
                {(vendor ?? partNumber ?? material) && (
                    <Group
                        gap="xs"
                        wrap="nowrap"
                        fz="xs"
                        c={StatusColor.DIMMED}
                    >
                        {vendor && <VendorBadge vendor={vendor} />}
                        {partNumber && (
                            <PartNumber partNumber={partNumber} url={url} />
                        )}
                        {material && (
                            <Text inherit truncate title={material}>
                                {material}
                            </Text>
                        )}
                    </Group>
                )}
            </Stack>
            <RowCount count={count} />
        </HighlightRow>
    );
}
