import { ReactNode, useCallback, useEffect, useState } from "react";
import { type Favorite } from "@backend/features/favorites/contract";
import { InsertableOut } from "@backend/features/library/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import {
    Box,
    Button,
    Group,
    SegmentedControl,
    Stack,
    Tooltip
} from "@mantine/core";
import { PlusIcon } from "@phosphor-icons/react";
import {
    AppModalBody,
    AppModalFooter,
    AppModalTop
} from "../../../components/app-modal";
import { MenuTitle, type MenuTitleProps } from "../../../components/app-title";
import { useAppModal } from "../../../components/open-app-modal";
import {
    useFastenCircularEdgesTip,
    useSignInPreviewTip,
    useThumbnailWaitTip
} from "../insert-tips";
import { PreviewImageCard } from "../../thumbnails/components/thumbnail";
import { FavoriteButton } from "../../favorites/components/favorite-button";
import { MenuButton } from "../../../components/app-menu";
import { GetAppCallout } from "../../../components/get-app";
import { AutoAssemblyCallout } from "../../auto-assembly/components/auto-assembly-callout";
import { InsertableMenuItems } from "../../library/components/insertable-card";
import { ConfigurationWrapper, type SelectionReport } from "./configurations";
import { ResetConfigurationButton } from "./reset-configuration-button";
import {
    useConfigurationQuery,
    useInsertMutation,
    useIsFetchingConfiguration
} from "../queries";
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY,
    type PartialSelection,
    Selection
} from "@backend/features/configurations/contract";
import { useFavorite } from "../../favorites/queries";
import {
    ConfigurationView,
    updateUiState,
    useUiState
} from "../../../lib/ui-state";
import { insertMenuSize, offersList } from "../insert-menu-size";
import { ConfigurationList } from "../../generated-parts/components/configuration-list";
import { RequireSignIn } from "../../auth/components/require-access";
import { useIsSignedIn } from "../../auth/access-level";
import { Hint } from "@backend/features/hints/contract";
import { useHasSeenHint, useMarkHintSeen } from "../../hints/queries";
import { useCanFasten, useTargetElementType } from "../insert-hooks";
import { UseSource } from "@backend/features/analytics/usage";
import { FastenSection } from "./fasten-section";
import { ParameterGrid } from "../../../components/parameter-input";
import { ParameterGroup } from "../../../components/parameter-group";
import { m } from "../../../paraglide/messages";
import { HoldScope, useRateLimitHold } from "../../../lib/rate-limit-holds";
import { DownloadStepButton } from "../../download/components/download-step-button";

interface UseMenuTitleProps extends Omit<MenuTitleProps, "name"> {
    /** Undefined until known, which leaves the title the opener set. */
    name: string | undefined;
}

/** Updates the modal's header, which belongs to the modal rather than the content. */
function useMenuTitle(props: UseMenuTitleProps): void {
    const { name, record, icon } = props;
    const { setTitle } = useAppModal();
    useEffect(() => {
        if (name !== undefined) {
            setTitle(<MenuTitle name={name} record={record} icon={icon} />);
        }
    }, [setTitle, name, record, icon]);
}

interface InsertMenuContentProps {
    insertable: InsertableOut;
    initialSelection?: PartialSelection;
    /** So the preview has it before the parameters load. */
    initialConfigurationKey?: ConfigurationKey;
    /** Every selection the menu settles on, the last being what it closed on. */
    onSelectionChange?: (selection: Selection) => void;
    /** Before the menu closes itself. */
    onInsert: () => void;
    source: UseSource;
}

export function InsertMenuContent(props: InsertMenuContentProps): ReactNode {
    const { insertable, onSelectionChange, onInsert, source } = props;
    const favorite = useFavorite(insertable.id);
    const modal = useAppModal();
    const configurationView = useUiState((state) => state.configurationView);
    const isList =
        offersList(insertable) && configurationView === ConfigurationView.LIST;

    const [selection, setSelection] = useState<
        PartialSelection | Selection | undefined
    >(props.initialSelection);
    // Undefined until the panel settles the selection against its parameters.
    const [report, setReport] = useState<SelectionReport>();
    const configurationKey =
        report?.configurationKey ??
        props.initialConfigurationKey ??
        DEFAULT_CONFIGURATION_KEY;
    useThumbnailWaitTip(configurationKey);
    const canFasten = useCanFasten(insertable);
    // What the preview stops following for a signed-out caller.
    const [isEdited, setIsEdited] = useState(false);
    // No ConfigurationWrapper reports a part with no parameters, but the title needs its record.
    const soleRecord = useConfigurationQuery(
        insertable.id,
        insertable.microversionId,
        !insertable.isConfigurable
    ).data?.records[0];

    useMenuTitle({
        name: insertable.name,
        record: report?.record ?? soleRecord
    });
    useSignInPreviewTip(isEdited, insertable.isGenerated);

    const onEdit = useCallback(() => {
        setIsEdited(true);
    }, []);

    const { setSize } = modal;
    useEffect(() => {
        setSize(insertMenuSize(insertable, configurationView));
    }, [setSize, insertable, configurationView]);

    // So a relaunch reopens the configuration on screen.
    useEffect(() => {
        if (report) {
            updateUiState({ openSelection: report.selection });
            onSelectionChange?.(report.selection);
        }
    }, [report, onSelectionChange]);

    let parameters: ReactNode = null;
    if (insertable.isConfigurable) {
        parameters = (
            <ConfigurationWrapper
                insertableId={insertable.id}
                microversionId={insertable.microversionId}
                selection={selection}
                setSelection={setSelection}
                onReport={setReport}
                onEdit={onEdit}
            />
        );
    }

    let body: ReactNode;
    if (isList) {
        body = (
            <>
                <ConfigurationList
                    insertable={insertable}
                    selectedKey={report?.configurationKey}
                    onSelect={(picked) => {
                        onEdit();
                        setSelection(picked);
                    }}
                />
                {canFasten && (
                    <ParameterGrid>
                        <FastenSection insertable={insertable} />
                    </ParameterGrid>
                )}
                {/* Still settles the selection and reports it, for the title and the buttons. */}
                <Box display="none">{parameters}</Box>
            </>
        );
    } else if (canFasten) {
        // Beside Fasten, the configuration is a group of its own
        body = (
            <ParameterGrid>
                {parameters && (
                    <ParameterGroup title={m.insertMenuConfiguration()}>
                        {parameters}
                    </ParameterGroup>
                )}
                <FastenSection insertable={insertable} />
            </ParameterGrid>
        );
    } else {
        body = parameters;
    }

    return (
        <>
            <AppModalTop>
                <Stack gap="sm">
                    {offersList(insertable) && (
                        <SegmentedControl
                            size="xs"
                            fullWidth
                            value={configurationView}
                            onChange={(value) =>
                                updateUiState({
                                    configurationView: value
                                })
                            }
                            data={[
                                {
                                    value: ConfigurationView.FORM,
                                    label: m.insertMenuViewForm()
                                },
                                {
                                    value: ConfigurationView.LIST,
                                    label: m.insertMenuViewList()
                                }
                            ]}
                        />
                    )}
                    {/* A generated part downloads without the app. */}
                    {!insertable.isGenerated && <GetAppCallout />}
                    <AutoAssemblyCallout
                        insertableId={insertable.id}
                        onOpen={() => modal.close()}
                    />
                    {/* The list's rows say what each part is, and need the height. */}
                    {!isList && (
                        <PreviewImageCard
                            path={insertable.path}
                            insertableId={insertable.id}
                            microversionId={insertable.microversionId}
                            largeThumbnailUrl={insertable.largeThumbnailUrl}
                            configurationKey={configurationKey}
                            selection={report?.selection ?? selection ?? {}}
                            isGenerated={insertable.isGenerated}
                        />
                    )}
                </Stack>
            </AppModalTop>
            <AppModalBody>{body}</AppModalBody>
            <InsertMenuFooter
                insertable={insertable}
                favorite={favorite}
                selection={selection}
                report={report}
                onResetSelection={setSelection}
                configurationKey={configurationKey}
                source={source}
                onInsert={() => {
                    onInsert();
                    modal.close();
                }}
            />
        </>
    );
}

interface InsertMenuFooterProps {
    insertable: InsertableOut;
    favorite: Favorite | undefined;
    selection?: PartialSelection;
    /** Undefined until the panel settles, or for a part with nothing to configure. */
    report: SelectionReport | undefined;
    onResetSelection: (selection: PartialSelection) => void;
    configurationKey: ConfigurationKey;
    /** Where the insert began, which the menu and the buttons both record. */
    source: UseSource;
    onInsert: () => void;
}

/** Favoriting and the row's own menu, then the buttons that do the inserting. */
function InsertMenuFooter(props: InsertMenuFooterProps): ReactNode {
    const {
        insertable,
        favorite,
        selection,
        report,
        onResetSelection,
        configurationKey,
        source,
        onInsert
    } = props;
    const isSignedIn = useIsSignedIn();
    const hasOpenedSetDefault = useHasSeenHint(
        Hint.OPENED_SET_DEFAULT_CONFIGURATION
    );
    const markSetDefaultOpened = useMarkHintSeen(
        Hint.OPENED_SET_DEFAULT_CONFIGURATION
    );
    const hasOpenedReport = useHasSeenHint(Hint.OPENED_REPORT_ISSUE);
    const markReportOpened = useMarkHintSeen(Hint.OPENED_REPORT_ISSUE);
    // The menu offers it only to a signed-in favorite with a configuration on screen.
    const offersSetDefault = isSignedIn && !!favorite && !!report;
    return (
        <AppModalFooter>
            <Group gap={4}>
                <RequireSignIn>
                    <FavoriteButton
                        favorite={favorite}
                        insertable={insertable}
                        selection={selection}
                        configurationKey={configurationKey}
                        large
                    />
                </RequireSignIn>
                {insertable.isConfigurable && (
                    <ResetConfigurationButton
                        favorite={favorite}
                        report={report}
                        onReset={onResetSelection}
                    />
                )}
                <MenuButton
                    large
                    wide
                    isNew={
                        (offersSetDefault && !hasOpenedSetDefault) ||
                        !hasOpenedReport
                    }
                    onClose={() => {
                        if (offersSetDefault) markSetDefaultOpened();
                        markReportOpened();
                    }}
                >
                    <InsertableMenuItems
                        favorite={favorite}
                        insertable={insertable}
                        inInsertMenu
                        report={report}
                        selection={selection}
                        configurationKey={configurationKey}
                        source={source}
                    />
                </MenuButton>
            </Group>
            <InsertButtons
                insertable={insertable}
                selection={selection}
                isFavorite={favorite !== undefined}
                source={source}
                onInsert={onInsert}
            />
            <DownloadStepButton
                insertable={insertable}
                selection={selection}
                isFavorite={favorite !== undefined}
                source={source}
            />
        </AppModalFooter>
    );
}

interface InsertButtonsProps {
    insertable: InsertableOut;
    selection?: PartialSelection;
    isFavorite: boolean;
    onInsert: () => void;
    source: UseSource;
}

function InsertButtons(props: InsertButtonsProps): ReactNode {
    const { insertable, selection, isFavorite, source, onInsert } = props;

    const targetElementType = useTargetElementType();
    const insertMutation = useInsertMutation(insertable, selection, {
        isFavorite,
        source
    });
    const fasten = useUiState((state) => state.fasten);
    const showFastenCircularEdgesTip = useFastenCircularEdgesTip();

    const isLoadingConfiguration = useIsFetchingConfiguration(
        insertable.id,
        insertable.microversionId
    );

    const canFasten = useCanFasten(insertable);
    const hold = useRateLimitHold(HoldScope.INSERT);

    const handleClick = useCallback(() => {
        insertMutation.mutate(canFasten && fasten);
        showFastenCircularEdgesTip(canFasten && fasten);
        onInsert();
    }, [
        insertMutation,
        onInsert,
        canFasten,
        fasten,
        showFastenCircularEdgesTip
    ]);

    if (!targetElementType) {
        return null;
    }

    return (
        <Group gap="sm" align="center">
            <Tooltip label={hold} disabled={!hold}>
                {/* data-disabled, so the wait still shows on hover. */}
                <Button
                    // Light would put green on pale green.
                    variant="filled"
                    leftSection={<PlusIcon />}
                    loading={isLoadingConfiguration || insertMutation.isPending}
                    data-disabled={hold !== undefined || undefined}
                    onClick={hold ? undefined : handleClick}
                >
                    {targetElementType === ElementType.ASSEMBLY
                        ? m.insertMenuInsert()
                        : m.insertMenuDerive()}
                </Button>
            </Tooltip>
        </Group>
    );
}
