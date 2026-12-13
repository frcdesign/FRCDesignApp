import { Group } from "@mantine/core";
import { PropsWithChildren, ReactNode } from "react";
import { Favorite } from "@backend/features/favorites/contract";
import { InsertableOut } from "@backend/features/library/contract";
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY,
    type PartialSelection
} from "@backend/features/configurations/contract";
import { SetDefaultConfigurationItem } from "../../favorites/components/set-default-configuration-item";
import type { SelectionReport } from "../../insert/components/configurations";
import {
    FavoriteButton,
    FavoriteInsertableItem
} from "../../favorites/components/favorite-button";
import { useIsInsertableHidden } from "../visibility";
import { CardThumbnail } from "../../thumbnails/components/thumbnail";
import { InsertableStatusBadge } from "../../build-status/components/build-status";
import {
    CardTitle,
    ItemRow,
    type RowMatch
} from "../../../components/item-row";
import { OpenDocumentItems } from "../../../components/open-document-items";
import { AdminMenuSection, MenuSection } from "../../../components/app-menu";
import { ReloadThumbnailMenuItem } from "./reload-thumbnail-item";
import { UpdateReferencesMenuItem } from "./update-references-item";
import { InsertableChangesBadge } from "./changes-badges";
import { FastenMark } from "../../insert/components/fasten-mark";
import { QuickInsertButton } from "../../insert/components/quick-insert-button";
import { DownloadStepMenuSection } from "../../download/components/download-step-menu-section";
import { ConfigurationHoverCard } from "../../insert/components/configuration-hover-card";
import { openCannotDeriveAssemblyAlert } from "../../../components/alerts";
import { useIsAssemblyInPartStudio } from "../../insert/insert-hooks";
import { openInsertMenu } from "../../insert/open-insert-menu";
import { useFavorite } from "../../favorites/queries";
import { RequireSignIn } from "../../auth/components/require-access";
import { UseSource } from "@backend/features/analytics/usage";
import { Hint } from "@backend/features/hints/contract";
import { ReportIssueItem } from "../../feedback/components/report-issue-item";
import { m } from "../../../paraglide/messages";
import { useHasSeenHint, useMarkHintSeen } from "../../hints/queries";

interface InsertableMatch extends RowMatch {
    /** The values of the configuration it names, for the menu. */
    values?: PartialSelection;
    /** Their key, for the thumbnail. */
    configurationKey?: ConfigurationKey;
}

interface InsertableCardProps extends PropsWithChildren {
    insertable: InsertableOut;
    /** Set when a search found this row, to underline what matched. */
    match?: InsertableMatch;
    onClick?: () => void;
    /** Where this card is listed — browsing a group unless told otherwise. */
    source?: UseSource;
}

export function InsertableCard(props: InsertableCardProps): ReactNode {
    const { insertable, match, source = UseSource.BROWSE } = props;

    const favorite = useFavorite(insertable.id);

    const isHidden = useIsInsertableHidden(insertable);

    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        insertable.elementType
    );

    // Every part's menu offers Report an issue, so opening any one sees it.
    const hasOpenedReport = useHasSeenHint(Hint.OPENED_REPORT_ISSUE);
    const markReportOpened = useMarkHintSeen(Hint.OPENED_REPORT_ISSUE);

    if (isHidden) {
        return null;
    }

    // What the hit names, for inserting and for prefilling the menu.
    const hitSelection = match?.values;

    const openMenu = () => {
        props.onClick?.();
        if (isAssemblyInPartStudio) {
            openCannotDeriveAssemblyAlert();
            return;
        }
        openInsertMenu({
            insertable,
            initialSelection: hitSelection,
            configurationKey: match?.configurationKey,
            source
        });
    };

    const configurationKey =
        match?.configurationKey ?? DEFAULT_CONFIGURATION_KEY;
    const thumbnail = (
        <CardThumbnail
            smallThumbnailUrl={insertable.smallThumbnailUrl}
            largeThumbnailUrl={insertable.largeThumbnailUrl}
            target={{
                elementId: insertable.elementId,
                microversionId: insertable.microversionId,
                configurationKey,
                isGenerated: insertable.isGenerated,
                // Only a generated part's default: a cold search would otherwise start a render per row.
                renderSource:
                    insertable.isGenerated &&
                    configurationKey === DEFAULT_CONFIGURATION_KEY
                        ? {
                              insertableId: insertable.id,
                              selection: {},
                              isGenerated: true
                          }
                        : undefined,
                model: insertable.isGenerated
                    ? {
                          insertableId: insertable.id,
                          selection: match?.values ?? {}
                      }
                    : undefined
            }}
        />
    );

    const title = (
        <CardTitle
            disabled={isAssemblyInPartStudio}
            match={match}
            title={insertable.name}
            thumbnail={thumbnail}
            badge={
                <>
                    {/* Browsing opens every part on its defaults; a hit names a configuration. */}
                    {match && (
                        <ConfigurationHoverCard
                            insertable={insertable}
                            selection={hitSelection}
                        />
                    )}
                    <FastenMark insertable={insertable} />
                    <InsertableStatusBadge
                        insertableId={insertable.id}
                        groupId={insertable.groupId}
                        name={insertable.name}
                    />
                    <InsertableChangesBadge insertable={insertable} />
                </>
            }
        />
    );

    return (
        <ItemRow
            onClick={openMenu}
            left={title}
            isNew={!hasOpenedReport}
            onMenuClose={markReportOpened}
            actions={
                <Group gap={4} wrap="nowrap">
                    <QuickInsertButton
                        insertable={insertable}
                        selection={hitSelection}
                        isFavorite={favorite !== undefined}
                        source={source}
                    />
                    <RequireSignIn>
                        <FavoriteButton
                            favorite={favorite}
                            insertable={insertable}
                            selection={hitSelection}
                            configurationKey={match?.configurationKey}
                        />
                    </RequireSignIn>
                </Group>
            }
            menuItems={
                <InsertableMenuItems
                    favorite={favorite}
                    insertable={insertable}
                    selection={hitSelection}
                    source={source}
                />
            }
        />
    );
}

interface InsertableMenuItemsProps {
    favorite: Favorite | undefined;
    insertable: InsertableOut;
    inInsertMenu?: boolean;
    /** A search hit's values on a card; the selected configuration inside the menu. */
    selection?: PartialSelection;
    /** That selection's key, so favoriting can name its thumbnail. */
    configurationKey?: ConfigurationKey;
    source: UseSource;
    /** Inside the insert menu: the configuration on screen, which a favorite can open with. */
    report?: SelectionReport;
}

export function InsertableMenuItems(
    props: InsertableMenuItemsProps
): ReactNode {
    const {
        favorite,
        insertable,
        inInsertMenu,
        selection,
        configurationKey,
        source,
        report
    } = props;

    return (
        <>
            <DownloadStepMenuSection
                insertable={insertable}
                selection={selection}
                isFavorite={favorite !== undefined}
                source={source}
            />
            <RequireSignIn>
                {favorite && report && (
                    <MenuSection label={m.libraryMenuConfiguration()}>
                        <SetDefaultConfigurationItem
                            favorite={favorite}
                            report={report}
                        />
                    </MenuSection>
                )}
                <MenuSection label={m.libraryMenuFavorites()}>
                    <FavoriteInsertableItem
                        favorite={favorite}
                        insertable={insertable}
                        selection={selection}
                        configurationKey={configurationKey}
                    />
                </MenuSection>
            </RequireSignIn>
            <MenuSection label={m.libraryMenuDocument()}>
                <OpenDocumentItems
                    path={insertable.path}
                    selection={selection}
                />
            </MenuSection>
            <MenuSection label={m.feedbackMenuSection()}>
                <ReportIssueItem
                    insertable={insertable}
                    selection={
                        inInsertMenu
                            ? (report?.selection ?? selection)
                            : undefined
                    }
                />
            </MenuSection>
            <AdminMenuSection>
                <ReloadThumbnailMenuItem
                    target={{ insertableId: insertable.id }}
                />
                <UpdateReferencesMenuItem
                    documentId={insertable.documentId}
                    elementId={insertable.elementId}
                />
            </AdminMenuSection>
        </>
    );
}
