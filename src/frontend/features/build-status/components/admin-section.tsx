import {
    Button,
    Group,
    Select,
    Stack,
    Text,
    useHoverCardContext
} from "@mantine/core";
import { SwapIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { ReactNode } from "react";
import {
    GroupBuildStatus,
    InsertableBuildStatus
} from "@backend/features/build-checker/contract";
import type { Vendor } from "@backend/features/library/vendors";
import { VendorBadge } from "../../../components/vendor-badge";
import { useSearchesSelects } from "../../../lib/layout";
import { StatusColor } from "../../../lib/style-constants";
import {
    getFeatureScriptsQuery,
    getFeatureScriptsVersionQuery
} from "../../featurescripts/queries";
import {
    useSetSuggestedFeatureScriptMutation,
    useSetVisibilityMutation,
    useToggleInsertAndFastenMutation,
    useToggleShowFoldersMutation,
    useToggleSortOrderMutation
} from "../queries";
import { useLibraryQuery } from "../../library/queries";
import { openReplaceMenu } from "../../replacements/open-replace-menu";
import { SwitchRow } from "./sections";
import { HoverBubbleRow } from "../../../components/app-hover-bubble";
import { m } from "../../../paraglide/messages";

interface InsertableSettingsProps {
    insertableId: string;
    status: InsertableBuildStatus;
}

/** How an insertable is offered and inserted, and what its load found. */
export function InsertableSettings(props: InsertableSettingsProps): ReactNode {
    const { insertableId, status } = props;
    return (
        <Stack gap="sm">
            {/* A FeatureScript part can be shown, as after a replacement, but not hidden */}
            {!(status.isGenerated && status.isVisible) && (
                <VisibilitySwitch
                    insertableId={insertableId}
                    isVisible={status.isVisible}
                />
            )}
            {/* A FeatureScript part always fastens */}
            {!status.isGenerated && (
                <FastenSwitch insertableId={insertableId} status={status} />
            )}
            {!status.isGenerated && (
                <SuggestedFeatureScriptSelect
                    insertableId={insertableId}
                    value={status.suggestedFeatureScriptId}
                />
            )}
            <ReplacementRow
                insertableId={insertableId}
                replacedById={status.replacedById}
            />
            <HoverBubbleRow label={m.adminCardVendors()}>
                <VendorBadges vendors={status.vendors} />
            </HoverBubbleRow>
        </Stack>
    );
}

interface VisibilitySwitchProps {
    insertableId: string;
    isVisible: boolean;
}

function VisibilitySwitch(props: VisibilitySwitchProps): ReactNode {
    const { insertableId, isVisible } = props;
    const mutation = useSetVisibilityMutation([insertableId]);
    return (
        <SwitchRow
            label={m.adminCardVisibleToUsers()}
            checked={isVisible}
            onToggle={() => mutation.mutate(!isVisible)}
        />
    );
}

interface FastenSwitchProps {
    insertableId: string;
    status: InsertableBuildStatus;
}

/** On wherever a load finds a connector, so the switch only turns it off or back on. */
function FastenSwitch(props: FastenSwitchProps): ReactNode {
    const { insertableId, status } = props;
    const mutation = useToggleInsertAndFastenMutation(insertableId);
    const noConnector = !status.supportsFasten && !status.fastenDisabled;
    return (
        <SwitchRow
            label={m.adminCardInsertAndFasten()}
            description={noConnector ? m.adminCardNoMateConnector() : undefined}
            checked={status.supportsFasten}
            disabled={mutation.isPending || noConnector}
            onToggle={() => mutation.mutate(!status.supportsFasten)}
        />
    );
}

interface SuggestedFeatureScriptSelectProps {
    insertableId: string;
    value: string | undefined;
}

function SuggestedFeatureScriptSelect(
    props: SuggestedFeatureScriptSelectProps
): ReactNode {
    const { insertableId, value } = props;
    const mutation = useSetSuggestedFeatureScriptMutation(insertableId);
    const searchable = useSearchesSelects();
    const version = useQuery(getFeatureScriptsVersionQuery());
    const features = useQuery({
        ...getFeatureScriptsQuery(version.data ?? 0),
        enabled: version.data !== undefined
    });
    return (
        <HoverBubbleRow label={m.adminCardSuggestedFeatureScript()}>
            <Select
                w={180}
                placeholder={m.adminCardSuggestedFeatureScriptNone()}
                data={(features.data?.features ?? []).map((feature) => ({
                    value: feature.id,
                    label: feature.name
                }))}
                value={value ?? null}
                clearable
                searchable={searchable}
                checkIconPosition="right"
                comboboxProps={{ withinPortal: false }}
                disabled={mutation.isPending}
                onChange={(id) => mutation.mutate(id ?? undefined)}
            />
        </HoverBubbleRow>
    );
}

interface ReplacementRowProps {
    insertableId: string;
    replacedById: string | undefined;
}

/** Showing the part again undoes a replacement, so a replaced one only says by what. */
function ReplacementRow(props: ReplacementRowProps): ReactNode {
    const { insertableId, replacedById } = props;
    const library = useLibraryQuery().data;
    const card = useHoverCardContext();
    if (replacedById) {
        return (
            <HoverBubbleRow label={m.adminCardReplacedBy()}>
                <Text>{library?.insertables[replacedById]?.name}</Text>
            </HoverBubbleRow>
        );
    }
    return (
        <HoverBubbleRow label={m.adminCardReplacement()}>
            <Button
                size="xs"
                leftSection={<SwapIcon />}
                onClick={() => {
                    // The card would sit over the menu.
                    card.closeDropdown();
                    openReplaceMenu(insertableId);
                }}
            >
                {m.adminCardReplaceWith()}
            </Button>
        </HoverBubbleRow>
    );
}

interface VendorBadgesProps {
    vendors: Vendor[];
}

function VendorBadges(props: VendorBadgesProps): ReactNode {
    const { vendors } = props;
    if (vendors.length === 0) {
        return <Text c={StatusColor.DIMMED}>{m.adminCardNoVendors()}</Text>;
    }
    return (
        <Group gap={4} wrap="wrap" justify="flex-end">
            {vendors.map((vendor) => (
                <VendorBadge key={vendor} vendor={vendor} />
            ))}
        </Group>
    );
}

interface GroupSettingsProps {
    groupId: string;
    status: GroupBuildStatus;
}

export function GroupSettings(props: GroupSettingsProps): ReactNode {
    const { groupId, status } = props;
    const sortMutation = useToggleSortOrderMutation(groupId);
    const foldersMutation = useToggleShowFoldersMutation(groupId);
    return (
        <Stack gap="sm">
            <SwitchRow
                label={m.adminCardSortAlphabetically()}
                checked={status.sortAlphabetically}
                onToggle={() => sortMutation.mutate(!status.sortAlphabetically)}
            />
            <SwitchRow
                label={m.adminCardShowFolders()}
                description={m.adminCardShowFoldersDescription()}
                checked={status.showFolders}
                onToggle={() => foldersMutation.mutate(!status.showFolders)}
            />
        </Stack>
    );
}
