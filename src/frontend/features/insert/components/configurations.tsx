import { Center, Loader } from "@mantine/core";
import {
    type Dispatch,
    ReactNode,
    useCallback,
    useEffect,
    useMemo,
    useRef
} from "react";
import {
    type PartialSelection,
    Selection,
    type ConfigurationKey,
    ConfigurationResult,
    ConfigurationParameter,
    type ParameterGroup,
    ParameterRole,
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
import {
    evaluateCondition,
    isParameterShown
} from "@backend/features/configurations/utils";
import { ParameterGroup as ParameterGroupSection } from "../../../components/parameter-group";
import { useConfigurationQuery } from "../queries";
import { SectionError } from "../../../components/app-notice";
import {
    ParameterGrid,
    ParameterInput
} from "../../../components/parameter-input";
import { withParameterValue } from "../parameter-value";
import {
    useCurrentTeamSettings,
    useVendorPreferences
} from "../../teams/queries";
import { toVendorPreferences } from "@backend/features/teams/contract";
import {
    applyVendorPreferences,
    offeredVendorParameter
} from "@backend/features/teams/vendor-policy";
import { controlledParameters, findColorControl } from "../../teams/color";
import { ColorRow } from "../../teams/components/color-row";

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
        faulty
    } = props;

    const query = useConfigurationQuery(insertableId, microversionId);
    const vendors = useVendorPreferences();
    // Opened at its defaults: the team's preferred vendor fills an untouched
    // Vendor, once the team is known. Read and cleared only by the effect below.
    const opening = useRef(Object.keys(selection ?? {}).length === 0);

    const parameters = query.data?.parameters;
    // A search hit names only its overrides, so fill in the rest and apply the
    // conditions here, rather than each row writing back its own value.
    const whole = useMemo(
        () =>
            parameters
                ? applyVendorPreferences(
                      fillDerivationValues(
                          normalizeSelection(
                              toSelection(selection ?? {}, parameters),
                              parameters
                          ),
                          parameters
                      ),
                      parameters,
                      vendors.preferences,
                      false
                  )
                : undefined,
        [parameters, selection, vendors.preferences]
    );

    // The menu inserts the selection it holds, so settling has to reach it.
    // `sameSelection` stops the loop once normalizeSelection reaches a fixed point.
    useEffect(() => {
        if (!whole || !parameters) return;
        const settled = opening.current
            ? applyVendorPreferences(
                  whole,
                  parameters,
                  vendors.preferences,
                  true
              )
            : whole;
        if (vendors.isSettled) opening.current = false;
        if (!sameSelection(selection, settled)) {
            setSelection(settled);
        }
    }, [
        whole,
        parameters,
        selection,
        setSelection,
        vendors.preferences,
        vendors.isSettled
    ]);

    useReportSelection(query.data, whole, onReport);

    const editSelection = useCallback(
        (newSelection: Selection) => {
            onEdit?.();
            opening.current = false;
            setSelection(newSelection);
        },
        [onEdit, setSelection]
    );

    // A failed fetch also leaves `whole` undefined, so check this first.
    if (query.isError) {
        return (
            <SectionError
                title="Failed to load selection."
                error={query.error}
            />
        );
    }
    if (query.isPending || !whole) {
        return (
            <Center my="md">
                <Loader />
            </Center>
        );
    }

    return (
        <ConfigurationParameters
            configurationResult={query.data}
            isGenerated={isGenerated}
            selection={whole}
            setSelection={editSelection}
            faulty={faulty}
        />
    );
}

interface ConfigurationParametersProps {
    configurationResult: ConfigurationResult;
    isGenerated: boolean;
    selection: Selection;
    setSelection: Dispatch<Selection>;
    faulty?: string[];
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
        faulty
    } = props;
    const teamSettings = useCurrentTeamSettings();
    const teamColors = teamSettings?.colors ?? [];
    const generic = toVendorPreferences(teamSettings).generic;
    const { parameters } = configurationResult;

    const colorControl = useMemo(
        () => findColorControl(parameters),
        [parameters]
    );
    const colorParameters = colorControl
        ? controlledParameters(colorControl)
        : [];

    const toRow = (parameter: ConfigurationParameter) => {
        if (colorControl && parameter === colorParameters[0]) {
            // Hidden with the inputs it stands in for
            if (
                !evaluateCondition(parameter.condition, selection, parameters)
            ) {
                return null;
            }
            return (
                <ColorRow
                    key={parameter.id}
                    control={colorControl}
                    selection={selection}
                    setSelection={setSelection}
                    teamColors={teamColors}
                />
            );
        }
        if (colorParameters.includes(parameter)) return null;
        const offered =
            parameter.role === ParameterRole.VENDOR
                ? offeredVendorParameter(parameter, generic)
                : parameter;
        if (!offered) return null;
        return (
            <ParameterRow
                key={parameter.id}
                parameter={offered}
                isGenerated={isGenerated}
                selection={selection}
                setSelection={setSelection}
                parameters={parameters}
                isFaulty={faulty?.includes(parameter.id)}
            />
        );
    };

    const toRun = ({ group, parameters: members }: ParameterRun) => {
        if (!group) {
            return members.map(toRow);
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
