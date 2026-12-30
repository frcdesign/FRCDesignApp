import { ReactNode, useCallback, useEffect, useState } from "react";
import {
    MAX_SAVED_PART_NAME_LENGTH,
    type SavedPart
} from "@backend/features/saved-parts/contract";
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
import { FloppyDiskIcon, PlusIcon } from "@phosphor-icons/react";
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
import { SavePopover } from "../../saved-parts/components/save-popover";
import { MenuButton } from "../../../components/app-menu";
import { GetAppCallout } from "../../../components/get-app";
import { AutoAssemblyCallout } from "../../auto-assembly/components/auto-assembly-callout";
import { SuggestedFeatureScriptCallout } from "../../featurescripts/components/suggested-featurescript-callout";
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
import {
    useSavedPart,
    useSavedPartsFor,
    useSavePart,
    useUpdateSavedPartMutation
} from "../../saved-parts/queries";
import { InsertMenuMode } from "../insert-menu-mode";
import { showSuccessToast } from "../../../lib/notifications";
import {
    ConfigurationView,
    updateUiState,
    useUiState
} from "../../../lib/ui-state";
import { insertMenuSize, offersList } from "../insert-menu-size";
import { faultyParameters, usePartStatus } from "../../generated-parts/queries";
import { ConfigurationList } from "../../generated-parts/components/configuration-list";
import { RequireSignIn } from "../../auth/components/require-access";
import { Hint } from "@backend/features/hints/contract";
import { useHasSeenHint, useMarkHintSeen } from "../../hints/queries";
import { useCanFasten, useTargetElementType } from "../insert-hooks";
import { UseSource } from "@backend/features/analytics/usage";
import { FastenSection } from "./fasten-section";
import { FastenMode, useFastenMode, useFastenPicks } from "../fasten-picks";
import { m } from "../../../paraglide/messages";
import { HoldScope, useRateLimitHold } from "../../../lib/rate-limit-holds";
import { useCadHost } from "../../../lib/cad-host";
import { useCadInsertMutation } from "../../cad/queries";
import { DownloadStepButton } from "../../download/components/download-step-button";

interface UseMenuTitleProps extends Omit<MenuTitleProps, "name"> {
    /** Undefined until known, which leaves the title the opener set. */
    name: string | undefined;
}

/** Updates the modal's header, which belongs to the modal rather than the content. */
function useMenuTitle(props: UseMenuTitleProps): void {
    const { name, record, icon, onRename, maxNameLength } = props;
    const { setTitle } = useAppModal();
    useEffect(() => {
        if (name !== undefined) {
            setTitle(
                <MenuTitle
                    name={name}
                    record={record}
                    icon={icon}
                    onRename={onRename}
                    maxNameLength={maxNameLength}
                />
            );
        }
    }, [setTitle, name, record, icon, onRename, maxNameLength]);
}

interface InsertMenuContentProps {
    insertable: InsertableOut;
    initialSelection?: PartialSelection;
    /** So the preview has it before the parameters load. */
    initialConfigurationKey?: ConfigurationKey;
    /** Every selection the menu settles on, the last being what it closed on. */
    onSelectionChange?: (selection: Selection) => void;
    /** After an insert or a save, before the menu closes itself. */
    onDone: () => void;
    source: UseSource;
    /** The saved part it was opened from, which it can update and reset to. */
    savedPartId?: string;
    /** @default InsertMenuMode.INSERT */
    mode?: InsertMenuMode;
}

export function InsertMenuContent(props: InsertMenuContentProps): ReactNode {
    const { insertable, onSelectionChange, onDone, source } = props;
    const isSaving = props.mode === InsertMenuMode.SAVE;
    const [savedPartId, setSavedPartId] = useState(props.savedPartId);
    const savedPart = useSavedPart(savedPartId);
    const isSaved = useSavedPartsFor(insertable.id).length > 0;
    const [saveName, setSaveName] = useState(insertable.name);
    const savePart = useSavePart();
    const { mutate: updateSavedPart } = useUpdateSavedPartMutation();
    const modal = useAppModal();
    const cadHost = useCadHost();
    const configurationView = useUiState((state) => state.configurationView);
    // Saving keeps the form, whose preview shows what is saved.
    const isList =
        !isSaving &&
        offersList(insertable) &&
        configurationView === ConfigurationView.LIST;

    const [selection, setSelection] = useState<
        PartialSelection | Selection | undefined
    >(props.initialSelection);
    // Undefined until the panel settles the selection against its parameters.
    const [report, setReport] = useState<SelectionReport>();
    const configurationKey =
        report?.configurationKey ??
        props.initialConfigurationKey ??
        DEFAULT_CONFIGURATION_KEY;
    // A relaunch and a restore know the selection, but not yet its key.
    const isSettling =
        insertable.isConfigurable &&
        report === undefined &&
        props.initialSelection !== undefined &&
        props.initialConfigurationKey === undefined;
    const isSettled = report !== undefined || !insertable.isConfigurable;
    const { status, refusal } = usePartStatus(
        insertable.isGenerated && isSettled
            ? {
                  insertableId: insertable.id,
                  microversionId: insertable.microversionId,
                  configurationKey,
                  selection: report?.selection ?? {}
              }
            : undefined
    );
    useThumbnailWaitTip(configurationKey);
    const menuInsert = useMenuInsert({
        insertable,
        selection,
        isSaved,
        source,
        fromList: isList,
        refusal,
        onInsert: () => {
            onDone();
            modal.close();
        }
    });
    // What the preview stops following for a signed-out caller.
    const [isEdited, setIsEdited] = useState(false);
    // No ConfigurationWrapper reports a part with no parameters, but the title needs its record.
    const soleRecord = useConfigurationQuery(
        insertable.id,
        insertable.microversionId,
        !insertable.isConfigurable
    ).data?.records[0];

    const renameSavedPart = useCallback(
        (name: string) => {
            if (savedPartId) updateSavedPart({ savedPartId, name });
        },
        [savedPartId, updateSavedPart]
    );
    let title = savedPart?.name ?? insertable.name;
    let onRename = savedPart ? renameSavedPart : undefined;
    if (isSaving) {
        title = saveName;
        onRename = setSaveName;
    }
    useMenuTitle({
        name: title,
        record: report?.record ?? soleRecord,
        onRename,
        maxNameLength: MAX_SAVED_PART_NAME_LENGTH
    });
    useSignInPreviewTip(isEdited, insertable.isGenerated);

    const onEdit = useCallback(() => {
        setIsEdited(true);
    }, []);

    const { setSize } = modal;
    useEffect(() => {
        setSize(
            insertMenuSize(
                insertable,
                isList ? ConfigurationView.LIST : ConfigurationView.FORM
            )
        );
    }, [setSize, insertable, isList]);

    // So a relaunch reopens the configuration on screen.
    useEffect(() => {
        if (report) {
            updateUiState({ openSelection: report.selection });
            onSelectionChange?.(report.selection);
        }
    }, [report, onSelectionChange]);

    const onSaved = useCallback((id: string) => {
        setSavedPartId(id);
        updateUiState({ openSavedPartId: id });
    }, []);

    const saveAndClose = () => {
        savePart({
            insertable,
            name: saveName,
            selection: report?.selection ?? selection,
            configurationKey
        });
        showSuccessToast(m.savedPartsSaved({ name: saveName }));
        onDone();
        modal.close();
    };

    let parameters: ReactNode = null;
    if (insertable.isConfigurable) {
        parameters = (
            <ConfigurationWrapper
                insertableId={insertable.id}
                isGenerated={insertable.isGenerated}
                microversionId={insertable.microversionId}
                selection={selection}
                setSelection={setSelection}
                onReport={setReport}
                onEdit={onEdit}
                faulty={faultyParameters(status)}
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
                    onUse={menuInsert?.insert}
                />
                {/* Still settles the selection and reports it, for the title and the buttons. */}
                <Box display="none">{parameters}</Box>
            </>
        );
    } else {
        body = parameters;
    }

    return (
        <>
            <AppModalTop>
                <Stack gap="sm">
                    {offersList(insertable) && !isSaving && (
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
                    {!cadHost && (
                        <SuggestedFeatureScriptCallout
                            insertable={insertable}
                            onOpen={() => modal.close()}
                        />
                    )}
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
                            isSettling={isSettling}
                            status={status}
                        />
                    )}
                </Stack>
            </AppModalTop>
            <AppModalBody>{body}</AppModalBody>
            {!isSaving && <FastenSection insertable={insertable} />}
            {isSaving ? (
                <AppModalFooter>
                    {insertable.isConfigurable && (
                        <ResetConfigurationButton
                            savedPart={undefined}
                            report={report}
                            onReset={setSelection}
                        />
                    )}
                    <Button
                        variant="filled"
                        ml="auto"
                        leftSection={<FloppyDiskIcon />}
                        onClick={saveAndClose}
                    >
                        {m.savedPartsSave()}
                    </Button>
                </AppModalFooter>
            ) : (
                <InsertMenuFooter
                    insertable={insertable}
                    savedPart={savedPart}
                    isSaved={isSaved}
                    selection={selection}
                    report={report}
                    onResetSelection={setSelection}
                    onSaved={onSaved}
                    configurationKey={configurationKey}
                    source={source}
                    fromList={isList}
                    menuInsert={menuInsert}
                    refusal={refusal}
                />
            )}
        </>
    );
}

interface InsertMenuFooterProps {
    insertable: InsertableOut;
    /** The saved part the menu is open on. */
    savedPart: SavedPart | undefined;
    /** Whether the part is saved at all, for the log. */
    isSaved: boolean;
    selection?: PartialSelection;
    /** Undefined until the panel settles, or for a part with nothing to configure. */
    report: SelectionReport | undefined;
    onResetSelection: (selection: PartialSelection) => void;
    onSaved: (savedPartId: string) => void;
    configurationKey: ConfigurationKey;
    /** Where the insert began, which the menu and the buttons both record. */
    source: UseSource;
    /** The configuration came from the list, which the buttons record. */
    fromList: boolean;
    menuInsert: MenuInsert | undefined;
    /** Why the part can't be built, which disables the buttons. */
    refusal: string | undefined;
}

/** Saving and the row's own menu, then the buttons that do the inserting. */
function InsertMenuFooter(props: InsertMenuFooterProps): ReactNode {
    const {
        insertable,
        savedPart,
        isSaved,
        selection,
        report,
        onResetSelection,
        onSaved,
        configurationKey,
        source,
        fromList,
        menuInsert,
        refusal
    } = props;
    const hasOpenedReport = useHasSeenHint(Hint.OPENED_REPORT_ISSUE);
    const markReportOpened = useMarkHintSeen(Hint.OPENED_REPORT_ISSUE);
    return (
        <AppModalFooter>
            <Group gap={4}>
                <RequireSignIn>
                    <SavePopover
                        insertable={insertable}
                        savedPart={savedPart}
                        report={report}
                        onSaved={onSaved}
                    />
                </RequireSignIn>
                {insertable.isConfigurable && (
                    <ResetConfigurationButton
                        savedPart={
                            // A replaced part's save has no configuration of this one yet
                            savedPart?.insertableId === insertable.id
                                ? savedPart
                                : undefined
                        }
                        report={report}
                        onReset={onResetSelection}
                    />
                )}
                <MenuButton
                    large
                    wide
                    isNew={!hasOpenedReport}
                    onClose={markReportOpened}
                >
                    <InsertableMenuItems
                        isSaved={isSaved}
                        insertable={insertable}
                        inInsertMenu
                        report={report}
                        selection={selection}
                        configurationKey={configurationKey}
                        source={source}
                    />
                </MenuButton>
            </Group>
            {menuInsert && <InsertButton {...menuInsert} />}
            <DownloadStepButton
                insertable={insertable}
                selection={selection}
                isSaved={isSaved}
                source={source}
                fromList={fromList}
                refusal={refusal}
            />
        </AppModalFooter>
    );
}

interface MenuInsertOptions {
    insertable: InsertableOut;
    selection?: PartialSelection;
    isSaved: boolean;
    source: UseSource;
    fromList: boolean;
    /** Why the part can't be built. */
    refusal: string | undefined;
    onInsert: () => void;
}

interface MenuInsert {
    label: string;
    /** Undefined while held: by a part that can't be built, Onshape's limit, or for something to fasten to. */
    insert?: () => void;
    isLoading: boolean;
    /** Why it waits. */
    hold?: string;
}

/** What a mode with nothing picked waits for. */
function missingPick(mode: FastenMode): string | undefined {
    switch (mode) {
        case FastenMode.EDGES:
            return m.fastenSelectEdge();
        case FastenMode.FACES:
            return m.fastenSelectFace();
        case FastenMode.OFF:
        case FastenMode.AFTER_INSERT:
            return undefined;
    }
}

/** Inserting what the menu is set to; undefined standalone, where there is nothing to insert into. */
function useMenuInsert(options: MenuInsertOptions): MenuInsert | undefined {
    const {
        insertable,
        selection,
        isSaved,
        source,
        fromList,
        refusal,
        onInsert
    } = options;

    const targetElementType = useTargetElementType();
    const insertMutation = useInsertMutation(insertable, selection, {
        isSaved,
        source,
        fromList
    });
    const fastenMode = useFastenMode();
    const hasTargets = useFastenPicks((state) => state.targets.length > 0);
    const showFastenCircularEdgesTip = useFastenCircularEdgesTip();
    const isLoadingConfiguration = useIsFetchingConfiguration(
        insertable.id,
        insertable.microversionId
    );
    const canFasten = useCanFasten(insertable);
    const rateLimitHold = useRateLimitHold(HoldScope.INSERT);
    const cadHost = useCadHost();
    const cadInsert = useCadInsertMutation(insertable, selection, {
        source,
        fromList
    });

    if (cadHost) {
        const insert = () => {
            cadInsert.mutate();
            onInsert();
        };
        return {
            label: m.insertMenuInsert(),
            insert: refusal ? undefined : insert,
            isLoading: isLoadingConfiguration || cadInsert.isPending,
            hold: refusal
        };
    }
    if (!targetElementType) {
        return undefined;
    }
    const pickHold =
        canFasten && !hasTargets ? missingPick(fastenMode) : undefined;
    const hold = refusal ?? rateLimitHold ?? pickHold;
    const fasten = canFasten && fastenMode !== FastenMode.OFF;
    const insert = () => {
        insertMutation.mutate(fasten);
        showFastenCircularEdgesTip(fasten);
        onInsert();
    };
    return {
        label:
            targetElementType === ElementType.ASSEMBLY
                ? m.insertMenuInsert()
                : m.insertMenuDerive(),
        insert: hold ? undefined : insert,
        isLoading: isLoadingConfiguration || insertMutation.isPending,
        hold
    };
}

function InsertButton(props: MenuInsert): ReactNode {
    const { label, insert, isLoading, hold } = props;
    return (
        <Tooltip label={hold} disabled={!hold}>
            {/* data-disabled, so the wait still shows on hover. */}
            <Button
                // Light would put green on pale green.
                variant="filled"
                leftSection={<PlusIcon />}
                loading={isLoading}
                data-disabled={hold !== undefined || undefined}
                onClick={insert}
            >
                {label}
            </Button>
        </Tooltip>
    );
}
