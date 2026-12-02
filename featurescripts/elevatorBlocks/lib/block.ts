import type { Kit } from "./blockGeometry.ts";

/** One of a block's configuration choices: the input it's an option of, and the option. */
export interface Choice {
    // The input's id (camelCase, also the feature's parameter) and label
    input: string;
    inputName: string;
    // The option's id (an enum value: UPPER_SNAKE) and name
    id: string;
    name: string;
}

/**
 * A block as one configuration makes it. Its type and choices lay out the configuration: the studio asks Vendor, Type,
 * then each input any block declares, in the order they're first declared, each shown only where it offers more than
 * one option.
 */
export interface Block {
    vendor: "WCP" | "REV" | "SDS" | "THRIFTYBOT";
    // Its type's option id (`INLINE`) and name (`Inline bearing block`)
    blockType: { id: string; name: string };
    choices: Choice[];
    // The kit's name, as FRCDesignLib's assembly is named
    name: string;
    partNumber?: string;
    kit: Kit;
}
