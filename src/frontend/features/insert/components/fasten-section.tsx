import {
    Box,
    Group,
    SegmentedControl,
    Stack,
    Text,
    useMantineTheme
} from "@mantine/core";
import { ReactNode, useEffect, useMemo } from "react";
import { InsertableOut } from "@backend/features/library/contract";
import {
    type PickCheckIn,
    SelectionMode
} from "@backend/features/auto-assembly/contract";
import {
    type EnumParameter,
    ParameterType
} from "@backend/features/configurations/contract";
import { FullWidthRow } from "../../../components/parameter-group";
import { InfoTooltip } from "../../../components/info-tooltip";
import {
    ParameterGrid,
    ParameterInput
} from "../../../components/parameter-input";
import { QueryList } from "../../../components/query-list";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { CIRCULAR_EDGES } from "../../../lib/messages";
import { useTargetAssembly } from "../../../lib/onshape-params";
import {
    isEdge,
    type OnshapeSelection,
    selectionKey,
    toSelectedEntities
} from "../../../lib/selection";
import styles from "../../../lib/styles.module.css";
import { updateUiState, useUiState } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import { usePickProblems } from "../../auto-assembly/queries";
import { useCanFasten } from "../insert-hooks";
import {
    acceptsTarget,
    chooseFastenMode,
    FastenMode,
    stopPicking,
    targetFilter,
    FASTEN_EXCLUDED_LIST,
    FASTEN_TARGETS_LIST,
    setFastenExcluded,
    setFastenTargets,
    useFastenMode,
    useFastenPicks,
    useFastenPicksForMode
} from "../fasten-picks";

const SELECT_BY: EnumParameter = {
    type: ParameterType.ENUM,
    id: "placement-select-by",
    name: m.placementSelectBy(),
    default: SelectionMode.LOCATIONS,
    options: [
        { id: SelectionMode.LOCATIONS, name: m.fastenCircularEdges() },
        { id: SelectionMode.FACES, name: m.fastenFaces() }
    ],
    optionConditions: []
};

const PARAMETERS = [SELECT_BY];

interface FastenSectionProps {
    insertable: InsertableOut;
}

/**
 * Pinned above the insert menu's footer: how an insert into the open assembly
 * fastens the part, and what it fastens to. Nothing for a part that can't
 * fasten.
 */
export function FastenSection(props: FastenSectionProps): ReactNode {
    const canFasten = useCanFasten(props.insertable);
    const mode = useFastenMode();
    const { primaryColor } = useMantineTheme();

    // The next menu starts from what's picked
    useEffect(() => stopPicking, []);

    if (!canFasten) {
        return null;
    }
    const isAfterInsert = mode === FastenMode.AFTER_INSERT;
    const selectionMode =
        mode === FastenMode.FACES
            ? SelectionMode.FACES
            : SelectionMode.LOCATIONS;

    const onTargetsChange = (targets: OnshapeSelection[]) => {
        // An edge picked after Faces was last used turns on Edges
        updateUiState({ fastenSelectionMode: selectionMode });
        setFastenTargets(targets);
    };

    return (
        <Stack
            p="sm"
            gap="sm"
            // In a short panel the configuration shrinks first, then its picks scroll
            flex="0 0.001 auto"
            mih={0}
            mah="30dvh"
            className={`${styles.frame} ${styles.dividerTop}`}
        >
            <Group gap="xs" wrap="wrap" className={styles.noShrink}>
                <Text size="sm" fw={600}>
                    {m.placementFasten()}
                </Text>
                <InfoTooltip
                    label={m.fastenModeInfo()}
                    className={styles.titleIcon}
                />
                <SegmentedControl
                    size="xs"
                    // Onto its own line where it would be clipped
                    flex="1 0 auto"
                    color={primaryColor}
                    autoContrast
                    value={mode}
                    onChange={chooseFastenMode}
                    data={[
                        { value: FastenMode.OFF, label: m.fastenModeOff() },
                        {
                            value: FastenMode.AFTER_INSERT,
                            label: m.fastenModeAfterInsert()
                        },
                        { value: FastenMode.EDGES, label: m.fastenModeEdges() },
                        { value: FastenMode.FACES, label: m.fastenFaces() }
                    ]}
                />
            </Group>
            {mode !== FastenMode.OFF && (
                // Hidden by display alone: its list still takes picks, which turn on Edges
                <Box
                    display={isAfterInsert ? "none" : undefined}
                    mih={0}
                    style={{ overflowY: "auto" }}
                >
                    <ParameterGrid>
                        <FastenLists
                            mode={selectionMode}
                            onTargetsChange={onTargetsChange}
                        />
                    </ParameterGrid>
                </Box>
            )}
        </Stack>
    );
}

/** Preselection's picks: how they're picked, and the query lists taking them. */
export function FastenPicks(): ReactNode {
    const mode = useUiState((state) => state.fastenSelectionMode);
    return (
        <>
            <ParameterInput
                parameter={SELECT_BY}
                value={mode}
                selection={{}}
                parameters={PARAMETERS}
                onValueChange={(value) =>
                    value !== undefined &&
                    updateUiState({
                        fastenSelectionMode: value as SelectionMode
                    })
                }
            />
            <FastenLists mode={mode} onTargetsChange={setFastenTargets} />
        </>
    );
}

interface FastenListsProps {
    mode: SelectionMode;
    onTargetsChange: (targets: OnshapeSelection[]) => void;
}

/** The query lists of what an insert and fasten mates to. */
function FastenLists(props: FastenListsProps): ReactNode {
    const { mode, onTargetsChange } = props;
    const assembly = useTargetAssembly();
    const targets = useFastenPicks((state) => state.targets);
    const excluded = useFastenPicks((state) => state.excluded);
    const isFaces = mode === SelectionMode.FACES;
    const checkBody = useMemo(
        (): PickCheckIn | undefined =>
            !assembly ||
            assembly.instanceType !== "w" ||
            targets.length + excluded.length === 0
                ? undefined
                : {
                      assembly: {
                          documentId: assembly.documentId,
                          instanceType: assembly.instanceType,
                          instanceId: assembly.instanceId,
                          elementId: assembly.elementId
                      },
                      selectionMode: mode,
                      targets: toSelectedEntities(targets),
                      excluded: isFaces ? toSelectedEntities(excluded) : [],
                      replaced: []
                  },
        [assembly, mode, isFaces, targets, excluded]
    );
    const { problems, isChecking, hold } = usePickProblems(checkBody);
    useFastenPicksForMode(mode);

    const problem = (entity: OnshapeSelection) =>
        problems.get(selectionKey(entity));

    return (
        <>
            {hold && (
                <FullWidthRow>
                    <Callout status={Status.ERROR} text={hold} />
                </FullWidthRow>
            )}
            <FullWidthRow>
                <QueryList
                    id={FASTEN_TARGETS_LIST}
                    // Picks before an insert are whatever's selected; limiting them would get in the way
                    isPassive
                    label={isFaces ? m.fastenFaces() : m.fastenCircularEdges()}
                    entities={targets}
                    onChange={onTargetsChange}
                    accepts={acceptsTarget(mode)}
                    filter={targetFilter(mode)}
                    autoFocus
                    problem={problem}
                    isChecking={isChecking}
                />
            </FullWidthRow>
            {isFaces && (
                <FullWidthRow>
                    <QueryList
                        id={FASTEN_EXCLUDED_LIST}
                        isPassive
                        label={m.fastenEdgesToExclude()}
                        entities={excluded}
                        onChange={setFastenExcluded}
                        accepts={isEdge}
                        filter={CIRCULAR_EDGES}
                        problem={problem}
                        isChecking={isChecking}
                    />
                </FullWidthRow>
            )}
        </>
    );
}
