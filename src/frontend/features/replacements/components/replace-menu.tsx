import { Button, MultiSelect, Select, Text } from "@mantine/core";
import { SwapIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import type {
    InsertableOut,
    LibraryOut
} from "@backend/features/library/contract";
import {
    MAX_REPLACED_PARTS,
    type ReplacementIn
} from "@backend/features/replacements/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useLibraryQuery } from "../../library/queries";
import {
    useReplacementPreviewQuery,
    useReplacePartsMutation
} from "../queries";

/** A library has more parts than a dropdown can draw quickly. */
const OPTION_LIMIT = 100;

interface ReplaceMenuContentProps {
    insertableId: string;
}

export function ReplaceMenuContent(props: ReplaceMenuContentProps): ReactNode {
    const library = useLibraryQuery().data;
    const [insertableIds, setInsertableIds] = useState([props.insertableId]);
    const [replacementId, setReplacementId] = useState<string>();
    const replaceMutation = useReplacePartsMutation();
    const modal = useAppModal();

    const replacement: ReplacementIn | undefined =
        insertableIds.length > 0 && replacementId
            ? { insertableIds, replacementId }
            : undefined;

    const replace = () => {
        if (!replacement) return;
        replaceMutation.mutate(replacement);
        modal.close();
    };

    return (
        <>
            <AppModalBody>
                <MultiSelect
                    label={m.replaceMenuParts()}
                    data={toOptions(
                        library,
                        (part) =>
                            !part.replacedById && part.id !== replacementId
                    )}
                    value={insertableIds}
                    onChange={setInsertableIds}
                    maxValues={MAX_REPLACED_PARTS}
                    limit={OPTION_LIMIT}
                    searchable
                    hidePickedOptions
                    nothingFoundMessage={m.replaceMenuNoMatch()}
                />
                <Select
                    label={m.replaceMenuReplacement()}
                    data={toOptions(
                        library,
                        (part) =>
                            part.isVisible && !insertableIds.includes(part.id)
                    )}
                    value={replacementId ?? null}
                    onChange={(id) => setReplacementId(id ?? undefined)}
                    limit={OPTION_LIMIT}
                    searchable
                    nothingFoundMessage={m.replaceMenuNoMatch()}
                />
                {replacement && (
                    <ReplacementPreview
                        replacement={replacement}
                        name={
                            library?.insertables[replacement.replacementId]
                                ?.name ?? ""
                        }
                    />
                )}
            </AppModalBody>
            <AppModalFooter>
                <Button
                    ml="auto"
                    variant="filled"
                    leftSection={<SwapIcon />}
                    disabled={!replacement}
                    onClick={replace}
                >
                    {m.replaceMenuConfirm()}
                </Button>
            </AppModalFooter>
        </>
    );
}

interface ReplacementPreviewProps {
    replacement: ReplacementIn;
    name: string;
}

/** What happens to everyone's saves, before they move. */
function ReplacementPreview(props: ReplacementPreviewProps): ReactNode {
    const { replacement, name } = props;
    const preview = useReplacementPreviewQuery(replacement);
    if (preview.isError) {
        return (
            <Text size="sm" c={StatusColor.ERROR}>
                {m.replaceMenuPreviewFailed()}
            </Text>
        );
    }
    if (!preview.data) {
        return null;
    }
    const { savedCount, movingCount } = preview.data;
    if (savedCount === 0) {
        return <Text size="sm">{m.replaceMenuNoSaves()}</Text>;
    }
    return (
        <Text size="sm">
            {m.replaceMenuMoving({
                moving: movingCount,
                count: savedCount,
                name
            })}{" "}
            {movingCount < savedCount && m.replaceMenuStaying()}
        </Text>
    );
}

/** The library's parts that qualify, under their groups in the library's order. */
function toOptions(
    library: LibraryOut | undefined,
    qualifies: (part: InsertableOut) => boolean
) {
    return (library?.groupOrder ?? []).flatMap((groupId) => {
        const group = library?.groups[groupId];
        const items = (group?.insertableOrder ?? []).flatMap((id) => {
            const part = library?.insertables[id];
            return part && qualifies(part)
                ? [{ value: part.id, label: part.name }]
                : [];
        });
        return group && items.length > 0 ? [{ group: group.name, items }] : [];
    });
}
