import { LogicalOp, MassUnit, QuantityType, Unit } from "./enums";

/** Discriminator of a parsed configuration parameter. */
export enum ParameterType {
    ENUM = "enum",
    QUANTITY = "quantity",
    BOOLEAN = "boolean",
    STRING = "string"
}

/** Discriminator of a parsed parameter visibility condition. */
export enum VisibilityType {
    LOGICAL = "logical",
    EQUAL = "equal",
    RANGE = "range",
    ALWAYS_SHOWN = "alwaysShown"
}

/** Discriminator of a parsed enum-option visibility condition. */
export enum OptionVisibilityType {
    LIST = "list",
    RANGE = "range"
}

export type OptionVisibilityCondition =
    | ListOptionVisibilityCondition
    | RangeOptionVisibilityCondition;

interface ListOptionVisibilityCondition {
    type: OptionVisibilityType.LIST;
    controlledOptions: string[];
    condition: VisibilityCondition;
}

interface RangeOptionVisibilityCondition {
    type: OptionVisibilityType.RANGE;
    start: string;
    end: string;
    condition: VisibilityCondition;
}

export type VisibilityCondition =
    | LogicalVisibilityCondition
    | EqualVisibilityCondition
    | RangeVisibilityCondition
    | AlwaysShownVisibilityCondition;

interface LogicalVisibilityCondition {
    type: VisibilityType.LOGICAL;
    operation: LogicalOp;
    children: VisibilityCondition[];
}

interface EqualVisibilityCondition {
    type: VisibilityType.EQUAL;
    id: string;
    value: string;
}

interface RangeVisibilityCondition {
    type: VisibilityType.RANGE;
    id: string;
    start: string;
    end: string;
}

interface AlwaysShownVisibilityCondition {
    type: VisibilityType.ALWAYS_SHOWN;
}

export interface ConfigurationResult {
    parameters: ConfigurationParameter[];
    /** Empty when not indexed. */
    records: SearchRecord[];
}

/** MiniSearch-free, so the index and `/configuration` share it. */
export interface SearchRecord {
    partNumber?: string;
    name?: string;
    /** The vendor's page for this part, when one can be resolved. */
    url?: string;
    /** The enumerated values producing it; empty for the element's defaults. */
    values: PartialSelection;
    /** `PartMetadata.locked`. */
    locked?: PartialSelection;
    /** `PartMetadata.isCommon`. */
    isCommon?: boolean;
    /** Those values' key, which is only for naming its thumbnail. */
    configurationKey: ConfigurationKey;
}

export type ConfigurationParameter =
    | EnumParameter
    | QuantityParameter
    | BooleanParameter
    | StringParameter;

/** What a parameter is recognized as by its name; see `roles.ts`. */
export enum ParameterRole {
    /** Which vendor sells the part; its options name vendors. Indexed like any list. */
    VENDOR = "vendor",
    /** The insert menu fills it with a unique value, so each derive is its own configuration. */
    DERIVATION_VARIABLE = "derivation-variable",
    COLOR = "color",
    /** One of a color's R, G and B, when a part spells a color out as three. */
    COLOR_CHANNEL = "color-channel",
    TESSELLATION = "tessellation"
}

/** A heading a generated part's parameters are shown under, together. */
export interface ParameterGroup {
    name: string;
    /** The id of the checkbox shown as the heading, itself in the group. */
    driver?: string;
}
/** Roles about how a part is derived or drawn, not which part it is: never indexed. */
export const DRAWING_ROLES: readonly ParameterRole[] = [
    ParameterRole.DERIVATION_VARIABLE,
    ParameterRole.COLOR,
    ParameterRole.COLOR_CHANNEL,
    ParameterRole.TESSELLATION
];

interface ConfigurationParameterBase {
    id: string;
    name: string;
    default: string;
    condition?: VisibilityCondition;
    /** Absent for an ordinary parameter, which is most of them. */
    role?: ParameterRole;
    /** Its neighbors with the same group are shown with it. */
    group?: ParameterGroup;
}

export interface BooleanParameter extends ConfigurationParameterBase {
    type: ParameterType.BOOLEAN;
}

export interface StringParameter extends ConfigurationParameterBase {
    type: ParameterType.STRING;
}

export interface EnumOption {
    id: string;
    name: string;
}

export interface EnumParameter extends ConfigurationParameterBase {
    type: ParameterType.ENUM;
    options: EnumOption[];
    optionConditions: OptionVisibilityCondition[];
}

export interface QuantityParameter extends ConfigurationParameterBase {
    type: ParameterType.QUANTITY;
    quantityType: QuantityType;
    defaultValue: number;
    min: number;
    max: number;
    unit: Unit; // Always UNITLESS for QuantityType.INTEGER and QuantityType.REAL
}

/** Every declared parameter, its quantities collapsed; see AGENTS.md. */
export type Selection = Record<string, string>;

/** `toSelection` makes one whole. */
export type PartialSelection = Partial<Selection>;

/** Names a selection's thumbnail and nothing else; see AGENTS.md. */
export type ConfigurationKey = string;

// Here rather than in `selection.ts` to avoid an import cycle with `utils.ts`.
export const DEFAULT_CONFIGURATION_KEY: ConfigurationKey = "";

/** The part one probe resolved to. */
export interface PartMetadata {
    partNumber?: string;
    name?: string;
    description?: string;
    /** Material display name, e.g. "6061 Aluminum". */
    material?: string;
    /** Onshape's own, or parsed from the part and its options when it has none. */
    vendor?: string;
    /** True when the part studio resolved to more than one part. */
    hasMultipleParts: boolean;
    /** Whether this probe resolved to an open composite. */
    isOpenComposite: boolean;
    /** A generated part's parameters its configuration hides, each the one option it's made in: shown, never applied. */
    locked?: PartialSelection;
    /** Whether a generated part is one most teams use, which its list puts first. */
    isCommon?: boolean;
}

/** What one probe came back with, and the enumerated values it probed. */
export interface ConfigurationRecord extends PartMetadata {
    /** The enum and boolean values enumeration chose; empty for the defaults. */
    values: PartialSelection;
}

/** Mirrors the `configurations` row. */
export interface Configuration {
    parameters: ConfigurationParameter[];
    records: ConfigurationRecord[];
}

/** A document's units, which quantities are shown in. */
export interface UnitInfo {
    angleUnit: Unit;
    lengthUnit: Unit;
    lengthPrecision: number;
    anglePrecision: number;
    realPrecision: number;
    massUnit: MassUnit;
    massPrecision: number;
}
