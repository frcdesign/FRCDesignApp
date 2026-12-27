import { Group } from "@mantine/core";
import { m } from "../../../paraglide/messages";
import { DEFAULT_CONFIGURATION_KEY } from "@backend/features/configurations/contract";
import { ReactNode } from "react";
import type { RecentInsert } from "@backend/features/recents/contract";
import { InsertableOut } from "@backend/features/library/contract";
import { TeamFavoriteItem } from "../../teams/components/team-favorites";
import { UseSource } from "@backend/features/analytics/usage";
import { openInsertMenuFromRow } from "../../insert/open-insert-menu";
import { useQuickInsert } from "../../insert/quick-insert";
import {
    SavePartButton,
    SavePartItem
} from "../../saved-parts/components/save-button";
import { useSavedPartsFor } from "../../saved-parts/queries";
import {
    CardTitle,
    ItemRow,
    type RowMatch
} from "../../../components/item-row";
import { OpenDocumentItems } from "../../../components/open-document-items";
import { QuickInsertButton } from "../../insert/components/quick-insert-button";
import { DownloadStepMenuSection } from "../../download/components/download-step-menu-section";
import { ConfigurationHoverCard } from "../../insert/components/configuration-hover-card";
import { useIsInsertableHidden } from "../../library/visibility";
import { CardThumbnail } from "../../thumbnails/components/thumbnail";
import { useIsAssemblyInPartStudio } from "../../insert/insert-hooks";
import { MenuSection } from "../../../components/app-menu";
import { openCannotDeriveAssemblyAlert } from "../../../components/alerts";
import { type SearchHit } from "../../search/search";

interface RecentCardProps {
    /** @default UseSource.RECENTS */
    source?: UseSource.RECENTS | UseSource.TEAM_RECENTS;
    insertable: InsertableOut;
    recent: RecentInsert;
    /** Set when a search found this row, to underline what matched. */
    searchHit?: SearchHit;
}

export function RecentCard(props: RecentCardProps): ReactNode {
    const { insertable, recent, searchHit, source = UseSource.RECENTS } = props;

    const isSaved = useSavedPartsFor(insertable.id).length > 0;
    const isHidden = useIsInsertableHidden(insertable);
    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        insertable.elementType
    );

    const quickInsert = useQuickInsert({
        insertable,
        selection: recent.selection,
        isSaved,
        source: UseSource.RECENTS
    });

    if (isHidden) {
        return null;
    }

    // From the row's own configuration, so it matches the thumbnail; the
    // search, which read that configuration, only says where to underline.
    const rowMatch: RowMatch = {
        positions: searchHit?.positions ?? [],
        partNumberPositions: searchHit?.partNumberPositions,
        partNumber: recent.record?.partNumber,
        partName: recent.record?.name,
        url: recent.record?.url
    };

    return (
        <ItemRow
            onClick={(event) => {
                if (isAssemblyInPartStudio) {
                    openCannotDeriveAssemblyAlert();
                    return;
                }
                openInsertMenuFromRow({
                    event,
                    quickInsert,
                    insertable,
                    initialSelection: recent.selection,
                    configurationKey: recent.configurationKey,
                    source
                });
            }}
            left={
                <CardTitle
                    disabled={isAssemblyInPartStudio}
                    title={insertable.name}
                    badge={
                        <ConfigurationHoverCard
                            insertable={insertable}
                            selection={recent.selection}
                        />
                    }
                    thumbnail={
                        <CardThumbnail
                            smallThumbnailUrl={insertable.smallThumbnailUrl}
                            largeThumbnailUrl={insertable.largeThumbnailUrl}
                            target={{
                                elementId: insertable.elementId,
                                microversionId: insertable.microversionId,
                                configurationKey:
                                    recent.configurationKey ??
                                    DEFAULT_CONFIGURATION_KEY,
                                isGenerated: insertable.isGenerated,
                                renderSource: {
                                    insertableId: insertable.id,
                                    selection: recent.selection ?? {},
                                    isGenerated: insertable.isGenerated
                                }
                            }}
                        />
                    }
                    match={rowMatch}
                />
            }
            actions={
                <Group gap={4} wrap="nowrap">
                    <QuickInsertButton
                        insertable={insertable}
                        selection={recent.selection}
                        isSaved={isSaved}
                        source={source}
                    />
                    <SavePartButton
                        insertable={insertable}
                        selection={recent.selection}
                        configurationKey={recent.configurationKey}
                        source={UseSource.RECENTS}
                    />
                </Group>
            }
            menuItems={
                <RecentMenuItems
                    insertable={insertable}
                    recent={recent}
                    source={source}
                />
            }
        />
    );
}

interface RecentMenuItemsProps {
    insertable: InsertableOut;
    recent: RecentInsert;
    source: UseSource;
}

function RecentMenuItems(props: RecentMenuItemsProps): ReactNode {
    const { insertable, recent, source } = props;

    const isSaved = useSavedPartsFor(insertable.id).length > 0;

    return (
        <>
            <DownloadStepMenuSection
                insertable={insertable}
                selection={recent.selection}
                isSaved={isSaved}
                source={source}
            />
            <MenuSection label={m.libraryMenuSaved()}>
                <SavePartItem
                    insertable={insertable}
                    selection={recent.selection}
                    configurationKey={recent.configurationKey}
                    source={source}
                />
                <TeamFavoriteItem
                    insertable={insertable}
                    selection={recent.selection}
                    configurationKey={recent.configurationKey}
                />
            </MenuSection>
            <MenuSection label={m.libraryMenuDocument()}>
                <OpenDocumentItems
                    path={insertable.path}
                    selection={recent.selection}
                />
            </MenuSection>
        </>
    );
}
