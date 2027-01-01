import { type ReactNode, useEffect, useState } from "react";
import { Badge, Box, Button, Collapse, Group } from "@mantine/core";
import {
    CheckIcon,
    PencilSimpleIcon,
    PlugsConnectedIcon,
    PlusIcon,
    PuzzlePieceIcon,
    TargetIcon
} from "@phosphor-icons/react";
import { AssemblyJobState } from "@backend/features/auto-assembly/contract";
import { CadHost } from "@backend/features/cad/contract";
import { type ElementPath } from "@backend/lib/onshape/path";
import { useIsSignedIn } from "../features/auth/access-level";
import { openAssembleDialog } from "../features/auto-assembly/open-assemble-dialog";
import { useAssemblyJobQuery } from "../features/auto-assembly/queries";
import { SendToAsterButton } from "../features/cad/components/send-to-aster-button";
import { EditPartsPicker } from "../features/edit-parts/components/edit-parts-picker";
import {
    EDIT_PARTS_LIST,
    setEditParts
} from "../features/edit-parts/edit-picks";
import {
    type InsertLocation,
    useAddInsertLocationMutation,
    useInsertLocation
} from "../features/insert-location/queries";
import { FastenPicks } from "../features/insert/components/fasten-section";
import {
    clearFastenPicks,
    FASTEN_TARGETS_LIST,
    useFastenPicks
} from "../features/insert/fasten-picks";
import { useCadLaunch } from "../lib/cad-host";
import { useTargetAssembly } from "../lib/onshape-params";
import { useOnshapeSelection } from "../lib/selection";
import { IconSize, StatusColor } from "../lib/style-constants";
import { useUiState } from "../lib/ui-state";
import { m } from "../paraglide/messages";
import styles from "../lib/styles.module.css";
import { ParameterGrid } from "./parameter-input";

const BAR_HEIGHT = 40;

interface ContextBarProps {
    /** Inserting is a library page's; a utility's page places nothing from a row. */
    isLibrary: boolean;
    /** Auto Assembly's page, whose runs that need no picks start here. */
    isAutoAssembly?: boolean;
}

/**
 * The header's last row, in an assembly: on a library page, the actions that
 * work with the Onshape window, each opening its query lists under the bar and
 * starting to select; on Auto Assembly's, its runs that need no picks. In
 * SOLIDWORKS, sending what's open to Aster. Nothing elsewhere.
 */
export function ContextBar(props: ContextBarProps): ReactNode {
    const assembly = useTargetAssembly();
    const isSignedIn = useIsSignedIn();
    const launch = useCadLaunch((state) => state.launch);
    if (launch) {
        return props.isLibrary && launch.host === CadHost.SOLIDWORKS ? (
            <BarRow>
                <SendToAsterButton launch={launch} />
            </BarRow>
        ) : null;
    }
    if (!assembly || !isSignedIn) {
        return null;
    }
    if (props.isLibrary) {
        return <LibraryActions assembly={assembly} />;
    }
    return props.isAutoAssembly ? (
        <AutoAssemblyActions assembly={assembly} />
    ) : null;
}

interface BarRowProps {
    children: ReactNode;
}

function BarRow(props: BarRowProps): ReactNode {
    return (
        <Group
            gap="xs"
            px="sm"
            // Wraps on a narrow panel rather than clipping a button's label
            mih={BAR_HEIGHT}
            py={6}
            wrap="wrap"
            className={`${styles.frame} ${styles.dividerTop}`}
        >
            {props.children}
        </Group>
    );
}

/** What the bar has open under it. */
enum BarAction {
    PRESELECTION = "preselection",
    EDIT = "edit"
}

interface LibraryActionsProps {
    assembly: ElementPath;
}

/** The library's actions, and the one open under them. */
function LibraryActions(props: LibraryActionsProps): ReactNode {
    const { assembly } = props;
    const [open, setOpen] = useState<BarAction>();
    const pickCount = useFastenPicks((state) => state.targets.length);
    const insertLocation = useInsertLocation();
    const isMenuOpen = useUiState(
        (state) => state.openInsertableId !== undefined
    );
    const isPreselecting = open === BarAction.PRESELECTION;
    const isEditing = open === BarAction.EDIT;
    // Added from here, it stays to say so
    const [isAdded, setIsAdded] = useState(false);

    // Finished from the selecting action bar, it closes too
    useEffect(
        () =>
            useOnshapeSelection.subscribe((state, previous) => {
                if (state.isFinished && !previous.isFinished) {
                    setOpen(undefined);
                }
            }),
        []
    );

    const stop = () => {
        useOnshapeSelection.getState().finishSelecting();
        setOpen(undefined);
    };

    const toggle = (action: BarAction, listId: string) => {
        if (open === action) {
            stop();
            return;
        }
        setOpen(action);
        // Clicked, as its list would be: Onshape limits picks to what it takes.
        useOnshapeSelection.getState().activate(listId);
    };

    return (
        <>
            <BarRow>
                <Button
                    size="compact-sm"
                    // The parts that fasten to its picks carry the same icon, in the same color
                    variant={isPreselecting ? "filled" : "light"}
                    leftSection={<PlugsConnectedIcon />}
                    rightSection={
                        pickCount > 0 && (
                            // Mantine's badge sets its own cursor
                            <Badge
                                size="sm"
                                circle
                                style={{ cursor: "inherit" }}
                            >
                                {pickCount}
                            </Badge>
                        )
                    }
                    onClick={() =>
                        toggle(BarAction.PRESELECTION, FASTEN_TARGETS_LIST)
                    }
                >
                    {m.contextBarPreselection()}
                </Button>
                <Button
                    size="compact-sm"
                    variant={isEditing ? "filled" : "light"}
                    leftSection={<PencilSimpleIcon />}
                    onClick={() => toggle(BarAction.EDIT, EDIT_PARTS_LIST)}
                >
                    {m.editPartsButton()}
                </Button>
                {insertLocation &&
                    (isAdded || insertLocation.instanceId === undefined) && (
                        <AddInsertLocationButton
                            insertLocation={insertLocation}
                            isAdded={isAdded}
                            onAdded={() => setIsAdded(true)}
                        />
                    )}
            </BarRow>
            {/* Mounted only while open: nothing is picked to edit in passing. */}
            {isEditing && (
                <Box p="sm" className={styles.frame}>
                    <EditPartsPicker
                        assembly={assembly}
                        onCancel={() => {
                            setEditParts([]);
                            stop();
                        }}
                    />
                </Box>
            )}
            {/* Two lists of the same id would both take picks, so the insert menu's replace these while it's open. */}
            {!isMenuOpen && (
                // Hidden by display alone: its lists take picks while closed, which needs their effects.
                <Collapse
                    expanded={isPreselecting}
                    keepMountedMode="display-none"
                    transitionDuration={0}
                >
                    <Box
                        p="sm"
                        mah="50dvh"
                        className={styles.frame}
                        style={{ overflowY: "auto" }}
                    >
                        <ParameterGrid>
                            <FastenPicks />
                        </ParameterGrid>
                        <Group gap="xs" justify="flex-end" mt="sm">
                            <Button
                                size="compact-sm"
                                variant="default"
                                onClick={() => {
                                    clearFastenPicks();
                                    stop();
                                }}
                            >
                                {m.contextBarCancel()}
                            </Button>
                            <Button size="compact-sm" onClick={stop}>
                                {m.contextBarDone()}
                            </Button>
                        </Group>
                    </Box>
                </Collapse>
            )}
        </>
    );
}

interface AutoAssemblyActionsProps {
    assembly: ElementPath;
}

/** Auto Assembly's runs that act on the whole assembly. */
function AutoAssemblyActions(props: AutoAssemblyActionsProps): ReactNode {
    const { assembly } = props;
    const { data: job } = useAssemblyJobQuery(assembly);
    const isRunning = job?.state === AssemblyJobState.RUNNING;
    return (
        <BarRow>
            <Button
                size="compact-sm"
                variant="light"
                leftSection={<PuzzlePieceIcon />}
                disabled={isRunning}
                onClick={() => openAssembleDialog(assembly)}
            >
                {m.contextBarAssembleFeatureScriptParts()}
            </Button>
        </BarRow>
    );
}

interface AddInsertLocationButtonProps {
    insertLocation: InsertLocation;
    isAdded: boolean;
    onAdded: () => void;
}

/** Adds one, then says it's added in its place. */
function AddInsertLocationButton(
    props: AddInsertLocationButtonProps
): ReactNode {
    const { insertLocation, isAdded, onAdded } = props;
    const addMutation = useAddInsertLocationMutation(insertLocation.target);
    if (isAdded) {
        return (
            <Button
                component="div"
                size="compact-sm"
                variant="light"
                color={StatusColor.SUCCESS}
                leftSection={<CheckIcon />}
            >
                {m.contextBarInsertLocationAdded()}
            </Button>
        );
    }
    return (
        <Button
            size="compact-sm"
            leftSection={<TargetIcon />}
            rightSection={<PlusIcon size={IconSize.TINY} />}
            loading={addMutation.isPending}
            onClick={() =>
                addMutation.mutate(undefined, { onSuccess: onAdded })
            }
        >
            {m.contextBarAddInsertLocation()}
        </Button>
    );
}
