import { Accordion, ScrollArea, Text } from "@mantine/core";
import { CheckSquareIcon, SquareIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type {
    AssemblyScene,
    ParameterValue,
    SceneParameter
} from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { enteredLength, parameterName, parameterText } from "../parameter-text";
import styles from "./parameters-window.module.css";
import { ViewerWindow } from "./viewer-window";

interface ParametersWindowProps {
    /** Of what was made. */
    name: string;
    parameters: readonly SceneParameter[];
    units: AssemblyScene["units"];
    onClose: () => void;
}

/** What a part was made with, laid out as Onshape's feature dialog is. */
export function ParametersWindow(props: ParametersWindowProps): ReactNode {
    const { name, parameters, units, onClose } = props;
    const groups = Map.groupBy(parameters, groupOf);
    const rowsOf = (group: string | undefined) =>
        groups
            .get(group)
            ?.map((parameter) => (
                <ParameterRow
                    key={JSON.stringify(parameter)}
                    parameter={parameter}
                    units={units}
                />
            ));
    const titles = [...groups.keys()].filter((group) => group !== undefined);
    return (
        <ViewerWindow
            name="parameters"
            width="20rem"
            // Beside the list, as Onshape's dialog is
            initialPlace={{ top: 112, left: 400 }}
            title={
                <div>
                    <Text fw={FontWeight.SEMI_BOLD}>
                        {m.assemblyViewerParameters()}
                    </Text>
                    <Text fz="sm" lineClamp={2}>
                        {name}
                    </Text>
                </div>
            }
            onClose={onClose}
        >
            <ScrollArea.Autosize mah="50dvh" type="auto">
                {groups.has(undefined) && (
                    <div className={styles.rows}>{rowsOf(undefined)}</div>
                )}
                <Accordion
                    // Starts again with everything open for another part
                    key={titles.join()}
                    multiple
                    defaultValue={titles}
                    chevronPosition="left"
                    classNames={{
                        control: styles.group,
                        label: styles.groupLabel,
                        content: styles.rows
                    }}
                >
                    {titles.map((title) => (
                        <Accordion.Item key={title} value={title}>
                            <Accordion.Control>{title}</Accordion.Control>
                            <Accordion.Panel>{rowsOf(title)}</Accordion.Panel>
                        </Accordion.Item>
                    ))}
                </Accordion>
            </ScrollArea.Autosize>
        </ViewerWindow>
    );
}

function groupOf(parameter: SceneParameter): string | undefined {
    if ("hole" in parameter) return m.assemblyViewerGroupHoles();
    const group = "group" in parameter ? parameter.group : undefined;
    if (group === undefined) return undefined;
    return group === "lightening"
        ? m.assemblyViewerGroupLightening()
        : m.assemblyViewerGroupLayer({ number: group.layer });
}

interface ParameterRowProps {
    parameter: SceneParameter;
    units: AssemblyScene["units"];
}

function ParameterRow(props: ParameterRowProps): ReactNode {
    const { parameter, units } = props;
    if ("hole" in parameter) {
        const { meters, tap, count } = parameter.hole;
        const diameter = enteredLength(meters, units);
        return (
            <div className={styles.row}>
                <span>
                    {tap
                        ? m.assemblyViewerTappedHole({ diameter, tap })
                        : diameter}
                </span>
                <span className={styles.value}>
                    {m.assemblyViewerHoleCount({ count })}
                </span>
            </div>
        );
    }
    const label =
        "field" in parameter ? parameterName(parameter.field) : parameter.name;
    return (
        <div className={styles.row}>
            <span>{label}</span>
            <ParameterField value={parameter.value} units={units} />
        </div>
    );
}

interface ParameterFieldProps {
    value: ParameterValue;
    units: AssemblyScene["units"];
}

function ParameterField(props: ParameterFieldProps): ReactNode {
    const { value, units } = props;
    if ("isOn" in value) {
        const Icon = value.isOn ? CheckSquareIcon : SquareIcon;
        return <Icon size={IconSize.SMALL} />;
    }
    return <span className={styles.value}>{parameterText(value, units)}</span>;
}
