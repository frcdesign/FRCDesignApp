import { Group } from "@mantine/core";
import { TeamFavoriteItem } from "../../teams/components/team-favorites";
import { type MouseEvent, PropsWithChildren, ReactNode } from "react";
import { InsertableOut } from "@backend/features/library/contract";
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY,
    type PartialSelection
} from "@backend/features/configurations/contract";
import type { SelectionReport } from "../../insert/components/configurations";
import {
    SavePartButton,
    SavePartItem
} from "../../saved-parts/components/save-button";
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
import { openInsertMenuFromRow } from "../../insert/open-insert-menu";
import { useQuickInsert } from "../../insert/quick-insert";
import { useSavedPartsFor } from "../../saved-parts/queries";
import { RequireSignIn } from "../../auth/components/require-access";
import { UseSource } from "@backend/features/analytics/usage";
import { Hint } from "@backend/features/hints/contract";
import { ReportIssueItem } from "../../feedback/components/report-issue-item";
import { useCadHost } from "../../../lib/cad-host";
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

    const isSaved = useSavedPartsFor(insertable.id).length > 0;

    const isHidden = useIsInsertableHidden(insertable);

    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        insertable.elementType
    );

    const quickInsert = useQuickInsert({
        insertable,
        selection: match?.values,
        isSaved,
        source
    });

    // Every part's menu offers Report an issue, so opening any one sees it.
    const hasOpenedReport = useHasSeenHint(Hint.OPENED_REPORT_ISSUE);
    const markReportOpened = useMarkHintSeen(Hint.OPENED_REPORT_ISSUE);

    if (isHidden) {
        return null;
    }

    // What the hit names, for inserting and for prefilling the menu.
    const hitSelection = match?.values;

    const openMenu = (event: MouseEvent) => {
        props.onClick?.();
        if (isAssemblyInPartStudio) {
            openCannotDeriveAssemblyAlert();
            return;
        }
        openInsertMenuFromRow({
            event,
            quickInsert,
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
                        isSaved={isSaved}
                        source={source}
                    />
                    <RequireSignIn>
                        <SavePartButton
                            insertable={insertable}
                            selection={hitSelection}
                            configurationKey={match?.configurationKey}
                            source={source}
                        />
                    </RequireSignIn>
                </Group>
            }
            menuItems={
                <InsertableMenuItems
                    isSaved={isSaved}
                    insertable={insertable}
                    selection={hitSelection}
                    configurationKey={match?.configurationKey}
                    source={source}
                />
            }
        />
    );
}

interface InsertableMenuItemsProps {
    /** Whether the part is saved at all, for the log. */
    isSaved: boolean;
    insertable: InsertableOut;
    /** Inside the insert menu, whose own bookmark saves. */
    inInsertMenu?: boolean;
    /** A search hit's values on a card; the selected configuration inside the menu. */
    selection?: PartialSelection;
    /** That selection's key, so saving can name its thumbnail. */
    configurationKey?: ConfigurationKey;
    source: UseSource;
    /** Inside the insert menu: the configuration on screen, which a report names. */
    report?: SelectionReport;
}

export function InsertableMenuItems(
    props: InsertableMenuItemsProps
): ReactNode {
    const {
        isSaved,
        insertable,
        inInsertMenu,
        selection,
        configurationKey,
        source,
        report
    } = props;
    const cadHost = useCadHost();

    return (
        <>
            <DownloadStepMenuSection
                insertable={insertable}
                selection={selection}
                isSaved={isSaved}
                source={source}
            />
            {!inInsertMenu && (
                <RequireSignIn>
                    <MenuSection label={m.libraryMenuSaved()}>
                        <SavePartItem
                            insertable={insertable}
                            selection={selection}
                            configurationKey={configurationKey}
                            source={source}
                        />
                        <TeamFavoriteItem
                            insertable={insertable}
                            selection={selection}
                            configurationKey={configurationKey}
                        />
                    </MenuSection>
                </RequireSignIn>
            )}
            {!cadHost && (
                <MenuSection label={m.libraryMenuDocument()}>
                    <OpenDocumentItems
                        path={insertable.path}
                        selection={selection}
                    />
                </MenuSection>
            )}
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
