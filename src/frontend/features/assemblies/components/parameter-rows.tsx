/** Every kind of parameter an Onshape feature's dialog has, as the app's own controls. */
import {
    ActionIcon,
    Button,
    Checkbox,
    Collapse,
    SegmentedControl,
    Select,
    Text,
    TextInput,
    Tooltip
} from "@mantine/core";
import {
    ArrowsClockwiseIcon,
    ArrowsLeftRightIcon,
    CaretDownIcon,
    CaretRightIcon,
    CompassIcon,
    PlusIcon,
    XIcon
} from "@phosphor-icons/react";
import { createContext, type ReactNode, use, useState } from "react";
import { QuantityType, Unit } from "@backend/features/configurations/enums";
import {
    evaluateExpression,
    type EvaluateOptions,
    valueWithUnits
} from "@backend/features/configurations/input-parser";
import {
    type Dialog,
    type DialogParameter,
    type DialogSettings,
    lookupLevels,
    settingOf,
    type ShownItem,
    shownItems,
    shownOptions,
    type ShownParameter
} from "../../../../../fs/src/cli/dialog.ts";
import type {
    AssemblyScene,
    SceneMount
} from "../../../../../skill/src/assembly/scene.ts";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { trimmed } from "../part-editor";
import styles from "./parameters-window.module.css";

type Units = AssemblyScene["units"];

/** More than this are quicker to search than to scroll. */
const MOST_UNSEARCHED = 10;

interface ParameterRowsProps {
    dialog: Dialog;
    settings: DialogSettings;
    units: Units;
    /** What the part is on, which its feature asks for in Onshape. */
    mounts?: readonly SceneMount[];
    onChange: (settings: DialogSettings) => void;
}

interface DialogValue extends ParameterRowsProps {
    /** The selection that says where the part goes. */
    placedBy?: string;
}

const DialogContext = createContext<DialogValue | undefined>(undefined);

/** A dialog's controls, showing what its choices show. */
export function ParameterRows(props: ParameterRowsProps): ReactNode {
    const { dialog, settings } = props;
    const items = shownItems(dialog, settings);
    const placedBy = selectionsIn(items).at(0)?.key;
    return (
        <DialogContext value={{ ...props, placedBy }}>
            <ItemRows items={items} />
        </DialogContext>
    );
}

function selectionsIn(items: readonly ShownItem[]): ShownParameter[] {
    return items.flatMap((item) => {
        if (item.t === "g") return selectionsIn(item.items);
        return item.parameter.kind === "query" ? [item] : [];
    });
}

/** One parameter's setting, and how to change it. */
function useSetting(key: string) {
    const { dialog, settings, units, onChange } = use(DialogContext)!;
    return {
        dialog,
        settings,
        units,
        value: settingOf(dialog, settings, key),
        set: (value: string) => onChange({ ...settings, [key]: value }),
        onChange
    };
}

function hasHint({ parameter }: ShownParameter, hint: string): boolean {
    return parameter.hints?.includes(hint) ?? false;
}

/** Those shown as a button beside what they change. */
const BUTTON_HINTS = [
    "OPPOSITE_DIRECTION",
    "OPPOSITE_DIRECTION_CIRCULAR",
    "PRIMARY_AXIS",
    "MATE_CONNECTOR_AXIS_TYPE"
];

function isIconButton(item: ShownParameter): boolean {
    const { kind } = item.parameter;
    return (
        (kind === "boolean" || kind === "enum") &&
        BUTTON_HINTS.some((hint) => hasHint(item, hint))
    );
}

/** Whether it goes beside what's before it. */
function isBeside(item: ShownParameter): boolean {
    return (
        !hasHint(item, "FIRST_IN_ROW") &&
        (isIconButton(item) || hasHint(item, "DISPLAY_SHORT"))
    );
}

interface ItemRowsProps {
    items: readonly ShownItem[];
}

function ItemRows(props: ItemRowsProps): ReactNode {
    const { items } = props;
    const drives = new Set(
        items.flatMap((item) => (item.t === "g" ? [item.drive] : []))
    );
    const rows: (ShownParameter[] | (ShownItem & { t: "g" }))[] = [];
    const drivers = new Map<string, ShownParameter>();
    for (const item of items) {
        if (item.t === "g") {
            rows.push(item);
        } else if (drives.has(item.parameter.name)) {
            drivers.set(item.parameter.name, item);
        } else if (!hasHint(item, "ALWAYS_HIDDEN")) {
            const last = rows.at(-1);
            if (Array.isArray(last) && isBeside(item)) last.push(item);
            else rows.push([item]);
        }
    }
    return (
        <div className={styles.rows}>
            {rows.map((row, i) =>
                Array.isArray(row) ? (
                    <div key={row[0].key} className={styles.row}>
                        {row.map((item) => (
                            <div
                                key={item.key}
                                className={classOf(item, item === row[0])}
                            >
                                <Parameter item={item} />
                            </div>
                        ))}
                    </div>
                ) : (
                    <GroupRows
                        // Two groups can have one name
                        // eslint-disable-next-line react-x/no-array-index-key
                        key={`${row.name} ${i}`}
                        group={row}
                        driver={
                            row.drive === null
                                ? undefined
                                : drivers.get(row.drive)
                        }
                    />
                )
            )}
        </div>
    );
}

function classOf(item: ShownParameter, isFirst: boolean): string | undefined {
    if (isIconButton(item)) return undefined;
    return isFirst ? styles.main : styles.short;
}

interface GroupRowsProps {
    group: ShownItem & { t: "g" };
    /** The checkbox that turns it on, in place of its name. */
    driver?: ShownParameter;
}

function GroupRows(props: GroupRowsProps): ReactNode {
    const { group, driver } = props;
    const { dialog, settings } = use(DialogContext)!;
    const [isOpen, setIsOpen] = useState(!group.collapsed);
    const isOn = !driver || settingOf(dialog, settings, driver.key) === "true";
    return (
        <Section
            title={driver ? <CheckboxField item={driver} /> : group.name}
            isOpen={isOpen && isOn && group.items.length > 0}
            onToggle={isOn ? () => setIsOpen(!isOpen) : undefined}
        >
            <ItemRows items={group.items} />
        </Section>
    );
}

interface SectionProps {
    title: ReactNode;
    isOpen: boolean;
    /** None where there's nothing to open. */
    onToggle?: () => void;
    actions?: ReactNode;
    children: ReactNode;
}

function Section(props: SectionProps): ReactNode {
    const { title, isOpen, onToggle, actions, children } = props;
    const Caret = isOpen ? CaretDownIcon : CaretRightIcon;
    return (
        <div className={styles.group}>
            <div className={styles.groupHeader}>
                <ActionIcon
                    variant="subtle"
                    color={StatusColor.NEUTRAL}
                    size="sm"
                    disabled={!onToggle}
                    onClick={onToggle}
                >
                    <Caret size={IconSize.TINY} />
                </ActionIcon>
                <div className={styles.groupName}>{title}</div>
                {actions}
            </div>
            <Collapse expanded={isOpen}>
                <div className={styles.groupRows}>{children}</div>
            </Collapse>
        </div>
    );
}

interface ParameterProps {
    item: ShownParameter;
}

function Parameter(props: ParameterProps): ReactNode {
    const { item } = props;
    const { parameter } = item;
    if (isIconButton(item)) return <IconButtonField item={item} />;
    switch (parameter.kind) {
        case "enum":
            return <EnumField item={item} />;
        case "boolean":
            return <CheckboxField item={item} />;
        case "lookup":
            return <LookupField item={item} />;
        case "length":
        case "angle":
        case "integer":
        case "real":
            // Typed again for another setting, such as when it's reset
            return <QuantityField item={item} />;
        case "string":
            return <TextField item={item} />;
        case "array":
            return <ArrayField item={item} />;
        case "query":
        case "reference":
            return <SelectionField item={item} />;
        case "button":
            // It runs the feature's own code, which only Onshape does
            return (
                <Button fullWidth size="xs" variant="default" disabled>
                    {parameter.label}
                </Button>
            );
        case "other":
            return <Label parameter={parameter} />;
    }
}

interface LabelProps {
    parameter: DialogParameter;
}

function Label(props: LabelProps): ReactNode {
    const { label, description } = props.parameter;
    if (!description) return <span className={styles.label}>{label}</span>;
    return (
        <Tooltip label={description} multiline maw={260}>
            <span className={`${styles.label} ${styles.described}`}>
                {label}
            </span>
        </Tooltip>
    );
}

interface FieldProps {
    item: ShownParameter;
    children: ReactNode;
}

/** A control with its name before it, but for a short one, which shares a row with what names it. */
function Field(props: FieldProps): ReactNode {
    const { item, children } = props;
    const { parameter } = item;
    if (hasHint(item, "DISPLAY_SHORT")) {
        return (
            <Tooltip label={parameter.label}>
                <div>{children}</div>
            </Tooltip>
        );
    }
    if (hasHint(item, "HIDE_LABEL")) return children;
    return (
        <div className={styles.field}>
            <Label parameter={parameter} />
            {children}
        </div>
    );
}

function EnumField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { dialog, settings, value, set } = useSetting(item.key);
    const options = shownOptions(dialog, settings, item.key);
    const isReadOnly =
        hasHint(item, "READ_ONLY") ||
        hasHint(item, "DISPLAY_CURRENT_VALUE_ONLY");
    if (hasHint(item, "HORIZONTAL_ENUM")) {
        return (
            <SegmentedControl
                fullWidth
                size="xs"
                data={options.map(({ value, label }) => ({ value, label }))}
                value={value}
                readOnly={isReadOnly}
                onChange={set}
            />
        );
    }
    return (
        <Field item={item}>
            <Choice
                options={options}
                value={value}
                isReadOnly={isReadOnly}
                onChoose={set}
            />
        </Field>
    );
}

interface ChoiceProps {
    options: readonly { value: string; label: string }[];
    value: string;
    isReadOnly?: boolean;
    onChoose: (value: string) => void;
}

function Choice(props: ChoiceProps): ReactNode {
    const { options, value, isReadOnly, onChoose } = props;
    return (
        <Select
            size="xs"
            data={options.map(({ value, label }) => ({ value, label }))}
            value={value}
            readOnly={isReadOnly}
            allowDeselect={false}
            searchable={options.length > MOST_UNSEARCHED}
            maxDropdownHeight={250}
            onChange={(chosen) => chosen !== null && onChoose(chosen)}
        />
    );
}

/** A dropdown for each level. Choosing one keeps those above it, and takes the defaults below. */
function LookupField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { value, set } = useSetting(item.key);
    const { tree } = item.parameter;
    if (!tree) return <Label parameter={item.parameter} />;
    const levels = lookupLevels(tree, value);
    return (
        <div className={styles.rows}>
            {levels.map(({ level, choice }, i) => {
                const above = levels.slice(0, i).map((each) => each.choice);
                return (
                    <div
                        key={[...above, level.name].join(" > ")}
                        className={styles.field}
                    >
                        <span className={styles.label}>{level.label}</span>
                        <Choice
                            options={level.entries.map(([name]) => ({
                                value: name,
                                label: name
                            }))}
                            value={choice}
                            isReadOnly={hasHint(item, "READ_ONLY")}
                            onChoose={(name) =>
                                set([...above, name].join(" > "))
                            }
                        />
                    </div>
                );
            })}
        </div>
    );
}

function CheckboxField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { value, set } = useSetting(item.key);
    const isReadOnly = hasHint(item, "READ_ONLY");
    return (
        <Checkbox
            size="xs"
            label={<Label parameter={item.parameter} />}
            checked={value === "true"}
            readOnly={isReadOnly}
            onChange={(event) =>
                !isReadOnly &&
                set(event.currentTarget.checked ? "true" : "false")
            }
        />
    );
}

/** A checkbox or list that's a button beside what it changes, such as the direction of a depth. */
function IconButtonField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { dialog, settings, value, set } = useSetting(item.key);
    const { kind, label } = item.parameter;
    const options = shownOptions(dialog, settings, item.key);
    const at = options.findIndex((option) => option.value === value);
    const isList = kind === "enum";
    const isReadOnly = hasHint(item, "READ_ONLY");
    const next = isList
        ? options[(at + 1) % options.length].value
        : String(value !== "true");
    const Icon = isList
        ? CompassIcon
        : hasHint(item, "OPPOSITE_DIRECTION_CIRCULAR")
          ? ArrowsClockwiseIcon
          : ArrowsLeftRightIcon;
    return (
        <Tooltip
            label={
                isList
                    ? m.assemblyViewerNamedValue({
                          name: label,
                          value: options[at]?.label ?? value
                      })
                    : label
            }
        >
            <ActionIcon
                variant={value === "true" ? "filled" : "default"}
                disabled={isReadOnly}
                onClick={() => set(next)}
            >
                <Icon size={IconSize.SMALL} />
            </ActionIcon>
        </Tooltip>
    );
}

function TextField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { value, set } = useSetting(item.key);
    return (
        <Field item={item}>
            <TextInput
                size="xs"
                value={value}
                readOnly={hasHint(item, "READ_ONLY")}
                onChange={(event) => set(event.currentTarget.value)}
            />
        </Field>
    );
}

/** A number, which can be typed as arithmetic in any units. */
function QuantityField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { value, units, set } = useSetting(item.key);
    const [typed, setTyped] = useState<string>();
    const [before, setBefore] = useState(value);
    const options = evaluateOptions(item.parameter, units);
    const { expression, display, errorMessage } = evaluateExpression(
        typed ?? value,
        options
    );
    const resting = hasHint(item, "SHOW_EXPRESSION") ? expression : display;
    const type = (text: string) => {
        setTyped(text);
        const next = evaluateExpression(text, options);
        if (!next.errorMessage && next.expression !== value) {
            set(next.expression);
        }
    };
    const stop = () => {
        if (!errorMessage) setTyped(undefined);
    };
    const undo = () => {
        setTyped(undefined);
        if (before !== value) set(before);
    };
    return (
        <Field item={item}>
            <TextInput
                size="xs"
                value={typed ?? trimmed(resting)}
                readOnly={hasHint(item, "READ_ONLY")}
                error={typed !== undefined && errorMessage}
                leftSection={
                    hasHint(item, "PLUS_MINUS") ? <Text fz="sm">±</Text> : null
                }
                onFocus={(event) => {
                    setBefore(value);
                    event.currentTarget.select();
                }}
                onChange={(event) => type(event.currentTarget.value)}
                onBlur={stop}
                onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                    if (event.key === "Escape") undo();
                }}
            />
        </Field>
    );
}

function evaluateOptions(
    { kind, min = -Infinity, max = Infinity }: DialogParameter,
    units: Units
): EvaluateOptions {
    // Bounds are in inches or degrees
    const within = (unit: Unit) => ({
        min: valueWithUnits(min, unit),
        max: valueWithUnits(max, unit)
    });
    switch (kind) {
        case "length":
            return {
                quantityType: QuantityType.LENGTH,
                displayPrecision: units === "in" ? 4 : 3,
                displayUnit: units === "in" ? Unit.INCH : Unit.MILLIMETER,
                ...within(Unit.INCH)
            };
        case "angle":
            return {
                quantityType: QuantityType.ANGLE,
                displayPrecision: 3,
                displayUnit: Unit.DEGREE,
                ...within(Unit.DEGREE)
            };
        default:
            return {
                quantityType:
                    kind === "integer"
                        ? QuantityType.INTEGER
                        : QuantityType.REAL,
                displayPrecision: kind === "integer" ? 0 : 4,
                displayUnit: Unit.UNITLESS,
                ...within(Unit.UNITLESS)
            };
    }
}

/** What a feature has picked in Onshape. The first is where it goes, which is what the part's mounted on here. */
function SelectionField(props: ParameterProps): ReactNode {
    const { key, parameter } = props.item;
    const { mounts, placedBy } = use(DialogContext)!;
    const isPlace = key === placedBy;
    if (isPlace && !mounts) return null;
    const picked = isPlace ? mounts!.map(mountName) : [];
    const none = isPlace
        ? m.assemblyViewerMountedOnOrigin()
        : m.assemblyViewerNoSelection();
    return (
        <div className={styles.field}>
            {isPlace ? (
                <span className={styles.label}>
                    {m.assemblyViewerMountedOn()}
                </span>
            ) : (
                <Label parameter={parameter} />
            )}
            <Text component="div" fz="xs" c={StatusColor.DIMMED}>
                {picked.length > 0
                    ? picked.map((name) => <div key={name}>{name}</div>)
                    : none}
            </Text>
        </div>
    );
}

function mountName({ part, at }: SceneMount): string {
    return at ? m.assemblyViewerMountedAt({ part, hole: at }) : part;
}

function ArrayField(props: ParameterProps): ReactNode {
    const { item } = props;
    const { key, parameter, items = [] } = item;
    const { settings, set, onChange } = useSetting(key);
    const isReadOnly = hasHint(item, "READ_ONLY");
    const remove = (index: number) =>
        onChange(withoutItem(settings, key, index, items.length));
    return (
        <div className={styles.rows}>
            <Label parameter={parameter} />
            {items.map((children, i) => (
                <ArrayItem
                    // An item is only its position
                    // eslint-disable-next-line react-x/no-array-index-key
                    key={i}
                    array={item}
                    index={i}
                    items={children}
                    onRemove={isReadOnly ? undefined : () => remove(i)}
                />
            ))}
            {!isReadOnly && !parameter.labelsOnly && (
                <Button
                    size="xs"
                    variant="default"
                    leftSection={<PlusIcon size={IconSize.TINY} />}
                    onClick={() => set(String(items.length + 1))}
                >
                    {m.assemblyViewerAddItem({
                        item: parameter.itemName ?? parameter.label
                    })}
                </Button>
            )}
        </div>
    );
}

interface ArrayItemProps {
    array: ShownParameter;
    index: number;
    items: readonly ShownItem[];
    onRemove?: () => void;
}

function ArrayItem(props: ArrayItemProps): ReactNode {
    const { array, index, items, onRemove } = props;
    const { dialog, settings } = use(DialogContext)!;
    const [isOpen, setIsOpen] = useState(
        () => !hasHint(array, "COLLAPSE_ARRAY_ITEMS")
    );
    const { template = "", itemName, label, labelsOnly } = array.parameter;
    const named = template
        .replace(/#(\w+)/g, (whole, name: string) => {
            const item = items.find(
                (each): each is ShownParameter =>
                    each.t === "p" && each.parameter.name === name
            );
            if (!item) return whole;
            const value = settingOf(dialog, settings, item.key);
            const { options } = item.parameter;
            return (
                options?.find((each) => each.value === value)?.label ?? value
            );
        })
        .trim();
    return (
        <Section
            title={named || `${itemName ?? label} ${index + 1}`}
            isOpen={isOpen && !labelsOnly}
            onToggle={labelsOnly ? undefined : () => setIsOpen(!isOpen)}
            actions={
                onRemove && (
                    <Tooltip label={m.assemblyViewerRemoveItem()}>
                        <ActionIcon
                            variant="subtle"
                            color={StatusColor.NEUTRAL}
                            size="sm"
                            onClick={onRemove}
                        >
                            <XIcon size={IconSize.TINY} />
                        </ActionIcon>
                    </Tooltip>
                )
            }
        >
            <ItemRows items={items} />
        </Section>
    );
}

/** The settings with an array's item gone, and those after it moved up. */
function withoutItem(
    settings: DialogSettings,
    array: string,
    index: number,
    count: number
): DialogSettings {
    const moved = Object.entries(settings).flatMap(([key, value]) => {
        if (!key.startsWith(`${array}.`)) return [[key, value]];
        const [at, ...rest] = key.slice(array.length + 1).split(".");
        const position = Number(at);
        if (position === index) return [];
        const to = position > index ? position - 1 : position;
        return [[[array, to, ...rest].join("."), value]];
    });
    return {
        ...(Object.fromEntries(moved) as DialogSettings),
        [array]: String(count - 1)
    };
}
