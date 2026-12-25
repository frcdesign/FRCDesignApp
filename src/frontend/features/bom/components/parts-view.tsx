import { Group, Table, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { type BomItem } from "@backend/features/bom/contract";
import { AppLink } from "../../../components/app-link";
import { PartNumber } from "../../../components/part-number";
import { VendorBadge } from "../../../components/vendor-badge";
import { StatusColor } from "../../../lib/style-constants";
import { BomGroupBy } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import { type BomGroup, type BomPart, countOf } from "../bom-data";
import { BomTable, type BomTableColumn, GroupRow, PartRow } from "./bom-table";

interface PartsViewProps {
    groups: BomGroup<BomPart[]>[];
    groupBy: BomGroupBy;
    /** What an item is made from, once it's measured. */
    stockOf: (item: BomItem) => string | undefined;
}

/** What the assembly takes, under what it's grouped by. */
export function PartsView(props: PartsViewProps): ReactNode {
    const { groups, groupBy, stockOf } = props;
    const withMaterial = groupBy !== BomGroupBy.MATERIAL;
    const columns: BomTableColumn[] = [
        { label: m.bomColumnPart() },
        ...(withMaterial
            ? [{ label: m.bomColumnMaterial(), width: "38%" }]
            : [])
    ];

    return (
        <BomTable columns={columns}>
            {groups.flatMap(({ key, name, detail, items }) => [
                name !== undefined && (
                    <GroupRow
                        key={key}
                        title={name}
                        detail={detail}
                        count={countOf(items)}
                        span={columns.length}
                    />
                ),
                ...items.map(({ item, count, occurrences }) => (
                    <PartRow
                        key={`${key}|${item.itemKey}`}
                        count={count}
                        occurrences={occurrences}
                    >
                        <Table.Td>
                            <PartName
                                item={item}
                                withVendor={groupBy !== BomGroupBy.VENDOR}
                            />
                        </Table.Td>
                        {withMaterial && (
                            <Table.Td>
                                <PartMaterial
                                    stock={stockOf(item)}
                                    material={item.material}
                                />
                            </Table.Td>
                        )}
                    </PartRow>
                ))
            ])}
        </BomTable>
    );
}

interface PartNameProps {
    item: BomItem;
    /** Unless its group says it. */
    withVendor: boolean;
}

function PartName({ item, withVendor }: PartNameProps): ReactNode {
    const { name, url, partNumber } = item;
    const vendor = withVendor ? item.vendor : undefined;
    return (
        <>
            {url && !partNumber ? (
                <AppLink href={url} inherit>
                    {name}
                </AppLink>
            ) : (
                <Text inherit>{name}</Text>
            )}
            {(vendor ?? partNumber) && (
                <Group gap="xs" fz="xs" c={StatusColor.DIMMED}>
                    {vendor && <VendorBadge vendor={vendor} />}
                    {partNumber && (
                        <PartNumber partNumber={partNumber} url={url} />
                    )}
                </Group>
            )}
        </>
    );
}

interface PartMaterialProps {
    stock: string | undefined;
    material: string | undefined;
}

function PartMaterial({ stock, material }: PartMaterialProps): ReactNode {
    return stock ? (
        <>
            <Text inherit>{stock}</Text>
            <Text size="xs" c={StatusColor.DIMMED}>
                {material}
            </Text>
        </>
    ) : (
        <Text inherit>{material}</Text>
    );
}
