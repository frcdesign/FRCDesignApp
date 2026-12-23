import { Center, Loader } from "@mantine/core";
import {
    type Dispatch,
    ReactNode,
    useCallback,
    useEffect,
    useMemo
} from "react";
import {
    type PartialSelection,
    Selection,
    type ConfigurationKey,
    ConfigurationResult,
    ConfigurationParameter,
    type ParameterGroup,
    SearchRecord
} from "@backend/features/configurations/contract";
import {
    findRecord,
    normalizeSelection,
    onshapeOverrides,
    sameSelection,
    toKey,
    toSelection,
    toStoredSelection,
    fillDerivationValues
} from "@backend/features/configurations/selection";
import { isParameterShown } from "@backend/features/configurations/utils";
import { ParameterGroup as ParameterGroupSection } from "../../../components/parameter-group";
import { useConfigurationQuery } from "../queries";
import { SectionError } from "../../../components/app-notice";
import {
    ParameterGrid,
    ParameterInput
} from "../../../components/parameter-input";
import { withParameterValue } from "../parameter-value";

/** Reported by the panel, since only it has the parameters. */
export interface SelectionReport {
    /** Whole, and settled against the parameters' conditions. */
    selection: Selection;
    /** What the url keeps. */
    overrides: PartialSelection;
    /** What a saved part keeps: the whole selection, less its derivation variables. */
    stored: PartialSelection;
    /** Names the selection's thumbnail. */
    configurationKey: ConfigurationKey;
    /** The part the selection produces, for the menu's header. */
    record: SearchRecord | undefined;
}

interface ConfigurationWrapperProps {
    insertableId: string;
    microversionId: string;
    /** Built by a part set's FeatureScript, whose colors take an opacity. */
    isGenerated: boolean;
    /** Partial until the parameters load: a search hit names only its own. */
    selection?: PartialSelection;
    setSelection: Dispatch<Selection>;
    onReport?: (report: SelectionReport) => void;
    /** A person changed a row, as opposed to the panel settling on load. */
    onEdit?: () => void;
    /** The ids of the parameters at fault for an error, which are marked. */
    faulty?: string[];
    /** Heads the parameters in no group of their own; none are headed without it. */
    title?: string;
}

function useReportSelection(
    result: ConfigurationResult | undefined,
    selection: Selection | undefined,
    onReport?: (report: SelectionReport) => void
) {
    useEffect(() => {
        if (!result || !selection) {
            return;
        }
        onReport?.({
            selection,
            overrides: toStoredSelection(
                onshapeOverrides(selection, result.parameters),
                result.parameters
            ),
            stored: toStoredSelection(selection, result.parameters),
            configurationKey: toKey(selection, result.parameters),
            record: findRecord(selection, result.records)
        });
    }, [result, selection, onReport]);
}

export function ConfigurationWrapper(
    props: ConfigurationWrapperProps
): ReactNode {
    const {
        insertableId,
        microversionId,
        isGenerated,
        selection,
        setSelection,
        onReport,
        onEdit,
        faulty,
        title
    } = props;

    const query = useConfigurationQuery(insertableId, microversionId);

    const parameters = query.data?.parameters;
    // A search hit names only its overrides, so fill in the rest and apply the
    // conditions here, rather than each row writing back its own value.
    const whole = useMemo(
        () =>
            parameters
                ? fillDerivationValues(
                      normalizeSelection(
                          toSelection(selection ?? {}, parameters),
                          parameters
                      ),
                      parameters
                  )
                : undefined,
        [parameters, selection]
    );

    // The menu inserts the selection it holds, so settling has to reach it.
    // `sameSelection` stops the loop once normalizeSelection reaches a fixed point.
    useEffect(() => {
        if (whole && !sameSelection(selection, whole)) {
            setSelection(whole);
        }
    }, [whole, selection, setSelection]);

    useReportSelection(query.data, whole, onReport);

    const editSelection = useCallback(
        (newSelection: Selection) => {
            onEdit?.();
            setSelection(newSelection);
        },
        [onEdit, setSelection]
    );

    // A failed fetch also leaves `whole` undefined, so check this first.
    if (query.isError) {
        return (
            <Headed title={title}>
                <SectionError
                    title="Failed to load selection."
                    error={query.error}
                />
            </Headed>
        );
    }
    if (query.isPending || !whole) {
        return (
            <Headed title={title}>
                <Center my="md">
                    <Loader />
                </Center>
            </Headed>
        );
    }

    return (
        <ConfigurationParameters
            configurationResult={query.data}
            isGenerated={isGenerated}
            selection={whole}
            setSelection={editSelection}
            faulty={faulty}
            title={title}
        />
    );
}

interface HeadedProps {
    title: string | undefined;
    children: ReactNode;
}

function Headed(props: HeadedProps): ReactNode {
    const { title, children } = props;
    return title ? (
        <ParameterGroupSection title={title}>{children}</ParameterGroupSection>
    ) : (
        children
    );
}

interface ConfigurationParametersProps {
    configurationResult: ConfigurationResult;
    isGenerated: boolean;
    selection: Selection;
    setSelection: Dispatch<Selection>;
    faulty?: string[];
    title?: string;
}

interface ParameterRun {
    group: ParameterGroup | undefined;
    parameters: ConfigurationParameter[];
}

/** The parameters in order, neighbors of one group together. */
function groupRuns(parameters: ConfigurationParameter[]): ParameterRun[] {
    const runs: ParameterRun[] = [];
    for (const parameter of parameters) {
        const last = runs.at(-1);
        if (last && last.group?.name === parameter.group?.name) {
            last.parameters.push(parameter);
        } else {
            runs.push({ group: parameter.group, parameters: [parameter] });
        }
    }
    return runs;
}

function ConfigurationParameters(
    props: ConfigurationParametersProps
): ReactNode {
    const {
        configurationResult,
        isGenerated,
        selection,
        setSelection,
        faulty,
        title
    } = props;
    const { parameters } = configurationResult;

    const toRow = (parameter: ConfigurationParameter) => (
        <ParameterRow
            key={parameter.id}
            parameter={parameter}
            isGenerated={isGenerated}
            selection={selection}
            setSelection={setSelection}
            parameters={parameters}
            isFaulty={faulty?.includes(parameter.id)}
        />
    );

    const toRun = ({ group, parameters: members }: ParameterRun) => {
        if (!group) {
            return (
                <Headed key={members[0].id} title={title}>
                    {members.map(toRow)}
                </Headed>
            );
        }
        const isShown = members.some((parameter) =>
            isParameterShown(parameter, selection, parameters)
        );
        if (!isShown) return null;
        const driver = members.find(({ id }) => id === group.driver);
        return (
            <ParameterGroupSection
                key={group.name}
                title={group.name}
                checked={driver && selection[driver.id] === "true"}
                onCheckedChange={
                    driver &&
                    ((checked) =>
                        setSelection(
                            withParameterValue(
                                selection,
                                driver,
                                String(checked)
                            )
                        ))
                }
            >
                {members.filter((parameter) => parameter !== driver).map(toRow)}
            </ParameterGroupSection>
        );
    };

    return <ParameterGrid>{groupRuns(parameters).map(toRun)}</ParameterGrid>;
}

interface ParameterRowProps {
    parameter: ConfigurationParameter;
    isGenerated: boolean;
    selection: Selection;
    setSelection: Dispatch<Selection>;
    parameters: ConfigurationParameter[];
    isFaulty?: boolean;
}

/** Its own component so its handler keeps a stable identity. */
function ParameterRow(props: ParameterRowProps): ReactNode {
    const {
        parameter,
        isGenerated,
        selection,
        setSelection,
        parameters,
        isFaulty
    } = props;

    const handleValueChange = useCallback(
        (newValue: string | undefined) => {
            setSelection(withParameterValue(selection, parameter, newValue));
        },
        [parameter, selection, setSelection]
    );

    return (
        <ParameterInput
            parameter={parameter}
            value={selection[parameter.id]}
            selection={selection}
            parameters={parameters}
            onValueChange={handleValueChange}
            withAlpha={isGenerated}
            onSelectionChange={setSelection}
            isFaulty={isFaulty}
        />
    );
}
