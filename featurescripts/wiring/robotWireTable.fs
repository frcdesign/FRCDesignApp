FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

// RobotIcon, which the check doesn't see the table's annotation use
// fs check: ignore unused-import
import(path : "core/robotFeature.fs", version : "");
export import(path : "wiring/wireParts.fs", version : "");

/**
 * Every Robot wire in the Part Studio, with its gauge, ends, lengths and mass: the cut list for making them.
 */
annotation { "Table Type Name" : "Robot wires", "Icon" : RobotIcon::BLOB_DATA }
export const robotWireTable = defineTable(function(context is Context, definition is map) returns Table
    precondition
    {
    }
    {
        var wires = [];
        for (var body in evaluateQuery(context, qHasAttribute(WIRE_ATTRIBUTE)->qBodyType(BodyType.SOLID)))
        {
            wires = append(wires, { "body" : body, "record" : getAttribute(context, { "entity" : body, "name" : WIRE_ATTRIBUTE }) as WireRecord });
        }
        wires = sort(wires, function(a, b)
            {
                return wireOrder(a.record, b.record);
            });

        var rows = [];
        for (var wire in wires)
        {
            rows = append(rows, tableRow(wireRowCells(wire.record), wire.body));
        }
        return table("Robot wires", [
                    tableColumnDefinition("name", "Name"),
                    tableColumnDefinition("gauge", "Gauge"),
                    tableColumnDefinition("from", "From"),
                    tableColumnDefinition("to", "To"),
                    tableColumnDefinition("length", "Length"),
                    tableColumnDefinition("cutLength", "Cut length"),
                    tableColumnDefinition("mass", "Mass")
                ], rows);
    });

/**
 * Wires sort by type, then by name.
 */
export function wireOrder(a is WireRecord, b is WireRecord) returns number
{
    const typeOrder = indexOf(values(WireType), a.wireType) - indexOf(values(WireType), b.wireType);
    if (typeOrder != 0)
    {
        return typeOrder;
    }
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
}

/**
 * A wire's row: its cells by column id.
 */
export function wireRowCells(record is WireRecord) returns map
{
    return {
            "name" : record.name,
            "gauge" : record.gauge,
            "from" : record.from,
            "to" : record.to,
            "length" : record.length,
            "cutLength" : record.cutLength,
            "mass" : record.mass
        };
}
