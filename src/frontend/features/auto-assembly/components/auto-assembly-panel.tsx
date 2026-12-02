import { ActionIcon, Button, Stack, Tooltip } from "@mantine/core";
import { ArrowsDownUpIcon } from "@phosphor-icons/react";
import { useDemoReadOnly } from "../../../lib/onshape-params";
import { usePartPreview } from "../../preview/queries";
import { type ReactNode, useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { Program } from "@backend/features/auto-assembly/catalog";
import {
    AssemblyJobState,
    type AutoAssemblyIn,
    FastenerMode,
    FLIP_SCREWS_KEY,
    type PickCheckIn,
    SelectionMode,
    StopCondition
} from "@backend/features/auto-assembly/contract";
import {
    type FastenerSet,
    headForHole,
    settleScrew,
    StudioInput
} from "@backend/features/auto-assembly/studios";
import { type ElementPath } from "@backend/lib/onshape/path";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../../components/app-notice";
import { StatusIcon } from "../../../components/status-icon";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { ParameterGrid } from "../../../components/parameter-input";
import { PanelFooter } from "../../../components/panel-footer";
import { showInfoToast } from "../../../lib/notifications";
import { QueryList } from "../../../components/query-list";
import {
    isBody,
    isEdge,
    isFace,
    onUnfocusedPick,
    type OnshapeSelection,
    selectionKey,
    toSelectedEntities,
    useOnshapeSelection
} from "../../../lib/selection";
import {
    CIRCULAR_EDGES,
    PLANAR_FACES,
    SOLID_BODIES
} from "../../../lib/messages";
import { fastenerOptions, selectionMode, settleChoices } from "../options";
import { toVendorPreferences } from "@backend/features/teams/contract";
import { useCurrentTeamSettings } from "../../teams/queries";
import { FormInput } from "../parameters";
import {
    useAssemblyJobQuery,
    useFastenerSetQuery,
    useInsertMutation,
    usePickProblems,
    usePrepareHoles
} from "../queries";
import { specifiedKey, useAutoAssemblyStore } from "../store";
import { FastenerOptionsForm, FormInputRow } from "./fastener-options-form";
import { LastRunCallout } from "./last-run-callout";
import { m } from "../../../paraglide/messages";
import {
    FullWidthRow,
    ParameterGroup
} from "../../../components/parameter-group";

interface AutoAssemblyPanelProps {
    assembly: ElementPath;
}

/** The form, once the fasteners the library loaded are read. */
export function AutoAssemblyPanel(props: AutoAssemblyPanelProps): ReactNode {
    const { assembly } = props;
    const { data: set, isPending, isError, error } = useFastenerSetQuery();
    usePrepareHoles(assembly);

    if (isPending) {
        return <PageLoading title={m.autoAssemblyFastenersLoading()} />;
    }
    if (isError) {
        return (
            <PageError title={m.autoAssemblyFastenersFailed()} error={error} />
        );
    }
    if (!set) {
        return (
            <PageNotice
                icon={
                    <StatusIcon status={Status.WARNING} size={IconSize.PAGE} />
                }
                title={m.autoAssemblyNoFastenersTitle()}
            />
        );
    }
    return <AutoAssemblyForm assembly={assembly} set={set} />;
}

/** One toast at a time, the latest change's. */
const SCREW_FOLLOWED_TOAST_ID = "auto-assembly-screw-followed";

/** One toast however many picks land outside a list. */
const ACTIVATE_LIST_TOAST_ID = "auto-assembly-activate-list";

interface FirstList {
    label: () => string;
    accepts: (selection: OnshapeSelection) => boolean;
}

/** The list each way of selecting starts with, the one people pick into. */
function firstList(mode: SelectionMode): FirstList {
    switch (mode) {
        case SelectionMode.FACES:
            return { label: m.autoAssemblyFaces, accepts: isFace };
        case SelectionMode.LOCATIONS:
            return { label: m.autoAssemblyCircularEdges, accepts: isEdge };
        case SelectionMode.SCREWS:
            return { label: m.autoAssemblyScrewsToUpdate, accepts: isBody };
    }
}

/** Follows what's picked, and says so where the screw's type or size changed. */
function followAndAnnounce(
    set: FastenerSet,
    followScrew: (screw: Record<string, string>) => void,
    changes: Record<string, string>
): void {
    const settledScrew = () =>
        settleScrew(set, useAutoAssemblyStore.getState().screw);
    const before = settledScrew();
    followScrew(changes);
    const after = settledScrew();
    const message = screwFollowedMessage(
        before.head !== after.head,
        before.size !== after.size
    );
    if (message) {
        showInfoToast(message, { id: SCREW_FOLLOWED_TOAST_ID });
    }
}

function screwFollowedMessage(
    isTypeChanged: boolean,
    isSizeChanged: boolean
): string | undefined {
    if (isTypeChanged && isSizeChanged) {
        return m.autoAssemblyScrewTypeAndSizeUpdated();
    }
    if (isTypeChanged) {
        return m.autoAssemblyScrewTypeUpdated();
    }
    if (isSizeChanged) {
        return m.autoAssemblyScrewSizeUpdated();
    }
    return undefined;
}

interface AutoAssemblyFormProps {
    assembly: ElementPath;
    set: FastenerSet;
}

/** How the last run went, what to fasten with, and what to fasten. */
function AutoAssemblyForm(props: AutoAssemblyFormProps): ReactNode {
    const { assembly, set } = props;
    const choices = useAutoAssemblyStore(
        useShallow((state) => ({
            form: state.form,
            mode: state.mode,
            screw: state.screw,
            parts: state.parts,
            added: state.added
        }))
    );
    const targets = useAutoAssemblyStore((state) => state.targets);
    const excluded = useAutoAssemblyStore((state) => state.excluded);
    const replaced = useAutoAssemblyStore((state) => state.replaced);
    const stopFace = useAutoAssemblyStore((state) => state.stopFace);
    const flipped = useAutoAssemblyStore((state) => state.flipped);
    const flipScrews = useAutoAssemblyStore((state) => state.flipScrews);
    const toggleFlip = useAutoAssemblyStore((state) => state.toggleFlip);
    const specified = useAutoAssemblyStore((state) => state.specified);
    const setTargets = useAutoAssemblyStore((state) => state.setTargets);
    const setExcluded = useAutoAssemblyStore((state) => state.setExcluded);
    const setReplaced = useAutoAssemblyStore((state) => state.setReplaced);
    const followScrew = useAutoAssemblyStore((state) => state.followScrew);
    const followParts = useAutoAssemblyStore((state) => state.followParts);
    const open = useAutoAssemblyStore((state) => state.open);
    const finishRun = useAutoAssemblyStore((state) => state.finishRun);
    const { data: job } = useAssemblyJobQuery(assembly);
    const insertMutation = useInsertMutation(assembly);
    const readOnly = useDemoReadOnly();
    const teamSettings = useCurrentTeamSettings();
    const settled = useMemo(
        () => settleChoices(set, choices, toVendorPreferences(teamSettings)),
        [set, choices, teamSettings]
    );
    const mode = selectionMode(settled);
    const isFaces = mode === SelectionMode.FACES;
    const isScrews = mode === SelectionMode.SCREWS;
    const isStopFace =
        settled.mode === FastenerMode.AUTOMATIC &&
        settled.form[FormInput.STOP] === StopCondition.FACE;
    // Only the lists showing
    const picks = useMemo(
        () => ({
            targets: isScrews ? [] : toSelectedEntities(targets),
            excluded: isFaces ? toSelectedEntities(excluded) : [],
            replaced: isScrews ? toSelectedEntities(replaced) : [],
            ...(isStopFace && stopFace.length > 0
                ? { stopFace: toSelectedEntities(stopFace)[0] }
                : {}),
            // Sent only when something is flipped, as a run without flips always was
            ...(!isScrews && flipped.length > 0
                ? {
                      flipped: toSelectedEntities(
                          targets.filter((target) =>
                              flipped.includes(selectionKey(target))
                          )
                      )
                  }
                : {}),
            ...(isScrews && flipScrews ? { flipScrews: true } : {})
        }),
        [
            isFaces,
            isScrews,
            isStopFace,
            targets,
            excluded,
            replaced,
            stopFace,
            flipped,
            flipScrews
        ]
    );
    const pickCount =
        picks.targets.length + picks.excluded.length + picks.replaced.length;
    const isFtc = settled.form[FormInput.PROGRAM] === Program.FTC;
    // What the picks still set, so the check holds back problems the follow is about to change
    const followed = useMemo(
        () =>
            Object.values(StudioInput).filter(
                (id) => !specified.includes(specifiedKey("screw", id))
            ),
        [specified]
    );
    const checkBody = useMemo(
        (): PickCheckIn | undefined =>
            pickCount === 0
                ? undefined
                : {
                      assembly,
                      selectionMode: mode,
                      ...picks,
                      options: isFtc ? undefined : fastenerOptions(settled),
                      followed
                  },
        [assembly, mode, isFtc, settled, picks, pickCount, followed]
    );
    const {
        problems,
        holeSize,
        isHoleCountersunk,
        existingScrew,
        isChecking,
        hold,
        previews,
        flips
    } = usePickProblems(checkBody);
    const previewFlips = useMemo(
        () => ({ handles: flips ?? [], onFlip: toggleFlip }),
        [flips, toggleFlip]
    );
    // Only a planned check has previews to wait for
    usePartPreview(
        previews,
        isChecking && checkBody?.options !== undefined,
        previewFlips
    );

    // Opened afresh, as an Onshape feature dialog: nothing set by hand yet
    useEffect(open, [open]);

    // The screw follows the first hole picked, but for what's specified, as an Onshape feature's editing logic does
    useEffect(() => {
        if (!holeSize) {
            return;
        }
        const { screw } = useAutoAssemblyStore.getState();
        const head =
            isHoleCountersunk === undefined
                ? undefined
                : headForHole(
                      set,
                      settleScrew(set, screw).head,
                      isHoleCountersunk
                  );
        followAndAnnounce(set, followScrew, {
            [StudioInput.SIZE]: holeSize,
            ...(head ? { [StudioInput.HEAD]: head } : {})
        });
    }, [holeSize, isHoleCountersunk, set, followScrew]);
    useEffect(() => {
        if (existingScrew) {
            // The screw first: a new vendor moves every part to it
            followAndAnnounce(set, followScrew, existingScrew.screw);
            followParts(existingScrew);
        }
    }, [existingScrew, set, followScrew, followParts]);

    const isRunning = job?.state === AssemblyJobState.RUNNING;
    const flipButton = (key: string, isFlipped: boolean) => (
        <FlipButton
            isFlipped={isFlipped}
            onClick={() => {
                toggleFlip(key);
            }}
        />
    );
    const problem = (entity: OnshapeSelection) =>
        problems.get(selectionKey(entity));
    // Every hole or screw picked has an error, so a run would fasten nothing
    const fastened = isScrews ? replaced : targets;
    const isNothingToFasten =
        !isChecking &&
        fastened.length > 0 &&
        fastened.every((entity) => problem(entity)?.status === Status.ERROR);

    // A pick in Onshape with no list taking it goes nowhere, which reads as selection not working
    useEffect(
        () =>
            onUnfocusedPick((added) => {
                const list = firstList(mode);
                if (added.some(list.accepts)) {
                    showInfoToast(
                        m.autoAssemblyActivateList({
                            list: list.label().toLocaleLowerCase()
                        }),
                        { id: ACTIVATE_LIST_TOAST_ID }
                    );
                }
            }),
        [mode]
    );

    const insert = () => {
        const body: AutoAssemblyIn = {
            assembly,
            selectionMode: mode,
            ...picks,
            options: fastenerOptions(settled)
        };
        useOnshapeSelection.getState().finishSelecting();
        insertMutation.mutate(body, { onSuccess: finishRun });
    };

    return (
        <>
            <Stack gap="md" p="md">
                <LastRunCallout assembly={assembly} />
                {hold && <Callout status={Status.ERROR} text={hold} />}
                <ParameterGrid>
                    <ParameterGroup title={m.autoAssemblySelections()}>
                        <FormInputRow
                            id={FormInput.SELECT_BY}
                            settled={settled}
                        />
                        {mode === SelectionMode.FACES && (
                            <>
                                <FullWidthRow>
                                    <QueryList
                                        id="auto-assembly-faces"
                                        autoFocus
                                        label={m.autoAssemblyFaces()}
                                        entities={targets}
                                        onChange={setTargets}
                                        accepts={isFace}
                                        filter={PLANAR_FACES}
                                        problem={problem}
                                        isChecking={isChecking}
                                        rowSection={(entity) =>
                                            flipButton(
                                                selectionKey(entity),
                                                flipped.includes(
                                                    selectionKey(entity)
                                                )
                                            )
                                        }
                                    />
                                </FullWidthRow>
                                <FullWidthRow>
                                    <QueryList
                                        id="auto-assembly-excluded"
                                        label={m.autoAssemblyEdgesToExclude()}
                                        entities={excluded}
                                        onChange={setExcluded}
                                        accepts={isEdge}
                                        filter={CIRCULAR_EDGES}
                                        problem={problem}
                                        isChecking={isChecking}
                                    />
                                </FullWidthRow>
                            </>
                        )}
                        {mode === SelectionMode.LOCATIONS && (
                            <FullWidthRow>
                                <QueryList
                                    id="auto-assembly-locations"
                                    autoFocus
                                    label={m.autoAssemblyCircularEdges()}
                                    entities={targets}
                                    onChange={setTargets}
                                    accepts={isEdge}
                                    filter={CIRCULAR_EDGES}
                                    problem={problem}
                                    isChecking={isChecking}
                                    rowSection={(entity) =>
                                        flipButton(
                                            selectionKey(entity),
                                            flipped.includes(
                                                selectionKey(entity)
                                            )
                                        )
                                    }
                                />
                            </FullWidthRow>
                        )}
                        {mode === SelectionMode.SCREWS && (
                            <FullWidthRow>
                                <QueryList
                                    id="auto-assembly-replaced"
                                    autoFocus
                                    label={m.autoAssemblyScrewsToUpdate()}
                                    entities={replaced}
                                    onChange={setReplaced}
                                    accepts={isBody}
                                    filter={SOLID_BODIES}
                                    problem={problem}
                                    isChecking={isChecking}
                                    rowSection={() =>
                                        flipButton(FLIP_SCREWS_KEY, flipScrews)
                                    }
                                    describe={(_entity, index) =>
                                        m.autoAssemblyScrewRow({
                                            index: index + 1
                                        })
                                    }
                                />
                            </FullWidthRow>
                        )}
                    </ParameterGroup>
                    <FastenerOptionsForm
                        settled={settled}
                        problem={problem}
                        isChecking={isChecking}
                    />
                </ParameterGrid>
            </Stack>
            <PanelFooter>
                <Tooltip label={readOnly} disabled={!readOnly}>
                    <Button
                        fullWidth
                        disabled={
                            readOnly !== undefined ||
                            isFtc ||
                            picks.targets.length + picks.replaced.length ===
                                0 ||
                            isNothingToFasten ||
                            (isStopFace && !picks.stopFace) ||
                            isRunning ||
                            hold !== undefined ||
                            insertMutation.isPending
                        }
                        loading={insertMutation.isPending}
                        onClick={insert}
                    >
                        {isScrews
                            ? m.autoAssemblyReplace()
                            : m.autoAssemblyInsert()}
                    </Button>
                </Tooltip>
            </PanelFooter>
        </>
    );
}

interface FlipButtonProps {
    isFlipped: boolean;
    onClick: () => void;
}

/** Onshape's opposite direction toggle: lit while flipped. */
function FlipButton(props: FlipButtonProps): ReactNode {
    const { isFlipped, onClick } = props;
    return (
        <Tooltip label={m.autoAssemblyFlip()}>
            <ActionIcon
                variant={isFlipped ? "light" : "subtle"}
                color={isFlipped ? StatusColor.INFO : StatusColor.NEUTRAL}
                size="sm"
                onClick={(event) => {
                    event.stopPropagation();
                    onClick();
                }}
            >
                <ArrowsDownUpIcon size={IconSize.TINY} />
            </ActionIcon>
        </Tooltip>
    );
}
