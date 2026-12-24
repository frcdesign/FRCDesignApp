import { describe, expect, it } from "vitest";
import { Vendor } from "../library/vendors";
import { NUT_MANIFEST } from "../../../__test_utils__/generated-fixtures";
import { parseOnshapeConfiguration } from "../load/parse-configuration";
import { type OnshapeConfigurationResponse } from "../../lib/onshape/types";
import { generatedConfiguration, releasedConfiguration } from "./records";
import { parseRecords } from "./manifest";
import { searchRecordsOf } from "../search/records";

const released = {
    records: parseRecords(NUT_MANIFEST.studios.nut.records, "fasteners/nut")
};
// The tab's configuration, as `fs release` writes it and Onshape answers it
const parameters = parseOnshapeConfiguration({
    ...NUT_MANIFEST.studios.nut.configuration,
    btType: "BTConfigurationResponse-2019"
} as unknown as OnshapeConfigurationResponse);

describe("releasedConfiguration", () => {
    it("puts each parameter in the group its record does", () => {
        const { configuration, records } = NUT_MANIFEST.studios.nut;
        const released = releasedConfiguration(
            {
                configuration,
                records,
                groups: [
                    { name: "Shape", driver: "size", inputs: ["size", "type"] }
                ]
            },
            "fasteners/nut"
        );
        const group = { name: "Shape", driver: "size" };
        expect(released.parameters.map(({ id, group }) => [id, group])).toEqual(
            [
                ["vendor", undefined],
                ["size", group],
                ["type", group]
            ]
        );
    });
});

describe("generatedConfiguration", () => {
    it("is the default's part, every other configuration's, and their vendors", () => {
        const generated = generatedConfiguration(parameters, released.records);
        expect(generated.partMetadata.name).toBe("#10-32 Nylock Nut");
        // The default is the element's own part, not one of its records
        expect(
            generated.records.some(
                (record) =>
                    record.values.vendor === "GENERIC" &&
                    record.values.size === "NO_10_32" &&
                    record.values.type === "NYLOCK"
            )
        ).toBe(false);
        expect(generated.records).toHaveLength(released.records.length - 1);
        expect(generated.vendors).toEqual([Vendor.MCM]);
        expect(
            generated.records.find(
                (record) =>
                    record.values.vendor === "MCMASTER" &&
                    record.values.size === "NO_10_32" &&
                    record.values.type === "NYLOCK"
            )?.partNumber
        ).toBe("90631A411");
    });

    it("keeps what the default's configuration hides, and that it's common", () => {
        const { partMetadata } = generatedConfiguration(
            parameters,
            released.records.map((record) => ({
                ...record,
                locked: { finish: "ZINC_PLATED" },
                common: true
            }))
        );
        expect(
            searchRecordsOf({
                partMetadata,
                parameters,
                records: null,
                vendors: []
            })[0]
        ).toMatchObject({ locked: { finish: "ZINC_PLATED" }, isCommon: true });
    });
});
