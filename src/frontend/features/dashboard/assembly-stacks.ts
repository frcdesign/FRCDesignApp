import type { AssemblyStackUsage } from "@backend/features/analytics/contract";
import { RunPartRole } from "@backend/features/auto-assembly/contract";
import {
    FastenerStack,
    stackOf
} from "@backend/features/auto-assembly/run-summary";

/** The parts beside a screw, in the order a stack goes on. */
export const PART_ROLES = [
    RunPartRole.SCREW_WASHER,
    RunPartRole.NUT,
    RunPartRole.NUT_WASHER
] as const;

export type PartRole = (typeof PART_ROLES)[number];

/** How a stack's vendors line up with its screw's. */
export enum VendorMatch {
    /** Every part from the screw's vendor. */
    SAME = "same",
    MIXED = "mixed",
    /** No part but the screw, so nothing to match. */
    SCREW_ALONE = "screw-alone"
}

/** One vendor's share of what's counted. */
export interface VendorCount {
    vendor: string;
    count: number;
}

/** What went with one screw vendor's screws. */
export interface ScrewVendorRow {
    vendor: string;
    screws: number;
    /** Each part's vendors, most first; the screws without the part aren't counted. */
    parts: Record<PartRole, VendorCount[]>;
}

function rolesOf(stack: AssemblyStackUsage): RunPartRole[] {
    return Object.keys(stack.vendors) as RunPartRole[];
}

export function stackCounts(
    stacks: AssemblyStackUsage[]
): Record<FastenerStack, number> {
    const counts = zeroed(Object.values(FastenerStack));
    for (const stack of stacks) {
        counts[stackOf(rolesOf(stack))] += stack.count;
    }
    return counts;
}

/** Parts inserted of each kind: a screw per stack, and each part it had. */
export function roleCounts(
    stacks: AssemblyStackUsage[]
): Record<RunPartRole, number> {
    const counts = zeroed(Object.values(RunPartRole));
    for (const stack of stacks) {
        for (const role of rolesOf(stack)) {
            counts[role] += stack.count;
        }
    }
    return counts;
}

export function vendorMatches(
    stacks: AssemblyStackUsage[]
): Record<VendorMatch, number> {
    const counts = zeroed(Object.values(VendorMatch));
    for (const stack of stacks) {
        const screw = stack.vendors[RunPartRole.SCREW];
        const others = PART_ROLES.flatMap((role) => {
            const vendor = stack.vendors[role];
            return vendor === undefined ? [] : [vendor];
        });
        const match =
            others.length === 0
                ? VendorMatch.SCREW_ALONE
                : others.every((vendor) => vendor === screw)
                  ? VendorMatch.SAME
                  : VendorMatch.MIXED;
        counts[match] += stack.count;
    }
    return counts;
}

/** Screws by vendor, most first. */
export function screwVendors(stacks: AssemblyStackUsage[]): VendorCount[] {
    return tally(
        stacks.map((stack) => [stack.vendors[RunPartRole.SCREW], stack.count])
    );
}

/** For each screw vendor, most screws first, the vendors of what went with them. */
export function screwVendorRows(
    stacks: AssemblyStackUsage[]
): ScrewVendorRow[] {
    return screwVendors(stacks).map(({ vendor, count }) => {
        const own = stacks.filter(
            (stack) => stack.vendors[RunPartRole.SCREW] === vendor
        );
        const parts = Object.fromEntries(
            PART_ROLES.map((role) => [
                role,
                tally(
                    own.flatMap((stack) => {
                        const partVendor = stack.vendors[role];
                        return partVendor === undefined
                            ? []
                            : [[partVendor, stack.count] as const];
                    })
                )
            ])
        ) as Record<PartRole, VendorCount[]>;
        return { vendor, screws: count, parts };
    });
}

/** Summed by vendor, most first, ties by id so the order holds. */
function tally(entries: (readonly [string, number])[]): VendorCount[] {
    const totals = new Map<string, number>();
    for (const [vendor, count] of entries) {
        totals.set(vendor, (totals.get(vendor) ?? 0) + count);
    }
    return [...totals]
        .map(([vendor, count]) => ({ vendor, count }))
        .sort((a, b) => b.count - a.count || a.vendor.localeCompare(b.vendor));
}

function zeroed<Key extends string>(keys: Key[]): Record<Key, number> {
    return Object.fromEntries(keys.map((key) => [key, 0])) as Record<
        Key,
        number
    >;
}
