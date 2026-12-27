FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/sketchData.fs", version : "");

/* Generated from printAdapterProfiles.ts by `fs gen` -- DO NOT EDIT */

export enum PrintAdapterVendor
{
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "Last Anvil" }
    LAST_ANVIL,
    annotation { "Name" : "Swyft" }
    SWYFT,
    annotation { "Name" : "TTB" }
    TTB,
    annotation { "Name" : "WCP" }
    WCP
}

export enum AndyMarkAdapter
{
    annotation { "Name" : "1/2\" Hex Insert (am-5654)" }
    HEX_INSERT,
    annotation { "Name" : "3/8\" Hex Insert (am-5655)" }
    HEX_3_8_INSERT,
    annotation { "Name" : "8mm Keyed Insert (am-5656)" }
    KEYED_8MM_INSERT,
    annotation { "Name" : "Kraken Spline Insert (am-5657)" }
    KRAKEN_INSERT
}

export enum LastAnvilAdapter
{
    annotation { "Name" : "3/8\" Hex Insert (260160)" }
    HEX_3_8_INSERT,
    annotation { "Name" : "1/2\" Hex Insert (260161)" }
    HEX_INSERT
}

export enum SwyftAdapter
{
    annotation { "Name" : "1/2\" Hex Adapter (SR-HEXto3DPRINT-01)" }
    HEX_ADAPTER
}

export enum TtbAdapter
{
    annotation { "Name" : "1/2\" Hex Insert (TTB-0034)" }
    HEX_INSERT,
    annotation { "Name" : "SplineXS Insert (TTB-0356)" }
    SPLINE_INSERT,
    annotation { "Name" : "7mm Hex Insert (TTB-0437)" }
    HEX_7MM_INSERT,
    annotation { "Name" : "3/8\" Hex Insert (TTB-0438)" }
    HEX_3_8_INSERT
}

export enum WcpAdapter
{
    annotation { "Name" : "SplineXS Adapter (WCP-1021)" }
    SPLINE_ADAPTER,
    annotation { "Name" : "1/2\" Hex Adapter (WCP-1121)" }
    HEX_ADAPTER
}

/**
 * The vendor and adapter parameters. Use getPrintAdapter to get the chosen adapter.
 */
export predicate printAdapterSelectionPredicate(definition is map)
{
    annotation { "Name" : "Vendor", "Default" : PrintAdapterVendor.TTB, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.adapterVendor is PrintAdapterVendor;

    if (definition.adapterVendor == PrintAdapterVendor.ANDYMARK)
    {
        annotation { "Name" : "Adapter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.andyMarkAdapter is AndyMarkAdapter;
    }
    else if (definition.adapterVendor == PrintAdapterVendor.LAST_ANVIL)
    {
        annotation { "Name" : "Adapter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lastAnvilAdapter is LastAnvilAdapter;
    }
    else if (definition.adapterVendor == PrintAdapterVendor.SWYFT)
    {
        annotation { "Name" : "Adapter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.swyftAdapter is SwyftAdapter;
    }
    else if (definition.adapterVendor == PrintAdapterVendor.TTB)
    {
        annotation { "Name" : "Adapter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.ttbAdapter is TtbAdapter;
    }
    else if (definition.adapterVendor == PrintAdapterVendor.WCP)
    {
        annotation { "Name" : "Adapter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wcpAdapter is WcpAdapter;
    }
}

/**
 * Whether the chosen adapter has a boss on one side.
 */
export predicate printAdapterHasBoss(definition is map)
{
    definition.adapterVendor == PrintAdapterVendor.ANDYMARK;
}

/**
 * Whether the chosen adapter fits a SplineXS shaft.
 */
export predicate printAdapterHasSplineXsBore(definition is map)
{
    (definition.adapterVendor == PrintAdapterVendor.ANDYMARK && definition.andyMarkAdapter == AndyMarkAdapter.KRAKEN_INSERT) ||
        (definition.adapterVendor == PrintAdapterVendor.TTB && definition.ttbAdapter == TtbAdapter.SPLINE_INSERT) ||
        (definition.adapterVendor == PrintAdapterVendor.WCP && definition.wcpAdapter == WcpAdapter.SPLINE_ADAPTER);
}

export const WCP_HEX_ADAPTER_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(-0.302010543774, 0.237473910525) * inch, "end" : vector(-0.379533055656, 0.282231553628) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.379533055656, 0.282231553628) * inch, "mid" : vector(-0.401174536588, 0.285375333369) * inch, "end" : vector(-0.419043498479, 0.272768301645) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.419043498479, 0.272768301645) * inch, "mid" : vector(-0.433012701892, 0.25) * inch, "end" : vector(-0.445746027811, 0.226518164152) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.445746027811, 0.226518164152) * inch, "mid" : vector(-0.447729556605, 0.204739673352) * inch, "end" : vector(-0.434186223019, 0.18756949096) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.434186223019, 0.18756949096) * inch, "end" : vector(-0.356663711137, 0.142811847857) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.356663711137, 0.142811847857) * inch, "mid" : vector(-0.334651467376, 0.089669590429) * inch, "end" : vector(-0.380285758382, 0.054653167363) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.380285758382, 0.054653167363) * inch, "end" : vector(-0.469801044588, 0.054653167363) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.469801044588, 0.054653167363) * inch, "mid" : vector(-0.490115006721, 0.046555020017) * inch, "end" : vector(-0.499286465796, 0.026702529332) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.499286465796, 0.026702529332) * inch, "mid" : vector(-0.5, 0) * inch, "end" : vector(-0.499286465796, -0.026702529332) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.499286465796, -0.026702529332) * inch, "mid" : vector(-0.490115006721, -0.046555020017) * inch, "end" : vector(-0.469801044588, -0.054653167363) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.469801044588, -0.054653167363) * inch, "end" : vector(-0.380285758382, -0.054653167363) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.380285758382, -0.054653167363) * inch, "mid" : vector(-0.334651467376, -0.089669590429) * inch, "end" : vector(-0.356663711137, -0.142811847857) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.356663711137, -0.142811847857) * inch, "end" : vector(-0.434186223019, -0.18756949096) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.434186223019, -0.18756949096) * inch, "mid" : vector(-0.447729556605, -0.204739673352) * inch, "end" : vector(-0.445746027811, -0.226518164152) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.445746027811, -0.226518164152) * inch, "mid" : vector(-0.433012701892, -0.25) * inch, "end" : vector(-0.419043498479, -0.272768301645) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.419043498479, -0.272768301645) * inch, "mid" : vector(-0.401174536588, -0.285375333369) * inch, "end" : vector(-0.379533055656, -0.282231553628) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.379533055656, -0.282231553628) * inch, "end" : vector(-0.302010543774, -0.237473910525) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.302010543774, -0.237473910525) * inch, "mid" : vector(-0.244981876947, -0.244981876947) * inch, "end" : vector(-0.237473910525, -0.302010543774) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.237473910525, -0.302010543774) * inch, "end" : vector(-0.282231553628, -0.379533055656) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.282231553628, -0.379533055656) * inch, "mid" : vector(-0.285375333369, -0.401174536588) * inch, "end" : vector(-0.272768301645, -0.419043498479) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.272768301645, -0.419043498479) * inch, "mid" : vector(-0.25, -0.433012701892) * inch, "end" : vector(-0.226518164152, -0.445746027811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.226518164152, -0.445746027811) * inch, "mid" : vector(-0.204739673352, -0.447729556605) * inch, "end" : vector(-0.18756949096, -0.434186223019) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.18756949096, -0.434186223019) * inch, "end" : vector(-0.142811847857, -0.356663711137) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.142811847857, -0.356663711137) * inch, "mid" : vector(-0.089669590429, -0.334651467376) * inch, "end" : vector(-0.054653167363, -0.380285758382) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.054653167363, -0.380285758382) * inch, "end" : vector(-0.054653167363, -0.469801044588) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.054653167363, -0.469801044588) * inch, "mid" : vector(-0.046555020017, -0.490115006721) * inch, "end" : vector(-0.026702529332, -0.499286465796) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.026702529332, -0.499286465796) * inch, "mid" : vector(0, -0.5) * inch, "end" : vector(0.026702529332, -0.499286465796) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.026702529332, -0.499286465796) * inch, "mid" : vector(0.046555020017, -0.490115006721) * inch, "end" : vector(0.054653167363, -0.469801044588) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.054653167363, -0.469801044588) * inch, "end" : vector(0.054653167363, -0.380285758382) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.054653167363, -0.380285758382) * inch, "mid" : vector(0.089669590429, -0.334651467376) * inch, "end" : vector(0.142811847857, -0.356663711137) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.142811847857, -0.356663711137) * inch, "end" : vector(0.18756949096, -0.434186223019) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.18756949096, -0.434186223019) * inch, "mid" : vector(0.204739673352, -0.447729556605) * inch, "end" : vector(0.226518164152, -0.445746027811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.226518164152, -0.445746027811) * inch, "mid" : vector(0.25, -0.433012701892) * inch, "end" : vector(0.272768301645, -0.419043498479) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.272768301645, -0.419043498479) * inch, "mid" : vector(0.285375333369, -0.401174536588) * inch, "end" : vector(0.282231553628, -0.379533055656) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.282231553628, -0.379533055656) * inch, "end" : vector(0.237473910525, -0.302010543774) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.237473910525, -0.302010543774) * inch, "mid" : vector(0.244981876947, -0.244981876947) * inch, "end" : vector(0.302010543774, -0.237473910525) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.302010543774, -0.237473910525) * inch, "end" : vector(0.379533055656, -0.282231553628) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.379533055656, -0.282231553628) * inch, "mid" : vector(0.401174536588, -0.285375333369) * inch, "end" : vector(0.419043498479, -0.272768301645) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.419043498479, -0.272768301645) * inch, "mid" : vector(0.433012701892, -0.25) * inch, "end" : vector(0.445746027811, -0.226518164152) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.445746027811, -0.226518164152) * inch, "mid" : vector(0.447729556605, -0.204739673352) * inch, "end" : vector(0.434186223019, -0.18756949096) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.434186223019, -0.18756949096) * inch, "end" : vector(0.356663711137, -0.142811847857) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.356663711137, -0.142811847857) * inch, "mid" : vector(0.334651467376, -0.089669590429) * inch, "end" : vector(0.380285758382, -0.054653167363) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.380285758382, -0.054653167363) * inch, "end" : vector(0.469801044588, -0.054653167363) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.469801044588, -0.054653167363) * inch, "mid" : vector(0.490115006721, -0.046555020017) * inch, "end" : vector(0.499286465796, -0.026702529332) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.499286465796, -0.026702529332) * inch, "mid" : vector(0.5, 0) * inch, "end" : vector(0.499286465796, 0.026702529332) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.499286465796, 0.026702529332) * inch, "mid" : vector(0.490115006721, 0.046555020017) * inch, "end" : vector(0.469801044588, 0.054653167363) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.469801044588, 0.054653167363) * inch, "end" : vector(0.380285758382, 0.054653167363) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.380285758382, 0.054653167363) * inch, "mid" : vector(0.334651467376, 0.089669590429) * inch, "end" : vector(0.356663711137, 0.142811847857) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.356663711137, 0.142811847857) * inch, "end" : vector(0.434186223019, 0.18756949096) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.434186223019, 0.18756949096) * inch, "mid" : vector(0.447729556605, 0.204739673352) * inch, "end" : vector(0.445746027811, 0.226518164152) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.445746027811, 0.226518164152) * inch, "mid" : vector(0.433012701892, 0.25) * inch, "end" : vector(0.419043498479, 0.272768301645) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.419043498479, 0.272768301645) * inch, "mid" : vector(0.401174536588, 0.285375333369) * inch, "end" : vector(0.379533055656, 0.282231553628) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.379533055656, 0.282231553628) * inch, "end" : vector(0.302010543774, 0.237473910525) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.302010543774, 0.237473910525) * inch, "mid" : vector(0.244981876947, 0.244981876947) * inch, "end" : vector(0.237473910525, 0.302010543774) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.237473910525, 0.302010543774) * inch, "end" : vector(0.282231553628, 0.379533055656) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.282231553628, 0.379533055656) * inch, "mid" : vector(0.285375333369, 0.401174536588) * inch, "end" : vector(0.272768301645, 0.419043498479) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.272768301645, 0.419043498479) * inch, "mid" : vector(0.25, 0.433012701892) * inch, "end" : vector(0.226518164152, 0.445746027811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.226518164152, 0.445746027811) * inch, "mid" : vector(0.204739673352, 0.447729556605) * inch, "end" : vector(0.18756949096, 0.434186223019) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.18756949096, 0.434186223019) * inch, "end" : vector(0.142811847857, 0.356663711137) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.142811847857, 0.356663711137) * inch, "mid" : vector(0.089669590429, 0.334651467376) * inch, "end" : vector(0.054653167363, 0.380285758382) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.054653167363, 0.380285758382) * inch, "end" : vector(0.054653167363, 0.469801044588) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.054653167363, 0.469801044588) * inch, "mid" : vector(0.046555020017, 0.490115006721) * inch, "end" : vector(0.026702529332, 0.499286465796) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.026702529332, 0.499286465796) * inch, "mid" : vector(0, 0.5) * inch, "end" : vector(-0.026702529332, 0.499286465796) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.026702529332, 0.499286465796) * inch, "mid" : vector(-0.046555020017, 0.490115006721) * inch, "end" : vector(-0.054653167363, 0.469801044588) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.054653167363, 0.469801044588) * inch, "end" : vector(-0.054653167363, 0.380285758382) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.054653167363, 0.380285758382) * inch, "mid" : vector(-0.089669590429, 0.334651467376) * inch, "end" : vector(-0.142811847857, 0.356663711137) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.142811847857, 0.356663711137) * inch, "end" : vector(-0.18756949096, 0.434186223019) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.18756949096, 0.434186223019) * inch, "mid" : vector(-0.204739673352, 0.447729556605) * inch, "end" : vector(-0.226518164152, 0.445746027811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.226518164152, 0.445746027811) * inch, "mid" : vector(-0.25, 0.433012701892) * inch, "end" : vector(-0.272768301645, 0.419043498479) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.272768301645, 0.419043498479) * inch, "mid" : vector(-0.285375333369, 0.401174536588) * inch, "end" : vector(-0.282231553628, 0.379533055656) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.282231553628, 0.379533055656) * inch, "end" : vector(-0.237473910525, 0.302010543774) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.237473910525, 0.302010543774) * inch, "mid" : vector(-0.244981876947, 0.244981876947) * inch, "end" : vector(-0.302010543774, 0.237473910525) * inch },
        ] as SketchDataArray;

export const WCP_SPLINE_ADAPTER_PROFILE = [
            { "operation" : SketchOperation.ARC, "start" : vector(-0.298421839021, 0.092739721778) * inch, "mid" : vector(-0.301851820715, 0.080880951595) * inch, "end" : vector(-0.304810754525, 0.068895964511) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.304810754525, 0.068895964511) * inch, "mid" : vector(-0.302460088474, 0.054378738854) * inch, "end" : vector(-0.290704940167, 0.045541773316) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.290704940167, 0.045541773316) * inch, "end" : vector(-0.239727268508, 0.031882347363) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.239727268508, 0.031882347363) * inch, "mid" : vector(-0.215263082936, 0) * inch, "end" : vector(-0.239727268508, -0.031882347363) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.239727268508, -0.031882347363) * inch, "end" : vector(-0.290704940167, -0.045541773316) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.290704940167, -0.045541773316) * inch, "mid" : vector(-0.302460088474, -0.054378738854) * inch, "end" : vector(-0.304810754525, -0.068895964511) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.304810754525, -0.068895964511) * inch, "mid" : vector(-0.301851820715, -0.080880951595) * inch, "end" : vector(-0.298421839021, -0.092739721778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.298421839021, -0.092739721778) * inch, "mid" : vector(-0.289127489677, -0.104136674963) * inch, "end" : vector(-0.274528749848, -0.105912137459) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.274528749848, -0.105912137459) * inch, "end" : vector(-0.223551078189, -0.092252711506) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.223551078189, -0.092252711506) * inch, "mid" : vector(-0.18642329832, -0.107631541468) * inch, "end" : vector(-0.191668730826, -0.147474557002) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.191668730826, -0.147474557002) * inch, "end" : vector(-0.228986976533, -0.184792802708) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.228986976533, -0.184792802708) * inch, "mid" : vector(-0.234748750822, -0.198323413511) * inch, "end" : vector(-0.22952587451, -0.212071032747) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.22952587451, -0.212071032747) * inch, "mid" : vector(-0.220970869121, -0.220970869121) * inch, "end" : vector(-0.212071032747, -0.22952587451) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.212071032747, -0.22952587451) * inch, "mid" : vector(-0.198323413511, -0.234748750822) * inch, "end" : vector(-0.184792802708, -0.228986976533) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.184792802708, -0.228986976533) * inch, "end" : vector(-0.147474557002, -0.191668730826) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.147474557002, -0.191668730826) * inch, "mid" : vector(-0.107631541468, -0.18642329832) * inch, "end" : vector(-0.092252711506, -0.223551078189) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.092252711506, -0.223551078189) * inch, "end" : vector(-0.105912137459, -0.274528749848) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.105912137459, -0.274528749848) * inch, "mid" : vector(-0.104136674963, -0.289127489677) * inch, "end" : vector(-0.092739721778, -0.298421839021) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.092739721778, -0.298421839021) * inch, "mid" : vector(-0.080880951595, -0.301851820715) * inch, "end" : vector(-0.068895964511, -0.304810754525) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.068895964511, -0.304810754525) * inch, "mid" : vector(-0.054378738854, -0.302460088474) * inch, "end" : vector(-0.045541773316, -0.290704940167) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.045541773316, -0.290704940167) * inch, "end" : vector(-0.031882347363, -0.239727268508) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.031882347363, -0.239727268508) * inch, "mid" : vector(0, -0.215263082936) * inch, "end" : vector(0.031882347363, -0.239727268508) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.031882347363, -0.239727268508) * inch, "end" : vector(0.045541773316, -0.290704940167) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.045541773316, -0.290704940167) * inch, "mid" : vector(0.054378738854, -0.302460088474) * inch, "end" : vector(0.068895964511, -0.304810754525) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.068895964511, -0.304810754525) * inch, "mid" : vector(0.080880951595, -0.301851820715) * inch, "end" : vector(0.092739721778, -0.298421839021) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.092739721778, -0.298421839021) * inch, "mid" : vector(0.104136674963, -0.289127489677) * inch, "end" : vector(0.105912137459, -0.274528749848) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.105912137459, -0.274528749848) * inch, "end" : vector(0.092252711506, -0.223551078189) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.092252711506, -0.223551078189) * inch, "mid" : vector(0.107631541468, -0.18642329832) * inch, "end" : vector(0.147474557002, -0.191668730826) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.147474557002, -0.191668730826) * inch, "end" : vector(0.184792802708, -0.228986976533) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.184792802708, -0.228986976533) * inch, "mid" : vector(0.198323413511, -0.234748750822) * inch, "end" : vector(0.212071032747, -0.22952587451) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.212071032747, -0.22952587451) * inch, "mid" : vector(0.220970869121, -0.220970869121) * inch, "end" : vector(0.22952587451, -0.212071032747) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.22952587451, -0.212071032747) * inch, "mid" : vector(0.234748750822, -0.198323413511) * inch, "end" : vector(0.228986976533, -0.184792802708) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.228986976533, -0.184792802708) * inch, "end" : vector(0.191668730826, -0.147474557002) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.191668730826, -0.147474557002) * inch, "mid" : vector(0.18642329832, -0.107631541468) * inch, "end" : vector(0.223551078189, -0.092252711506) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.223551078189, -0.092252711506) * inch, "end" : vector(0.274528749848, -0.105912137459) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.274528749848, -0.105912137459) * inch, "mid" : vector(0.289127489677, -0.104136674963) * inch, "end" : vector(0.298421839021, -0.092739721778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.298421839021, -0.092739721778) * inch, "mid" : vector(0.301851820715, -0.080880951595) * inch, "end" : vector(0.304810754525, -0.068895964511) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.304810754525, -0.068895964511) * inch, "mid" : vector(0.302460088474, -0.054378738854) * inch, "end" : vector(0.290704940167, -0.045541773316) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.290704940167, -0.045541773316) * inch, "end" : vector(0.239727268508, -0.031882347363) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.239727268508, -0.031882347363) * inch, "mid" : vector(0.215263082936, 0) * inch, "end" : vector(0.239727268508, 0.031882347363) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.239727268508, 0.031882347363) * inch, "end" : vector(0.290704940167, 0.045541773316) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.290704940167, 0.045541773316) * inch, "mid" : vector(0.302460088474, 0.054378738854) * inch, "end" : vector(0.304810754525, 0.068895964511) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.304810754525, 0.068895964511) * inch, "mid" : vector(0.301851820715, 0.080880951595) * inch, "end" : vector(0.298421839021, 0.092739721778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.298421839021, 0.092739721778) * inch, "mid" : vector(0.289127489677, 0.104136674963) * inch, "end" : vector(0.274528749848, 0.105912137459) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.274528749848, 0.105912137459) * inch, "end" : vector(0.223551078189, 0.092252711506) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.223551078189, 0.092252711506) * inch, "mid" : vector(0.18642329832, 0.107631541468) * inch, "end" : vector(0.191668730826, 0.147474557002) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.191668730826, 0.147474557002) * inch, "end" : vector(0.228986976533, 0.184792802708) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.228986976533, 0.184792802708) * inch, "mid" : vector(0.234748750822, 0.198323413511) * inch, "end" : vector(0.22952587451, 0.212071032747) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.22952587451, 0.212071032747) * inch, "mid" : vector(0.220970869121, 0.220970869121) * inch, "end" : vector(0.212071032747, 0.22952587451) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.212071032747, 0.22952587451) * inch, "mid" : vector(0.198323413511, 0.234748750822) * inch, "end" : vector(0.184792802708, 0.228986976533) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.184792802708, 0.228986976533) * inch, "end" : vector(0.147474557002, 0.191668730826) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.147474557002, 0.191668730826) * inch, "mid" : vector(0.107631541468, 0.18642329832) * inch, "end" : vector(0.092252711506, 0.223551078189) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.092252711506, 0.223551078189) * inch, "end" : vector(0.105912137459, 0.274528749848) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.105912137459, 0.274528749848) * inch, "mid" : vector(0.104136674963, 0.289127489677) * inch, "end" : vector(0.092739721778, 0.298421839021) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.092739721778, 0.298421839021) * inch, "mid" : vector(0.080880951595, 0.301851820715) * inch, "end" : vector(0.068895964511, 0.304810754525) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.068895964511, 0.304810754525) * inch, "mid" : vector(0.054378738854, 0.302460088474) * inch, "end" : vector(0.045541773316, 0.290704940167) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.045541773316, 0.290704940167) * inch, "end" : vector(0.031882347363, 0.239727268508) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.031882347363, 0.239727268508) * inch, "mid" : vector(0, 0.215263082936) * inch, "end" : vector(-0.031882347363, 0.239727268508) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.031882347363, 0.239727268508) * inch, "end" : vector(-0.045541773316, 0.290704940167) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.045541773316, 0.290704940167) * inch, "mid" : vector(-0.054378738854, 0.302460088474) * inch, "end" : vector(-0.068895964511, 0.304810754525) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.068895964511, 0.304810754525) * inch, "mid" : vector(-0.080880951595, 0.301851820715) * inch, "end" : vector(-0.092739721778, 0.298421839021) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.092739721778, 0.298421839021) * inch, "mid" : vector(-0.104136674963, 0.289127489677) * inch, "end" : vector(-0.105912137459, 0.274528749848) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.105912137459, 0.274528749848) * inch, "end" : vector(-0.092252711506, 0.223551078189) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.092252711506, 0.223551078189) * inch, "mid" : vector(-0.107631541468, 0.18642329832) * inch, "end" : vector(-0.147474557002, 0.191668730826) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.147474557002, 0.191668730826) * inch, "end" : vector(-0.184792802708, 0.228986976533) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.184792802708, 0.228986976533) * inch, "mid" : vector(-0.198323413511, 0.234748750822) * inch, "end" : vector(-0.212071032747, 0.22952587451) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.212071032747, 0.22952587451) * inch, "mid" : vector(-0.220970869121, 0.220970869121) * inch, "end" : vector(-0.22952587451, 0.212071032747) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.22952587451, 0.212071032747) * inch, "mid" : vector(-0.234748750822, 0.198323413511) * inch, "end" : vector(-0.228986976533, 0.184792802708) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.228986976533, 0.184792802708) * inch, "end" : vector(-0.191668730826, 0.147474557002) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.191668730826, 0.147474557002) * inch, "mid" : vector(-0.18642329832, 0.107631541468) * inch, "end" : vector(-0.223551078189, 0.092252711506) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.223551078189, 0.092252711506) * inch, "end" : vector(-0.274528749848, 0.105912137459) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.274528749848, 0.105912137459) * inch, "mid" : vector(-0.289127489677, 0.104136674963) * inch, "end" : vector(-0.298421839021, 0.092739721778) * inch },
        ] as SketchDataArray;

export const TTB_HEX_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.0625, 0.419855715851) * inch, "end" : vector(0.0625, 0.478114787473) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.0625, 0.478114787473) * inch, "mid" : vector(0.057254942675, 0.491616330594) * inch, "end" : vector(0.044270833333, 0.498036236951) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.044270833333, 0.498036236951) * inch, "mid" : vector(0, 0.5) * inch, "end" : vector(-0.044270833333, 0.498036236951) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.044270833333, 0.498036236951) * inch, "mid" : vector(-0.057254942675, 0.491616330594) * inch, "end" : vector(-0.0625, 0.478114787473) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.0625, 0.478114787473) * inch, "end" : vector(-0.0625, 0.419855715851) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.0625, 0.419855715851) * inch, "mid" : vector(-0.099559047745, 0.371559424537) * inch, "end" : vector(-0.155801270189, 0.394855715851) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.155801270189, 0.394855715851) * inch, "end" : vector(-0.184930806, 0.445309551876) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.184930806, 0.445309551876) * inch, "mid" : vector(-0.196223930449, 0.454379702547) * inch, "end" : vector(-0.210678452162, 0.453447449871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.210678452162, 0.453447449871) * inch, "mid" : vector(-0.25, 0.433012701892) * inch, "end" : vector(-0.287357784789, 0.409176616538) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.287357784789, 0.409176616538) * inch, "mid" : vector(-0.295392400146, 0.397124759873) * inch, "end" : vector(-0.293183981473, 0.382809551876) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.293183981473, 0.382809551876) * inch, "end" : vector(-0.264054445662, 0.332355715851) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.264054445662, 0.332355715851) * inch, "mid" : vector(-0.272000376792, 0.272000376792) * inch, "end" : vector(-0.332355715851, 0.264054445662) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.332355715851, 0.264054445662) * inch, "end" : vector(-0.382809551876, 0.293183981473) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.382809551876, 0.293183981473) * inch, "mid" : vector(-0.397124759873, 0.295392400146) * inch, "end" : vector(-0.409176616538, 0.287357784789) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.409176616538, 0.287357784789) * inch, "mid" : vector(-0.433012701892, 0.25) * inch, "end" : vector(-0.453447449871, 0.210678452162) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.453447449871, 0.210678452162) * inch, "mid" : vector(-0.454379702547, 0.196223930449) * inch, "end" : vector(-0.445309551876, 0.184930806) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.445309551876, 0.184930806) * inch, "end" : vector(-0.394855715851, 0.155801270189) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.394855715851, 0.155801270189) * inch, "mid" : vector(-0.371559424537, 0.099559047745) * inch, "end" : vector(-0.419855715851, 0.0625) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.419855715851, 0.0625) * inch, "end" : vector(-0.478114787473, 0.0625) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.478114787473, 0.0625) * inch, "mid" : vector(-0.491616330594, 0.057254942675) * inch, "end" : vector(-0.498036236951, 0.044270833333) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.498036236951, 0.044270833333) * inch, "mid" : vector(-0.5, 0) * inch, "end" : vector(-0.498036236951, -0.044270833333) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.498036236951, -0.044270833333) * inch, "mid" : vector(-0.491616330594, -0.057254942675) * inch, "end" : vector(-0.478114787473, -0.0625) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.478114787473, -0.0625) * inch, "end" : vector(-0.419855715851, -0.0625) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.419855715851, -0.0625) * inch, "mid" : vector(-0.371559424537, -0.099559047745) * inch, "end" : vector(-0.394855715851, -0.155801270189) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.394855715851, -0.155801270189) * inch, "end" : vector(-0.445309551876, -0.184930806) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.445309551876, -0.184930806) * inch, "mid" : vector(-0.454379702547, -0.196223930449) * inch, "end" : vector(-0.453447449871, -0.210678452162) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.453447449871, -0.210678452162) * inch, "mid" : vector(-0.433012701892, -0.25) * inch, "end" : vector(-0.409176616538, -0.287357784789) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.409176616538, -0.287357784789) * inch, "mid" : vector(-0.397124759873, -0.295392400146) * inch, "end" : vector(-0.382809551876, -0.293183981473) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.382809551876, -0.293183981473) * inch, "end" : vector(-0.332355715851, -0.264054445662) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.332355715851, -0.264054445662) * inch, "mid" : vector(-0.272000376792, -0.272000376792) * inch, "end" : vector(-0.264054445662, -0.332355715851) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.264054445662, -0.332355715851) * inch, "end" : vector(-0.293183981473, -0.382809551876) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.293183981473, -0.382809551876) * inch, "mid" : vector(-0.295392400146, -0.397124759873) * inch, "end" : vector(-0.287357784789, -0.409176616538) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.287357784789, -0.409176616538) * inch, "mid" : vector(-0.25, -0.433012701892) * inch, "end" : vector(-0.210678452162, -0.453447449871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.210678452162, -0.453447449871) * inch, "mid" : vector(-0.196223930449, -0.454379702547) * inch, "end" : vector(-0.184930806, -0.445309551876) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.184930806, -0.445309551876) * inch, "end" : vector(-0.155801270189, -0.394855715851) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.155801270189, -0.394855715851) * inch, "mid" : vector(-0.099559047745, -0.371559424537) * inch, "end" : vector(-0.0625, -0.419855715851) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.0625, -0.419855715851) * inch, "end" : vector(-0.0625, -0.478114787473) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.0625, -0.478114787473) * inch, "mid" : vector(-0.057254942675, -0.491616330594) * inch, "end" : vector(-0.044270833333, -0.498036236951) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.044270833333, -0.498036236951) * inch, "mid" : vector(0, -0.5) * inch, "end" : vector(0.044270833333, -0.498036236951) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.044270833333, -0.498036236951) * inch, "mid" : vector(0.057254942675, -0.491616330594) * inch, "end" : vector(0.0625, -0.478114787473) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.0625, -0.478114787473) * inch, "end" : vector(0.0625, -0.419855715851) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.0625, -0.419855715851) * inch, "mid" : vector(0.099559047745, -0.371559424537) * inch, "end" : vector(0.155801270189, -0.394855715851) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.155801270189, -0.394855715851) * inch, "end" : vector(0.184930806, -0.445309551876) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.184930806, -0.445309551876) * inch, "mid" : vector(0.196223930449, -0.454379702547) * inch, "end" : vector(0.210678452162, -0.453447449871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.210678452162, -0.453447449871) * inch, "mid" : vector(0.25, -0.433012701892) * inch, "end" : vector(0.287357784789, -0.409176616538) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.287357784789, -0.409176616538) * inch, "mid" : vector(0.295392400146, -0.397124759873) * inch, "end" : vector(0.293183981473, -0.382809551876) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.293183981473, -0.382809551876) * inch, "end" : vector(0.264054445662, -0.332355715851) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.264054445662, -0.332355715851) * inch, "mid" : vector(0.272000376792, -0.272000376792) * inch, "end" : vector(0.332355715851, -0.264054445662) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.332355715851, -0.264054445662) * inch, "end" : vector(0.382809551876, -0.293183981473) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.382809551876, -0.293183981473) * inch, "mid" : vector(0.397124759873, -0.295392400146) * inch, "end" : vector(0.409176616538, -0.287357784789) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.409176616538, -0.287357784789) * inch, "mid" : vector(0.433012701892, -0.25) * inch, "end" : vector(0.453447449871, -0.210678452162) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.453447449871, -0.210678452162) * inch, "mid" : vector(0.454379702547, -0.196223930449) * inch, "end" : vector(0.445309551876, -0.184930806) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.445309551876, -0.184930806) * inch, "end" : vector(0.394855715851, -0.155801270189) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.394855715851, -0.155801270189) * inch, "mid" : vector(0.371559424537, -0.099559047745) * inch, "end" : vector(0.419855715851, -0.0625) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.419855715851, -0.0625) * inch, "end" : vector(0.478114787473, -0.0625) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.478114787473, -0.0625) * inch, "mid" : vector(0.491616330594, -0.057254942675) * inch, "end" : vector(0.498036236951, -0.044270833333) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.498036236951, -0.044270833333) * inch, "mid" : vector(0.5, 0) * inch, "end" : vector(0.498036236951, 0.044270833333) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.498036236951, 0.044270833333) * inch, "mid" : vector(0.491616330594, 0.057254942675) * inch, "end" : vector(0.478114787473, 0.0625) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.478114787473, 0.0625) * inch, "end" : vector(0.419855715851, 0.0625) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.419855715851, 0.0625) * inch, "mid" : vector(0.371559424537, 0.099559047745) * inch, "end" : vector(0.394855715851, 0.155801270189) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.394855715851, 0.155801270189) * inch, "end" : vector(0.445309551876, 0.184930806) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.445309551876, 0.184930806) * inch, "mid" : vector(0.454379702547, 0.196223930449) * inch, "end" : vector(0.453447449871, 0.210678452162) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.453447449871, 0.210678452162) * inch, "mid" : vector(0.433012701892, 0.25) * inch, "end" : vector(0.409176616538, 0.287357784789) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.409176616538, 0.287357784789) * inch, "mid" : vector(0.397124759873, 0.295392400146) * inch, "end" : vector(0.382809551876, 0.293183981473) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.382809551876, 0.293183981473) * inch, "end" : vector(0.332355715851, 0.264054445662) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.332355715851, 0.264054445662) * inch, "mid" : vector(0.272000376792, 0.272000376792) * inch, "end" : vector(0.264054445662, 0.332355715851) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.264054445662, 0.332355715851) * inch, "end" : vector(0.293183981473, 0.382809551876) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.293183981473, 0.382809551876) * inch, "mid" : vector(0.295392400146, 0.397124759873) * inch, "end" : vector(0.287357784789, 0.409176616538) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.287357784789, 0.409176616538) * inch, "mid" : vector(0.25, 0.433012701892) * inch, "end" : vector(0.210678452162, 0.453447449871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.210678452162, 0.453447449871) * inch, "mid" : vector(0.196223930449, 0.454379702547) * inch, "end" : vector(0.184930806, 0.445309551876) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.184930806, 0.445309551876) * inch, "end" : vector(0.155801270189, 0.394855715851) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.155801270189, 0.394855715851) * inch, "mid" : vector(0.099559047745, 0.371559424537) * inch, "end" : vector(0.0625, 0.419855715851) * inch },
        ] as SketchDataArray;

export const TTB_HEX_7MM_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.239810518617, -0.03125) * inch, "end" : vector(0.292586487819, -0.03125) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.292586487819, -0.03125) * inch, "mid" : vector(0.306228264143, -0.02575660302) * inch, "end" : vector(0.312256167673, -0.012342436975) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.312256167673, -0.012342436975) * inch, "mid" : vector(0.3125, 0) * inch, "end" : vector(0.312256167673, 0.012342436975) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.312256167673, 0.012342436975) * inch, "mid" : vector(0.306228264143, 0.02575660302) * inch, "end" : vector(0.292586487819, 0.03125) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.292586487819, 0.03125) * inch, "end" : vector(0.239810518617, 0.03125) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.239810518617, 0.03125) * inch, "mid" : vector(0.207928171255, 0.055714185571) * inch, "end" : vector(0.223307001217, 0.09284196544) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.223307001217, 0.09284196544) * inch, "end" : vector(0.269012331255, 0.119229950041) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.269012331255, 0.119229950041) * inch, "mid" : vector(0.278079757615, 0.130808259541) * inch, "end" : vector(0.27659299218, 0.145439219871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.27659299218, 0.145439219871) * inch, "mid" : vector(0.270632938683, 0.15625) * inch, "end" : vector(0.264250555205, 0.166816947801) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.264250555205, 0.166816947801) * inch, "mid" : vector(0.252323154595, 0.175420004602) * inch, "end" : vector(0.237762331255, 0.173356537778) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.237762331255, 0.173356537778) * inch, "end" : vector(0.192057001217, 0.146968553177) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.192057001217, 0.146968553177) * inch, "mid" : vector(0.152213985683, 0.152213985683) * inch, "end" : vector(0.146968553177, 0.192057001217) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.146968553177, 0.192057001217) * inch, "end" : vector(0.173356537778, 0.237762331255) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.173356537778, 0.237762331255) * inch, "mid" : vector(0.175420004602, 0.252323154595) * inch, "end" : vector(0.166816947801, 0.264250555205) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.166816947801, 0.264250555205) * inch, "mid" : vector(0.15625, 0.270632938683) * inch, "end" : vector(0.145439219871, 0.27659299218) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.145439219871, 0.27659299218) * inch, "mid" : vector(0.130808259541, 0.278079757615) * inch, "end" : vector(0.119229950041, 0.269012331255) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.119229950041, 0.269012331255) * inch, "end" : vector(0.09284196544, 0.223307001217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.09284196544, 0.223307001217) * inch, "mid" : vector(0.055714185571, 0.207928171255) * inch, "end" : vector(0.03125, 0.239810518617) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.03125, 0.239810518617) * inch, "end" : vector(0.03125, 0.292586487819) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.03125, 0.292586487819) * inch, "mid" : vector(0.02575660302, 0.306228264143) * inch, "end" : vector(0.012342436975, 0.312256167673) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.012342436975, 0.312256167673) * inch, "mid" : vector(0, 0.3125) * inch, "end" : vector(-0.012342436975, 0.312256167673) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.012342436975, 0.312256167673) * inch, "mid" : vector(-0.02575660302, 0.306228264143) * inch, "end" : vector(-0.03125, 0.292586487819) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.03125, 0.292586487819) * inch, "end" : vector(-0.03125, 0.239810518617) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.03125, 0.239810518617) * inch, "mid" : vector(-0.055714185571, 0.207928171255) * inch, "end" : vector(-0.09284196544, 0.223307001217) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.09284196544, 0.223307001217) * inch, "end" : vector(-0.119229950041, 0.269012331255) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.119229950041, 0.269012331255) * inch, "mid" : vector(-0.130808259541, 0.278079757615) * inch, "end" : vector(-0.145439219871, 0.27659299218) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.145439219871, 0.27659299218) * inch, "mid" : vector(-0.15625, 0.270632938683) * inch, "end" : vector(-0.166816947801, 0.264250555205) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.166816947801, 0.264250555205) * inch, "mid" : vector(-0.175420004602, 0.252323154595) * inch, "end" : vector(-0.173356537778, 0.237762331255) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.173356537778, 0.237762331255) * inch, "end" : vector(-0.146968553177, 0.192057001217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.146968553177, 0.192057001217) * inch, "mid" : vector(-0.152213985683, 0.152213985683) * inch, "end" : vector(-0.192057001217, 0.146968553177) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.192057001217, 0.146968553177) * inch, "end" : vector(-0.237762331255, 0.173356537778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.237762331255, 0.173356537778) * inch, "mid" : vector(-0.252323154595, 0.175420004602) * inch, "end" : vector(-0.264250555205, 0.166816947801) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.264250555205, 0.166816947801) * inch, "mid" : vector(-0.270632938683, 0.15625) * inch, "end" : vector(-0.27659299218, 0.145439219871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.27659299218, 0.145439219871) * inch, "mid" : vector(-0.278079757615, 0.130808259541) * inch, "end" : vector(-0.269012331255, 0.119229950041) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.269012331255, 0.119229950041) * inch, "end" : vector(-0.223307001217, 0.09284196544) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.223307001217, 0.09284196544) * inch, "mid" : vector(-0.207928171255, 0.055714185571) * inch, "end" : vector(-0.239810518617, 0.03125) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.239810518617, 0.03125) * inch, "end" : vector(-0.292586487819, 0.03125) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.292586487819, 0.03125) * inch, "mid" : vector(-0.306228264143, 0.02575660302) * inch, "end" : vector(-0.312256167673, 0.012342436975) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.312256167673, 0.012342436975) * inch, "mid" : vector(-0.3125, 0) * inch, "end" : vector(-0.312256167673, -0.012342436975) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.312256167673, -0.012342436975) * inch, "mid" : vector(-0.306228264143, -0.02575660302) * inch, "end" : vector(-0.292586487819, -0.03125) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.292586487819, -0.03125) * inch, "end" : vector(-0.239810518617, -0.03125) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.239810518617, -0.03125) * inch, "mid" : vector(-0.207928171255, -0.055714185571) * inch, "end" : vector(-0.223307001217, -0.09284196544) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.223307001217, -0.09284196544) * inch, "end" : vector(-0.269012331255, -0.119229950041) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.269012331255, -0.119229950041) * inch, "mid" : vector(-0.278079757615, -0.130808259541) * inch, "end" : vector(-0.27659299218, -0.145439219871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.27659299218, -0.145439219871) * inch, "mid" : vector(-0.270632938683, -0.15625) * inch, "end" : vector(-0.264250555205, -0.166816947801) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.264250555205, -0.166816947801) * inch, "mid" : vector(-0.252323154595, -0.175420004602) * inch, "end" : vector(-0.237762331255, -0.173356537778) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.237762331255, -0.173356537778) * inch, "end" : vector(-0.192057001217, -0.146968553177) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.192057001217, -0.146968553177) * inch, "mid" : vector(-0.152213985683, -0.152213985683) * inch, "end" : vector(-0.146968553177, -0.192057001217) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.146968553177, -0.192057001217) * inch, "end" : vector(-0.173356537778, -0.237762331255) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.173356537778, -0.237762331255) * inch, "mid" : vector(-0.175420004602, -0.252323154595) * inch, "end" : vector(-0.166816947801, -0.264250555205) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.166816947801, -0.264250555205) * inch, "mid" : vector(-0.15625, -0.270632938683) * inch, "end" : vector(-0.145439219871, -0.27659299218) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.145439219871, -0.27659299218) * inch, "mid" : vector(-0.130808259541, -0.278079757615) * inch, "end" : vector(-0.119229950041, -0.269012331255) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.119229950041, -0.269012331255) * inch, "end" : vector(-0.09284196544, -0.223307001217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.09284196544, -0.223307001217) * inch, "mid" : vector(-0.055714185571, -0.207928171255) * inch, "end" : vector(-0.03125, -0.239810518617) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.03125, -0.239810518617) * inch, "end" : vector(-0.03125, -0.292586487819) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.03125, -0.292586487819) * inch, "mid" : vector(-0.02575660302, -0.306228264143) * inch, "end" : vector(-0.012342436975, -0.312256167673) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.012342436975, -0.312256167673) * inch, "mid" : vector(0, -0.3125) * inch, "end" : vector(0.012342436975, -0.312256167673) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.012342436975, -0.312256167673) * inch, "mid" : vector(0.02575660302, -0.306228264143) * inch, "end" : vector(0.03125, -0.292586487819) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.03125, -0.292586487819) * inch, "end" : vector(0.03125, -0.239810518617) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.03125, -0.239810518617) * inch, "mid" : vector(0.055714185571, -0.207928171255) * inch, "end" : vector(0.09284196544, -0.223307001217) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.09284196544, -0.223307001217) * inch, "end" : vector(0.119229950041, -0.269012331255) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.119229950041, -0.269012331255) * inch, "mid" : vector(0.130808259541, -0.278079757615) * inch, "end" : vector(0.145439219871, -0.27659299218) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.145439219871, -0.27659299218) * inch, "mid" : vector(0.15625, -0.270632938683) * inch, "end" : vector(0.166816947801, -0.264250555205) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.166816947801, -0.264250555205) * inch, "mid" : vector(0.175420004602, -0.252323154595) * inch, "end" : vector(0.173356537778, -0.237762331255) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.173356537778, -0.237762331255) * inch, "end" : vector(0.146968553177, -0.192057001217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.146968553177, -0.192057001217) * inch, "mid" : vector(0.152213985683, -0.152213985683) * inch, "end" : vector(0.192057001217, -0.146968553177) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.192057001217, -0.146968553177) * inch, "end" : vector(0.237762331255, -0.173356537778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.237762331255, -0.173356537778) * inch, "mid" : vector(0.252323154595, -0.175420004602) * inch, "end" : vector(0.264250555205, -0.166816947801) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.264250555205, -0.166816947801) * inch, "mid" : vector(0.270632938683, -0.15625) * inch, "end" : vector(0.27659299218, -0.145439219871) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.27659299218, -0.145439219871) * inch, "mid" : vector(0.278079757615, -0.130808259541) * inch, "end" : vector(0.269012331255, -0.119229950041) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.269012331255, -0.119229950041) * inch, "end" : vector(0.223307001217, -0.09284196544) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.223307001217, -0.09284196544) * inch, "mid" : vector(0.207928171255, -0.055714185571) * inch, "end" : vector(0.239810518617, -0.03125) * inch },
        ] as SketchDataArray;

export const TTB_HEX_3_8_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.306028166221, -0.047) * inch, "end" : vector(0.353971750285, -0.047) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.353971750285, -0.047) * inch, "mid" : vector(0.367565452224, -0.041670080695) * inch, "end" : vector(0.373913820724, -0.028521126761) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.373913820724, -0.028521126761) * inch, "mid" : vector(0.375, 0) * inch, "end" : vector(0.373913820724, 0.028521126761) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.373913820724, 0.028521126761) * inch, "mid" : vector(0.367565452224, 0.041670080695) * inch, "end" : vector(0.353971750285, 0.047) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.353971750285, 0.047) * inch, "end" : vector(0.306028166221, 0.047) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.306028166221, 0.047) * inch, "mid" : vector(0.272220762301, 0.072941333421) * inch, "end" : vector(0.288528166221, 0.112310889132) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.288528166221, 0.112310889132) * inch, "end" : vector(0.330048527969, 0.136282681165) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.330048527969, 0.136282681165) * inch, "mid" : vector(0.339156059527, 0.147695377652) * inch, "end" : vector(0.338079430953, 0.162256890043) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.338079430953, 0.162256890043) * inch, "mid" : vector(0.324759526419, 0.1875) * inch, "end" : vector(0.309558304193, 0.211656930681) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.309558304193, 0.211656930681) * inch, "mid" : vector(0.297485978832, 0.219870074572) * inch, "end" : vector(0.283048527969, 0.21768906912) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.283048527969, 0.21768906912) * inch, "end" : vector(0.241528166221, 0.193717277088) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.241528166221, 0.193717277088) * inch, "mid" : vector(0.199279428879, 0.199279428879) * inch, "end" : vector(0.193717277088, 0.241528166221) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.193717277088, 0.241528166221) * inch, "end" : vector(0.21768906912, 0.283048527969) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.21768906912, 0.283048527969) * inch, "mid" : vector(0.219870074572, 0.297485978832) * inch, "end" : vector(0.211656930681, 0.309558304193) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.211656930681, 0.309558304193) * inch, "mid" : vector(0.1875, 0.324759526419) * inch, "end" : vector(0.162256890043, 0.338079430953) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.162256890043, 0.338079430953) * inch, "mid" : vector(0.147695377652, 0.339156059527) * inch, "end" : vector(0.136282681165, 0.330048527969) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.136282681165, 0.330048527969) * inch, "end" : vector(0.112310889132, 0.288528166221) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.112310889132, 0.288528166221) * inch, "mid" : vector(0.072941333421, 0.272220762301) * inch, "end" : vector(0.047, 0.306028166221) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.047, 0.306028166221) * inch, "end" : vector(0.047, 0.353971750285) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.047, 0.353971750285) * inch, "mid" : vector(0.041670080695, 0.367565452224) * inch, "end" : vector(0.028521126761, 0.373913820724) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.028521126761, 0.373913820724) * inch, "mid" : vector(0, 0.375) * inch, "end" : vector(-0.028521126761, 0.373913820724) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.028521126761, 0.373913820724) * inch, "mid" : vector(-0.041670080695, 0.367565452224) * inch, "end" : vector(-0.047, 0.353971750285) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.047, 0.353971750285) * inch, "end" : vector(-0.047, 0.306028166221) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.047, 0.306028166221) * inch, "mid" : vector(-0.072941333421, 0.272220762301) * inch, "end" : vector(-0.112310889132, 0.288528166221) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.112310889132, 0.288528166221) * inch, "end" : vector(-0.136282681165, 0.330048527969) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.136282681165, 0.330048527969) * inch, "mid" : vector(-0.147695377652, 0.339156059527) * inch, "end" : vector(-0.162256890043, 0.338079430953) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.162256890043, 0.338079430953) * inch, "mid" : vector(-0.1875, 0.324759526419) * inch, "end" : vector(-0.211656930681, 0.309558304193) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.211656930681, 0.309558304193) * inch, "mid" : vector(-0.219870074572, 0.297485978832) * inch, "end" : vector(-0.21768906912, 0.283048527969) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.21768906912, 0.283048527969) * inch, "end" : vector(-0.193717277088, 0.241528166221) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.193717277088, 0.241528166221) * inch, "mid" : vector(-0.199279428879, 0.199279428879) * inch, "end" : vector(-0.241528166221, 0.193717277088) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.241528166221, 0.193717277088) * inch, "end" : vector(-0.283048527969, 0.21768906912) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.283048527969, 0.21768906912) * inch, "mid" : vector(-0.297485978832, 0.219870074572) * inch, "end" : vector(-0.309558304193, 0.211656930681) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.309558304193, 0.211656930681) * inch, "mid" : vector(-0.324759526419, 0.1875) * inch, "end" : vector(-0.338079430953, 0.162256890043) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.338079430953, 0.162256890043) * inch, "mid" : vector(-0.339156059527, 0.147695377652) * inch, "end" : vector(-0.330048527969, 0.136282681165) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.330048527969, 0.136282681165) * inch, "end" : vector(-0.288528166221, 0.112310889132) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.288528166221, 0.112310889132) * inch, "mid" : vector(-0.272220762301, 0.072941333421) * inch, "end" : vector(-0.306028166221, 0.047) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.306028166221, 0.047) * inch, "end" : vector(-0.353971750285, 0.047) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.353971750285, 0.047) * inch, "mid" : vector(-0.367565452224, 0.041670080695) * inch, "end" : vector(-0.373913820724, 0.028521126761) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.373913820724, 0.028521126761) * inch, "mid" : vector(-0.375, 0) * inch, "end" : vector(-0.373913820724, -0.028521126761) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.373913820724, -0.028521126761) * inch, "mid" : vector(-0.367565452224, -0.041670080695) * inch, "end" : vector(-0.353971750285, -0.047) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.353971750285, -0.047) * inch, "end" : vector(-0.306028166221, -0.047) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.306028166221, -0.047) * inch, "mid" : vector(-0.272220762301, -0.072941333421) * inch, "end" : vector(-0.288528166221, -0.112310889132) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.288528166221, -0.112310889132) * inch, "end" : vector(-0.330048527969, -0.136282681165) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.330048527969, -0.136282681165) * inch, "mid" : vector(-0.339156059527, -0.147695377652) * inch, "end" : vector(-0.338079430953, -0.162256890043) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.338079430953, -0.162256890043) * inch, "mid" : vector(-0.324759526419, -0.1875) * inch, "end" : vector(-0.309558304193, -0.211656930681) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.309558304193, -0.211656930681) * inch, "mid" : vector(-0.297485978832, -0.219870074572) * inch, "end" : vector(-0.283048527969, -0.21768906912) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.283048527969, -0.21768906912) * inch, "end" : vector(-0.241528166221, -0.193717277088) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.241528166221, -0.193717277088) * inch, "mid" : vector(-0.199279428879, -0.199279428879) * inch, "end" : vector(-0.193717277088, -0.241528166221) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.193717277088, -0.241528166221) * inch, "end" : vector(-0.21768906912, -0.283048527969) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.21768906912, -0.283048527969) * inch, "mid" : vector(-0.219870074572, -0.297485978832) * inch, "end" : vector(-0.211656930681, -0.309558304193) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.211656930681, -0.309558304193) * inch, "mid" : vector(-0.1875, -0.324759526419) * inch, "end" : vector(-0.162256890043, -0.338079430953) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.162256890043, -0.338079430953) * inch, "mid" : vector(-0.147695377652, -0.339156059527) * inch, "end" : vector(-0.136282681165, -0.330048527969) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.136282681165, -0.330048527969) * inch, "end" : vector(-0.112310889132, -0.288528166221) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.112310889132, -0.288528166221) * inch, "mid" : vector(-0.072941333421, -0.272220762301) * inch, "end" : vector(-0.047, -0.306028166221) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.047, -0.306028166221) * inch, "end" : vector(-0.047, -0.353971750285) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.047, -0.353971750285) * inch, "mid" : vector(-0.041670080695, -0.367565452224) * inch, "end" : vector(-0.028521126761, -0.373913820724) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.028521126761, -0.373913820724) * inch, "mid" : vector(0, -0.375) * inch, "end" : vector(0.028521126761, -0.373913820724) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.028521126761, -0.373913820724) * inch, "mid" : vector(0.041670080695, -0.367565452224) * inch, "end" : vector(0.047, -0.353971750285) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.047, -0.353971750285) * inch, "end" : vector(0.047, -0.306028166221) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.047, -0.306028166221) * inch, "mid" : vector(0.072941333421, -0.272220762301) * inch, "end" : vector(0.112310889132, -0.288528166221) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.112310889132, -0.288528166221) * inch, "end" : vector(0.136282681165, -0.330048527969) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.136282681165, -0.330048527969) * inch, "mid" : vector(0.147695377652, -0.339156059527) * inch, "end" : vector(0.162256890043, -0.338079430953) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.162256890043, -0.338079430953) * inch, "mid" : vector(0.1875, -0.324759526419) * inch, "end" : vector(0.211656930681, -0.309558304193) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.211656930681, -0.309558304193) * inch, "mid" : vector(0.219870074572, -0.297485978832) * inch, "end" : vector(0.21768906912, -0.283048527969) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.21768906912, -0.283048527969) * inch, "end" : vector(0.193717277088, -0.241528166221) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.193717277088, -0.241528166221) * inch, "mid" : vector(0.199279428879, -0.199279428879) * inch, "end" : vector(0.241528166221, -0.193717277088) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.241528166221, -0.193717277088) * inch, "end" : vector(0.283048527969, -0.21768906912) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.283048527969, -0.21768906912) * inch, "mid" : vector(0.297485978832, -0.219870074572) * inch, "end" : vector(0.309558304193, -0.211656930681) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.309558304193, -0.211656930681) * inch, "mid" : vector(0.324759526419, -0.1875) * inch, "end" : vector(0.338079430953, -0.162256890043) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.338079430953, -0.162256890043) * inch, "mid" : vector(0.339156059527, -0.147695377652) * inch, "end" : vector(0.330048527969, -0.136282681165) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.330048527969, -0.136282681165) * inch, "end" : vector(0.288528166221, -0.112310889132) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.288528166221, -0.112310889132) * inch, "mid" : vector(0.272220762301, -0.072941333421) * inch, "end" : vector(0.306028166221, -0.047) * inch },
        ] as SketchDataArray;

export const LAST_ANVIL_HEX_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.367327835391, -0.05905511811) * inch, "end" : vector(0.469544929634, -0.05905511811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.469544929634, -0.05905511811) * inch, "mid" : vector(0.489758247595, -0.051051929446) * inch, "end" : vector(0.499014276682, -0.031380753138) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.499014276682, -0.031380753138) * inch, "mid" : vector(0.5, 0) * inch, "end" : vector(0.499014276682, 0.031380753138) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.499014276682, 0.031380753138) * inch, "mid" : vector(0.489758247595, 0.051051929446) * inch, "end" : vector(0.469544929634, 0.05905511811) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.469544929634, 0.05905511811) * inch, "end" : vector(0.367327835391, 0.05905511811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.367327835391, 0.05905511811) * inch, "mid" : vector(0.329299259552, 0.088235470665) * inch, "end" : vector(0.347642796021, 0.132520685188) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.347642796021, 0.132520685188) * inch, "end" : vector(0.436165396336, 0.18362923231) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.436165396336, 0.18362923231) * inch, "mid" : vector(0.449669048854, 0.200666855985) * inch, "end" : vector(0.447849417027, 0.222330608934) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.447849417027, 0.222330608934) * inch, "mid" : vector(0.433012701892, 0.25) * inch, "end" : vector(0.416468663889, 0.276683667748) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.416468663889, 0.276683667748) * inch, "mid" : vector(0.398617119407, 0.28909139161) * inch, "end" : vector(0.377110278226, 0.285915697324) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.377110278226, 0.285915697324) * inch, "end" : vector(0.28858767791, 0.234807150202) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.28858767791, 0.234807150202) * inch, "mid" : vector(0.241063788887, 0.241063788887) * inch, "end" : vector(0.234807150202, 0.28858767791) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.234807150202, 0.28858767791) * inch, "end" : vector(0.285915697324, 0.377110278226) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.285915697324, 0.377110278226) * inch, "mid" : vector(0.28909139161, 0.398617119407) * inch, "end" : vector(0.276683667748, 0.416468663889) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.276683667748, 0.416468663889) * inch, "mid" : vector(0.25, 0.433012701892) * inch, "end" : vector(0.222330608934, 0.447849417027) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.222330608934, 0.447849417027) * inch, "mid" : vector(0.200666855985, 0.449669048854) * inch, "end" : vector(0.18362923231, 0.436165396336) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.18362923231, 0.436165396336) * inch, "end" : vector(0.132520685188, 0.347642796021) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.132520685188, 0.347642796021) * inch, "mid" : vector(0.088235470665, 0.329299259552) * inch, "end" : vector(0.05905511811, 0.367327835391) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.05905511811, 0.367327835391) * inch, "end" : vector(0.05905511811, 0.469544929634) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.05905511811, 0.469544929634) * inch, "mid" : vector(0.051051929446, 0.489758247595) * inch, "end" : vector(0.031380753138, 0.499014276682) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.031380753138, 0.499014276682) * inch, "mid" : vector(0, 0.5) * inch, "end" : vector(-0.031380753138, 0.499014276682) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.031380753138, 0.499014276682) * inch, "mid" : vector(-0.051051929446, 0.489758247595) * inch, "end" : vector(-0.05905511811, 0.469544929634) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.05905511811, 0.469544929634) * inch, "end" : vector(-0.05905511811, 0.367327835391) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.05905511811, 0.367327835391) * inch, "mid" : vector(-0.088235470665, 0.329299259552) * inch, "end" : vector(-0.132520685188, 0.347642796021) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.132520685188, 0.347642796021) * inch, "end" : vector(-0.18362923231, 0.436165396336) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.18362923231, 0.436165396336) * inch, "mid" : vector(-0.200666855985, 0.449669048854) * inch, "end" : vector(-0.222330608934, 0.447849417027) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.222330608934, 0.447849417027) * inch, "mid" : vector(-0.25, 0.433012701892) * inch, "end" : vector(-0.276683667748, 0.416468663889) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.276683667748, 0.416468663889) * inch, "mid" : vector(-0.28909139161, 0.398617119407) * inch, "end" : vector(-0.285915697324, 0.377110278226) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.285915697324, 0.377110278226) * inch, "end" : vector(-0.234807150202, 0.28858767791) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.234807150202, 0.28858767791) * inch, "mid" : vector(-0.241063788887, 0.241063788887) * inch, "end" : vector(-0.28858767791, 0.234807150202) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.28858767791, 0.234807150202) * inch, "end" : vector(-0.377110278226, 0.285915697324) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.377110278226, 0.285915697324) * inch, "mid" : vector(-0.398617119407, 0.28909139161) * inch, "end" : vector(-0.416468663889, 0.276683667748) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.416468663889, 0.276683667748) * inch, "mid" : vector(-0.433012701892, 0.25) * inch, "end" : vector(-0.447849417027, 0.222330608934) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.447849417027, 0.222330608934) * inch, "mid" : vector(-0.449669048854, 0.200666855985) * inch, "end" : vector(-0.436165396336, 0.18362923231) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.436165396336, 0.18362923231) * inch, "end" : vector(-0.347642796021, 0.132520685188) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.347642796021, 0.132520685188) * inch, "mid" : vector(-0.329299259552, 0.088235470665) * inch, "end" : vector(-0.367327835391, 0.05905511811) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.367327835391, 0.05905511811) * inch, "end" : vector(-0.469544929634, 0.05905511811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.469544929634, 0.05905511811) * inch, "mid" : vector(-0.489758247595, 0.051051929446) * inch, "end" : vector(-0.499014276682, 0.031380753138) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.499014276682, 0.031380753138) * inch, "mid" : vector(-0.5, 0) * inch, "end" : vector(-0.499014276682, -0.031380753138) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.499014276682, -0.031380753138) * inch, "mid" : vector(-0.489758247595, -0.051051929446) * inch, "end" : vector(-0.469544929634, -0.05905511811) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.469544929634, -0.05905511811) * inch, "end" : vector(-0.367327835391, -0.05905511811) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.367327835391, -0.05905511811) * inch, "mid" : vector(-0.329299259552, -0.088235470665) * inch, "end" : vector(-0.347642796021, -0.132520685188) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.347642796021, -0.132520685188) * inch, "end" : vector(-0.436165396336, -0.18362923231) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.436165396336, -0.18362923231) * inch, "mid" : vector(-0.449669048854, -0.200666855985) * inch, "end" : vector(-0.447849417027, -0.222330608934) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.447849417027, -0.222330608934) * inch, "mid" : vector(-0.433012701892, -0.25) * inch, "end" : vector(-0.416468663889, -0.276683667748) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.416468663889, -0.276683667748) * inch, "mid" : vector(-0.398617119407, -0.28909139161) * inch, "end" : vector(-0.377110278226, -0.285915697324) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.377110278226, -0.285915697324) * inch, "end" : vector(-0.28858767791, -0.234807150202) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.28858767791, -0.234807150202) * inch, "mid" : vector(-0.241063788887, -0.241063788887) * inch, "end" : vector(-0.234807150202, -0.28858767791) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.234807150202, -0.28858767791) * inch, "end" : vector(-0.285915697324, -0.377110278226) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.285915697324, -0.377110278226) * inch, "mid" : vector(-0.28909139161, -0.398617119407) * inch, "end" : vector(-0.276683667748, -0.416468663889) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.276683667748, -0.416468663889) * inch, "mid" : vector(-0.25, -0.433012701892) * inch, "end" : vector(-0.222330608934, -0.447849417027) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.222330608934, -0.447849417027) * inch, "mid" : vector(-0.200666855985, -0.449669048854) * inch, "end" : vector(-0.18362923231, -0.436165396336) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.18362923231, -0.436165396336) * inch, "end" : vector(-0.132520685188, -0.347642796021) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.132520685188, -0.347642796021) * inch, "mid" : vector(-0.088235470665, -0.329299259552) * inch, "end" : vector(-0.05905511811, -0.367327835391) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.05905511811, -0.367327835391) * inch, "end" : vector(-0.05905511811, -0.469544929634) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.05905511811, -0.469544929634) * inch, "mid" : vector(-0.051051929446, -0.489758247595) * inch, "end" : vector(-0.031380753138, -0.499014276682) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.031380753138, -0.499014276682) * inch, "mid" : vector(0, -0.5) * inch, "end" : vector(0.031380753138, -0.499014276682) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.031380753138, -0.499014276682) * inch, "mid" : vector(0.051051929446, -0.489758247595) * inch, "end" : vector(0.05905511811, -0.469544929634) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.05905511811, -0.469544929634) * inch, "end" : vector(0.05905511811, -0.367327835391) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.05905511811, -0.367327835391) * inch, "mid" : vector(0.088235470665, -0.329299259552) * inch, "end" : vector(0.132520685188, -0.347642796021) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.132520685188, -0.347642796021) * inch, "end" : vector(0.18362923231, -0.436165396336) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.18362923231, -0.436165396336) * inch, "mid" : vector(0.200666855985, -0.449669048854) * inch, "end" : vector(0.222330608934, -0.447849417027) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.222330608934, -0.447849417027) * inch, "mid" : vector(0.25, -0.433012701892) * inch, "end" : vector(0.276683667748, -0.416468663889) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.276683667748, -0.416468663889) * inch, "mid" : vector(0.28909139161, -0.398617119407) * inch, "end" : vector(0.285915697324, -0.377110278226) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.285915697324, -0.377110278226) * inch, "end" : vector(0.234807150202, -0.28858767791) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.234807150202, -0.28858767791) * inch, "mid" : vector(0.241063788887, -0.241063788887) * inch, "end" : vector(0.28858767791, -0.234807150202) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.28858767791, -0.234807150202) * inch, "end" : vector(0.377110278226, -0.285915697324) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.377110278226, -0.285915697324) * inch, "mid" : vector(0.398617119407, -0.28909139161) * inch, "end" : vector(0.416468663889, -0.276683667748) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.416468663889, -0.276683667748) * inch, "mid" : vector(0.433012701892, -0.25) * inch, "end" : vector(0.447849417027, -0.222330608934) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.447849417027, -0.222330608934) * inch, "mid" : vector(0.449669048854, -0.200666855985) * inch, "end" : vector(0.436165396336, -0.18362923231) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.436165396336, -0.18362923231) * inch, "end" : vector(0.347642796021, -0.132520685188) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.347642796021, -0.132520685188) * inch, "mid" : vector(0.329299259552, -0.088235470665) * inch, "end" : vector(0.367327835391, -0.05905511811) * inch },
        ] as SketchDataArray;

export const LAST_ANVIL_HEX_3_8_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.330595051852, -0.03937007874) * inch, "end" : vector(0.417350980053, -0.03937007874) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.417350980053, -0.03937007874) * inch, "mid" : vector(0.430938547271, -0.03392859202) * inch, "end" : vector(0.437014159325, -0.020612485277) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.437014159325, -0.020612485277) * inch, "mid" : vector(0.4375, 0) * inch, "end" : vector(0.437014159325, 0.020612485277) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.437014159325, 0.020612485277) * inch, "mid" : vector(0.430938547271, 0.03392859202) * inch, "end" : vector(0.417350980053, 0.03937007874) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.417350980053, 0.03937007874) * inch, "end" : vector(0.330595051852, 0.03937007874) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.330595051852, 0.03937007874) * inch, "mid" : vector(0.283059332054, 0.075845519434) * inch, "end" : vector(0.305988752639, 0.131202037588) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.305988752639, 0.131202037588) * inch, "end" : vector(0.38112159039, 0.174580001689) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.38112159039, 0.174580001689) * inch, "mid" : vector(0.390168025417, 0.186086251031) * inch, "end" : vector(0.388771606428, 0.200656143778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.388771606428, 0.200656143778) * inch, "mid" : vector(0.378886114156, 0.21875) * inch, "end" : vector(0.368159121151, 0.236358015547) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.368159121151, 0.236358015547) * inch, "mid" : vector(0.356239433397, 0.24485229624) * inch, "end" : vector(0.34175151165, 0.242770978364) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.34175151165, 0.242770978364) * inch, "end" : vector(0.266618673899, 0.199393014264) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.266618673899, 0.199393014264) * inch, "mid" : vector(0.20721381262, 0.20721381262) * inch, "end" : vector(0.199393014264, 0.266618673899) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.199393014264, 0.266618673899) * inch, "end" : vector(0.242770978364, 0.34175151165) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.242770978364, 0.34175151165) * inch, "mid" : vector(0.24485229624, 0.356239433397) * inch, "end" : vector(0.236358015547, 0.368159121151) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.236358015547, 0.368159121151) * inch, "mid" : vector(0.21875, 0.378886114156) * inch, "end" : vector(0.200656143778, 0.388771606428) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.200656143778, 0.388771606428) * inch, "mid" : vector(0.186086251031, 0.390168025417) * inch, "end" : vector(0.174580001689, 0.38112159039) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.174580001689, 0.38112159039) * inch, "end" : vector(0.131202037588, 0.305988752639) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.131202037588, 0.305988752639) * inch, "mid" : vector(0.075845519434, 0.283059332054) * inch, "end" : vector(0.03937007874, 0.330595051852) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.03937007874, 0.330595051852) * inch, "end" : vector(0.03937007874, 0.417350980053) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.03937007874, 0.417350980053) * inch, "mid" : vector(0.03392859202, 0.430938547271) * inch, "end" : vector(0.020612485277, 0.437014159325) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.020612485277, 0.437014159325) * inch, "mid" : vector(0, 0.4375) * inch, "end" : vector(-0.020612485277, 0.437014159325) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.020612485277, 0.437014159325) * inch, "mid" : vector(-0.03392859202, 0.430938547271) * inch, "end" : vector(-0.03937007874, 0.417350980053) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.03937007874, 0.417350980053) * inch, "end" : vector(-0.03937007874, 0.330595051852) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.03937007874, 0.330595051852) * inch, "mid" : vector(-0.075845519434, 0.283059332054) * inch, "end" : vector(-0.131202037588, 0.305988752639) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.131202037588, 0.305988752639) * inch, "end" : vector(-0.174580001689, 0.38112159039) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.174580001689, 0.38112159039) * inch, "mid" : vector(-0.186086251031, 0.390168025417) * inch, "end" : vector(-0.200656143778, 0.388771606428) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.200656143778, 0.388771606428) * inch, "mid" : vector(-0.21875, 0.378886114156) * inch, "end" : vector(-0.236358015547, 0.368159121151) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.236358015547, 0.368159121151) * inch, "mid" : vector(-0.24485229624, 0.356239433397) * inch, "end" : vector(-0.242770978364, 0.34175151165) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.242770978364, 0.34175151165) * inch, "end" : vector(-0.199393014264, 0.266618673899) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.199393014264, 0.266618673899) * inch, "mid" : vector(-0.20721381262, 0.20721381262) * inch, "end" : vector(-0.266618673899, 0.199393014264) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.266618673899, 0.199393014264) * inch, "end" : vector(-0.34175151165, 0.242770978364) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.34175151165, 0.242770978364) * inch, "mid" : vector(-0.356239433397, 0.24485229624) * inch, "end" : vector(-0.368159121151, 0.236358015547) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.368159121151, 0.236358015547) * inch, "mid" : vector(-0.378886114156, 0.21875) * inch, "end" : vector(-0.388771606428, 0.200656143778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.388771606428, 0.200656143778) * inch, "mid" : vector(-0.390168025417, 0.186086251031) * inch, "end" : vector(-0.38112159039, 0.174580001689) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.38112159039, 0.174580001689) * inch, "end" : vector(-0.305988752639, 0.131202037588) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.305988752639, 0.131202037588) * inch, "mid" : vector(-0.283059332054, 0.075845519434) * inch, "end" : vector(-0.330595051852, 0.03937007874) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.330595051852, 0.03937007874) * inch, "end" : vector(-0.417350980053, 0.03937007874) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.417350980053, 0.03937007874) * inch, "mid" : vector(-0.430938547271, 0.03392859202) * inch, "end" : vector(-0.437014159325, 0.020612485277) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.437014159325, 0.020612485277) * inch, "mid" : vector(-0.4375, 0) * inch, "end" : vector(-0.437014159325, -0.020612485277) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.437014159325, -0.020612485277) * inch, "mid" : vector(-0.430938547271, -0.03392859202) * inch, "end" : vector(-0.417350980053, -0.03937007874) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.417350980053, -0.03937007874) * inch, "end" : vector(-0.330595051852, -0.03937007874) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.330595051852, -0.03937007874) * inch, "mid" : vector(-0.283059332054, -0.075845519434) * inch, "end" : vector(-0.305988752639, -0.131202037588) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.305988752639, -0.131202037588) * inch, "end" : vector(-0.38112159039, -0.174580001689) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.38112159039, -0.174580001689) * inch, "mid" : vector(-0.390168025417, -0.186086251031) * inch, "end" : vector(-0.388771606428, -0.200656143778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.388771606428, -0.200656143778) * inch, "mid" : vector(-0.378886114156, -0.21875) * inch, "end" : vector(-0.368159121151, -0.236358015547) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.368159121151, -0.236358015547) * inch, "mid" : vector(-0.356239433397, -0.24485229624) * inch, "end" : vector(-0.34175151165, -0.242770978364) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.34175151165, -0.242770978364) * inch, "end" : vector(-0.266618673899, -0.199393014264) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.266618673899, -0.199393014264) * inch, "mid" : vector(-0.20721381262, -0.20721381262) * inch, "end" : vector(-0.199393014264, -0.266618673899) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.199393014264, -0.266618673899) * inch, "end" : vector(-0.242770978364, -0.34175151165) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.242770978364, -0.34175151165) * inch, "mid" : vector(-0.24485229624, -0.356239433397) * inch, "end" : vector(-0.236358015547, -0.368159121151) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.236358015547, -0.368159121151) * inch, "mid" : vector(-0.21875, -0.378886114156) * inch, "end" : vector(-0.200656143778, -0.388771606428) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.200656143778, -0.388771606428) * inch, "mid" : vector(-0.186086251031, -0.390168025417) * inch, "end" : vector(-0.174580001689, -0.38112159039) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.174580001689, -0.38112159039) * inch, "end" : vector(-0.131202037588, -0.305988752639) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.131202037588, -0.305988752639) * inch, "mid" : vector(-0.075845519434, -0.283059332054) * inch, "end" : vector(-0.03937007874, -0.330595051852) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.03937007874, -0.330595051852) * inch, "end" : vector(-0.03937007874, -0.417350980053) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.03937007874, -0.417350980053) * inch, "mid" : vector(-0.03392859202, -0.430938547271) * inch, "end" : vector(-0.020612485277, -0.437014159325) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.020612485277, -0.437014159325) * inch, "mid" : vector(0, -0.4375) * inch, "end" : vector(0.020612485277, -0.437014159325) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.020612485277, -0.437014159325) * inch, "mid" : vector(0.03392859202, -0.430938547271) * inch, "end" : vector(0.03937007874, -0.417350980053) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.03937007874, -0.417350980053) * inch, "end" : vector(0.03937007874, -0.330595051852) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.03937007874, -0.330595051852) * inch, "mid" : vector(0.075845519434, -0.283059332054) * inch, "end" : vector(0.131202037588, -0.305988752639) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.131202037588, -0.305988752639) * inch, "end" : vector(0.174580001689, -0.38112159039) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.174580001689, -0.38112159039) * inch, "mid" : vector(0.186086251031, -0.390168025417) * inch, "end" : vector(0.200656143778, -0.388771606428) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.200656143778, -0.388771606428) * inch, "mid" : vector(0.21875, -0.378886114156) * inch, "end" : vector(0.236358015547, -0.368159121151) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.236358015547, -0.368159121151) * inch, "mid" : vector(0.24485229624, -0.356239433397) * inch, "end" : vector(0.242770978364, -0.34175151165) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.242770978364, -0.34175151165) * inch, "end" : vector(0.199393014264, -0.266618673899) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.199393014264, -0.266618673899) * inch, "mid" : vector(0.20721381262, -0.20721381262) * inch, "end" : vector(0.266618673899, -0.199393014264) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.266618673899, -0.199393014264) * inch, "end" : vector(0.34175151165, -0.242770978364) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.34175151165, -0.242770978364) * inch, "mid" : vector(0.356239433397, -0.24485229624) * inch, "end" : vector(0.368159121151, -0.236358015547) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.368159121151, -0.236358015547) * inch, "mid" : vector(0.378886114156, -0.21875) * inch, "end" : vector(0.388771606428, -0.200656143778) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.388771606428, -0.200656143778) * inch, "mid" : vector(0.390168025417, -0.186086251031) * inch, "end" : vector(0.38112159039, -0.174580001689) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.38112159039, -0.174580001689) * inch, "end" : vector(0.305988752639, -0.131202037588) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.305988752639, -0.131202037588) * inch, "mid" : vector(0.283059332054, -0.075845519434) * inch, "end" : vector(0.330595051852, -0.03937007874) * inch },
        ] as SketchDataArray;

export const ANDYMARK_HEX_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.42918584287, -0.045) * inch, "end" : vector(0.479348516218, -0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.479348516218, -0.045) * inch, "mid" : vector(0.493117442586, -0.039505745988) * inch, "end" : vector(0.49932137106, -0.026041666667) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.49932137106, -0.026041666667) * inch, "mid" : vector(0.5, 0) * inch, "end" : vector(0.49932137106, 0.026041666667) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.49932137106, 0.026041666667) * inch, "mid" : vector(0.493117442586, 0.039505745988) * inch, "end" : vector(0.479348516218, 0.045) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.479348516218, 0.045) * inch, "end" : vector(0.42918584287, 0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.42918584287, 0.045) * inch, "mid" : vector(0.36157103503, 0.096882666843) * inch, "end" : vector(0.39418584287, 0.175621778265) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.39418584287, 0.175621778265) * inch, "end" : vector(0.437627992311, 0.200703114938) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.437627992311, 0.200703114938) * inch, "mid" : vector(0.446805105322, 0.212345741672) * inch, "end" : vector(0.445445825324, 0.22710794064) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.445445825324, 0.22710794064) * inch, "mid" : vector(0.433012701892, 0.25) * inch, "end" : vector(0.419404158657, 0.27221343042) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.419404158657, 0.27221343042) * inch, "mid" : vector(0.407299359335, 0.280771700914) * inch, "end" : vector(0.392627992311, 0.278645401279) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.392627992311, 0.278645401279) * inch, "end" : vector(0.34918584287, 0.253564064606) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.34918584287, 0.253564064606) * inch, "mid" : vector(0.264688368187, 0.264688368187) * inch, "end" : vector(0.253564064606, 0.34918584287) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.253564064606, 0.34918584287) * inch, "end" : vector(0.278645401279, 0.392627992311) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.278645401279, 0.392627992311) * inch, "mid" : vector(0.280771700914, 0.407299359335) * inch, "end" : vector(0.27221343042, 0.419404158657) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.27221343042, 0.419404158657) * inch, "mid" : vector(0.25, 0.433012701892) * inch, "end" : vector(0.22710794064, 0.445445825324) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.22710794064, 0.445445825324) * inch, "mid" : vector(0.212345741672, 0.446805105322) * inch, "end" : vector(0.200703114938, 0.437627992311) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.200703114938, 0.437627992311) * inch, "end" : vector(0.175621778265, 0.39418584287) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.175621778265, 0.39418584287) * inch, "mid" : vector(0.096882666843, 0.36157103503) * inch, "end" : vector(0.045, 0.42918584287) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.045, 0.42918584287) * inch, "end" : vector(0.045, 0.479348516218) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.045, 0.479348516218) * inch, "mid" : vector(0.039505745988, 0.493117442586) * inch, "end" : vector(0.026041666667, 0.49932137106) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.026041666667, 0.49932137106) * inch, "mid" : vector(0, 0.5) * inch, "end" : vector(-0.026041666667, 0.49932137106) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.026041666667, 0.49932137106) * inch, "mid" : vector(-0.039505745988, 0.493117442586) * inch, "end" : vector(-0.045, 0.479348516218) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.045, 0.479348516218) * inch, "end" : vector(-0.045, 0.42918584287) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.045, 0.42918584287) * inch, "mid" : vector(-0.096882666843, 0.36157103503) * inch, "end" : vector(-0.175621778265, 0.39418584287) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.175621778265, 0.39418584287) * inch, "end" : vector(-0.200703114938, 0.437627992311) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.200703114938, 0.437627992311) * inch, "mid" : vector(-0.212345741672, 0.446805105322) * inch, "end" : vector(-0.22710794064, 0.445445825324) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.22710794064, 0.445445825324) * inch, "mid" : vector(-0.25, 0.433012701892) * inch, "end" : vector(-0.27221343042, 0.419404158657) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.27221343042, 0.419404158657) * inch, "mid" : vector(-0.280771700914, 0.407299359335) * inch, "end" : vector(-0.278645401279, 0.392627992311) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.278645401279, 0.392627992311) * inch, "end" : vector(-0.253564064606, 0.34918584287) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.253564064606, 0.34918584287) * inch, "mid" : vector(-0.264688368187, 0.264688368187) * inch, "end" : vector(-0.34918584287, 0.253564064606) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.34918584287, 0.253564064606) * inch, "end" : vector(-0.392627992311, 0.278645401279) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.392627992311, 0.278645401279) * inch, "mid" : vector(-0.407299359335, 0.280771700914) * inch, "end" : vector(-0.419404158657, 0.27221343042) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.419404158657, 0.27221343042) * inch, "mid" : vector(-0.433012701892, 0.25) * inch, "end" : vector(-0.445445825324, 0.22710794064) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.445445825324, 0.22710794064) * inch, "mid" : vector(-0.446805105322, 0.212345741672) * inch, "end" : vector(-0.437627992311, 0.200703114938) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.437627992311, 0.200703114938) * inch, "end" : vector(-0.39418584287, 0.175621778265) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.39418584287, 0.175621778265) * inch, "mid" : vector(-0.36157103503, 0.096882666843) * inch, "end" : vector(-0.42918584287, 0.045) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.42918584287, 0.045) * inch, "end" : vector(-0.479348516218, 0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.479348516218, 0.045) * inch, "mid" : vector(-0.493117442586, 0.039505745988) * inch, "end" : vector(-0.49932137106, 0.026041666667) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.49932137106, 0.026041666667) * inch, "mid" : vector(-0.5, 0) * inch, "end" : vector(-0.49932137106, -0.026041666667) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.49932137106, -0.026041666667) * inch, "mid" : vector(-0.493117442586, -0.039505745988) * inch, "end" : vector(-0.479348516218, -0.045) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.479348516218, -0.045) * inch, "end" : vector(-0.42918584287, -0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.42918584287, -0.045) * inch, "mid" : vector(-0.36157103503, -0.096882666843) * inch, "end" : vector(-0.39418584287, -0.175621778265) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.39418584287, -0.175621778265) * inch, "end" : vector(-0.437627992311, -0.200703114938) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.437627992311, -0.200703114938) * inch, "mid" : vector(-0.446805105322, -0.212345741672) * inch, "end" : vector(-0.445445825324, -0.22710794064) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.445445825324, -0.22710794064) * inch, "mid" : vector(-0.433012701892, -0.25) * inch, "end" : vector(-0.419404158657, -0.27221343042) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.419404158657, -0.27221343042) * inch, "mid" : vector(-0.407299359335, -0.280771700914) * inch, "end" : vector(-0.392627992311, -0.278645401279) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.392627992311, -0.278645401279) * inch, "end" : vector(-0.34918584287, -0.253564064606) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.34918584287, -0.253564064606) * inch, "mid" : vector(-0.264688368187, -0.264688368187) * inch, "end" : vector(-0.253564064606, -0.34918584287) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.253564064606, -0.34918584287) * inch, "end" : vector(-0.278645401279, -0.392627992311) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.278645401279, -0.392627992311) * inch, "mid" : vector(-0.280771700914, -0.407299359335) * inch, "end" : vector(-0.27221343042, -0.419404158657) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.27221343042, -0.419404158657) * inch, "mid" : vector(-0.25, -0.433012701892) * inch, "end" : vector(-0.22710794064, -0.445445825324) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.22710794064, -0.445445825324) * inch, "mid" : vector(-0.212345741672, -0.446805105322) * inch, "end" : vector(-0.200703114938, -0.437627992311) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.200703114938, -0.437627992311) * inch, "end" : vector(-0.175621778265, -0.39418584287) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.175621778265, -0.39418584287) * inch, "mid" : vector(-0.096882666843, -0.36157103503) * inch, "end" : vector(-0.045, -0.42918584287) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.045, -0.42918584287) * inch, "end" : vector(-0.045, -0.479348516218) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.045, -0.479348516218) * inch, "mid" : vector(-0.039505745988, -0.493117442586) * inch, "end" : vector(-0.026041666667, -0.49932137106) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.026041666667, -0.49932137106) * inch, "mid" : vector(0, -0.5) * inch, "end" : vector(0.026041666667, -0.49932137106) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.026041666667, -0.49932137106) * inch, "mid" : vector(0.039505745988, -0.493117442586) * inch, "end" : vector(0.045, -0.479348516218) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.045, -0.479348516218) * inch, "end" : vector(0.045, -0.42918584287) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.045, -0.42918584287) * inch, "mid" : vector(0.096882666843, -0.36157103503) * inch, "end" : vector(0.175621778265, -0.39418584287) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.175621778265, -0.39418584287) * inch, "end" : vector(0.200703114938, -0.437627992311) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.200703114938, -0.437627992311) * inch, "mid" : vector(0.212345741672, -0.446805105322) * inch, "end" : vector(0.22710794064, -0.445445825324) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.22710794064, -0.445445825324) * inch, "mid" : vector(0.25, -0.433012701892) * inch, "end" : vector(0.27221343042, -0.419404158657) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.27221343042, -0.419404158657) * inch, "mid" : vector(0.280771700914, -0.407299359335) * inch, "end" : vector(0.278645401279, -0.392627992311) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.278645401279, -0.392627992311) * inch, "end" : vector(0.253564064606, -0.34918584287) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.253564064606, -0.34918584287) * inch, "mid" : vector(0.264688368187, -0.264688368187) * inch, "end" : vector(0.34918584287, -0.253564064606) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.34918584287, -0.253564064606) * inch, "end" : vector(0.392627992311, -0.278645401279) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.392627992311, -0.278645401279) * inch, "mid" : vector(0.407299359335, -0.280771700914) * inch, "end" : vector(0.419404158657, -0.27221343042) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.419404158657, -0.27221343042) * inch, "mid" : vector(0.433012701892, -0.25) * inch, "end" : vector(0.445445825324, -0.22710794064) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.445445825324, -0.22710794064) * inch, "mid" : vector(0.446805105322, -0.212345741672) * inch, "end" : vector(0.437627992311, -0.200703114938) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.437627992311, -0.200703114938) * inch, "end" : vector(0.39418584287, -0.175621778265) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.39418584287, -0.175621778265) * inch, "mid" : vector(0.36157103503, -0.096882666843) * inch, "end" : vector(0.42918584287, -0.045) * inch },
        ] as SketchDataArray;

export const ANDYMARK_SMALL_INSERT_PROFILE = [
            { "operation" : SketchOperation.LINE, "start" : vector(0.317224318643, -0.045) * inch, "end" : vector(0.354118624193, -0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.354118624193, -0.045) * inch, "mid" : vector(0.367753707359, -0.039631626944) * inch, "end" : vector(0.374068969217, -0.026408450704) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.374068969217, -0.026408450704) * inch, "mid" : vector(0.375, 0) * inch, "end" : vector(0.374068969217, 0.026408450704) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.374068969217, 0.026408450704) * inch, "mid" : vector(0.367753707359, 0.039631626944) * inch, "end" : vector(0.354118624193, 0.045) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.354118624193, 0.045) * inch, "end" : vector(0.317224318643, 0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.317224318643, 0.045) * inch, "mid" : vector(0.278587285592, 0.074647238196) * inch, "end" : vector(0.297224318643, 0.119641016151) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.297224318643, 0.119641016151) * inch, "end" : vector(0.329175724504, 0.138088168926) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.329175724504, 0.138088168926) * inch, "mid" : vector(0.338299866381, 0.149554857952) * inch, "end" : vector(0.337157455462, 0.164164095424) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.337157455462, 0.164164095424) * inch, "mid" : vector(0.324759526419, 0.1875) * inch, "end" : vector(0.310749004758, 0.209904873793) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.310749004758, 0.209904873793) * inch, "mid" : vector(0.298668239437, 0.218198849407) * inch, "end" : vector(0.284175724504, 0.216030455267) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.284175724504, 0.216030455267) * inch, "end" : vector(0.252224318643, 0.197583302492) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.252224318643, 0.197583302492) * inch, "mid" : vector(0.203940047396, 0.203940047396) * inch, "end" : vector(0.197583302492, 0.252224318643) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.197583302492, 0.252224318643) * inch, "end" : vector(0.216030455267, 0.284175724504) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.216030455267, 0.284175724504) * inch, "mid" : vector(0.218198849407, 0.298668239437) * inch, "end" : vector(0.209904873793, 0.310749004758) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.209904873793, 0.310749004758) * inch, "mid" : vector(0.1875, 0.324759526419) * inch, "end" : vector(0.164164095424, 0.337157455462) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.164164095424, 0.337157455462) * inch, "mid" : vector(0.149554857952, 0.338299866381) * inch, "end" : vector(0.138088168926, 0.329175724504) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.138088168926, 0.329175724504) * inch, "end" : vector(0.119641016151, 0.297224318643) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.119641016151, 0.297224318643) * inch, "mid" : vector(0.074647238196, 0.278587285592) * inch, "end" : vector(0.045, 0.317224318643) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.045, 0.317224318643) * inch, "end" : vector(0.045, 0.354118624193) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.045, 0.354118624193) * inch, "mid" : vector(0.039631626944, 0.367753707359) * inch, "end" : vector(0.026408450704, 0.374068969217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.026408450704, 0.374068969217) * inch, "mid" : vector(0, 0.375) * inch, "end" : vector(-0.026408450704, 0.374068969217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.026408450704, 0.374068969217) * inch, "mid" : vector(-0.039631626944, 0.367753707359) * inch, "end" : vector(-0.045, 0.354118624193) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.045, 0.354118624193) * inch, "end" : vector(-0.045, 0.317224318643) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.045, 0.317224318643) * inch, "mid" : vector(-0.074647238196, 0.278587285592) * inch, "end" : vector(-0.119641016151, 0.297224318643) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.119641016151, 0.297224318643) * inch, "end" : vector(-0.138088168926, 0.329175724504) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.138088168926, 0.329175724504) * inch, "mid" : vector(-0.149554857952, 0.338299866381) * inch, "end" : vector(-0.164164095424, 0.337157455462) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.164164095424, 0.337157455462) * inch, "mid" : vector(-0.1875, 0.324759526419) * inch, "end" : vector(-0.209904873793, 0.310749004758) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.209904873793, 0.310749004758) * inch, "mid" : vector(-0.218198849407, 0.298668239437) * inch, "end" : vector(-0.216030455267, 0.284175724504) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.216030455267, 0.284175724504) * inch, "end" : vector(-0.197583302492, 0.252224318643) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.197583302492, 0.252224318643) * inch, "mid" : vector(-0.203940047396, 0.203940047396) * inch, "end" : vector(-0.252224318643, 0.197583302492) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.252224318643, 0.197583302492) * inch, "end" : vector(-0.284175724504, 0.216030455267) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.284175724504, 0.216030455267) * inch, "mid" : vector(-0.298668239437, 0.218198849407) * inch, "end" : vector(-0.310749004758, 0.209904873793) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.310749004758, 0.209904873793) * inch, "mid" : vector(-0.324759526419, 0.1875) * inch, "end" : vector(-0.337157455462, 0.164164095424) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.337157455462, 0.164164095424) * inch, "mid" : vector(-0.338299866381, 0.149554857952) * inch, "end" : vector(-0.329175724504, 0.138088168926) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.329175724504, 0.138088168926) * inch, "end" : vector(-0.297224318643, 0.119641016151) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.297224318643, 0.119641016151) * inch, "mid" : vector(-0.278587285592, 0.074647238196) * inch, "end" : vector(-0.317224318643, 0.045) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.317224318643, 0.045) * inch, "end" : vector(-0.354118624193, 0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.354118624193, 0.045) * inch, "mid" : vector(-0.367753707359, 0.039631626944) * inch, "end" : vector(-0.374068969217, 0.026408450704) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.374068969217, 0.026408450704) * inch, "mid" : vector(-0.375, 0) * inch, "end" : vector(-0.374068969217, -0.026408450704) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.374068969217, -0.026408450704) * inch, "mid" : vector(-0.367753707359, -0.039631626944) * inch, "end" : vector(-0.354118624193, -0.045) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.354118624193, -0.045) * inch, "end" : vector(-0.317224318643, -0.045) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.317224318643, -0.045) * inch, "mid" : vector(-0.278587285592, -0.074647238196) * inch, "end" : vector(-0.297224318643, -0.119641016151) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.297224318643, -0.119641016151) * inch, "end" : vector(-0.329175724504, -0.138088168926) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.329175724504, -0.138088168926) * inch, "mid" : vector(-0.338299866381, -0.149554857952) * inch, "end" : vector(-0.337157455462, -0.164164095424) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.337157455462, -0.164164095424) * inch, "mid" : vector(-0.324759526419, -0.1875) * inch, "end" : vector(-0.310749004758, -0.209904873793) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.310749004758, -0.209904873793) * inch, "mid" : vector(-0.298668239437, -0.218198849407) * inch, "end" : vector(-0.284175724504, -0.216030455267) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.284175724504, -0.216030455267) * inch, "end" : vector(-0.252224318643, -0.197583302492) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.252224318643, -0.197583302492) * inch, "mid" : vector(-0.203940047396, -0.203940047396) * inch, "end" : vector(-0.197583302492, -0.252224318643) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.197583302492, -0.252224318643) * inch, "end" : vector(-0.216030455267, -0.284175724504) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.216030455267, -0.284175724504) * inch, "mid" : vector(-0.218198849407, -0.298668239437) * inch, "end" : vector(-0.209904873793, -0.310749004758) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.209904873793, -0.310749004758) * inch, "mid" : vector(-0.1875, -0.324759526419) * inch, "end" : vector(-0.164164095424, -0.337157455462) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.164164095424, -0.337157455462) * inch, "mid" : vector(-0.149554857952, -0.338299866381) * inch, "end" : vector(-0.138088168926, -0.329175724504) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.138088168926, -0.329175724504) * inch, "end" : vector(-0.119641016151, -0.297224318643) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.119641016151, -0.297224318643) * inch, "mid" : vector(-0.074647238196, -0.278587285592) * inch, "end" : vector(-0.045, -0.317224318643) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(-0.045, -0.317224318643) * inch, "end" : vector(-0.045, -0.354118624193) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.045, -0.354118624193) * inch, "mid" : vector(-0.039631626944, -0.367753707359) * inch, "end" : vector(-0.026408450704, -0.374068969217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.026408450704, -0.374068969217) * inch, "mid" : vector(0, -0.375) * inch, "end" : vector(0.026408450704, -0.374068969217) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.026408450704, -0.374068969217) * inch, "mid" : vector(0.039631626944, -0.367753707359) * inch, "end" : vector(0.045, -0.354118624193) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.045, -0.354118624193) * inch, "end" : vector(0.045, -0.317224318643) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.045, -0.317224318643) * inch, "mid" : vector(0.074647238196, -0.278587285592) * inch, "end" : vector(0.119641016151, -0.297224318643) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.119641016151, -0.297224318643) * inch, "end" : vector(0.138088168926, -0.329175724504) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.138088168926, -0.329175724504) * inch, "mid" : vector(0.149554857952, -0.338299866381) * inch, "end" : vector(0.164164095424, -0.337157455462) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.164164095424, -0.337157455462) * inch, "mid" : vector(0.1875, -0.324759526419) * inch, "end" : vector(0.209904873793, -0.310749004758) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.209904873793, -0.310749004758) * inch, "mid" : vector(0.218198849407, -0.298668239437) * inch, "end" : vector(0.216030455267, -0.284175724504) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.216030455267, -0.284175724504) * inch, "end" : vector(0.197583302492, -0.252224318643) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.197583302492, -0.252224318643) * inch, "mid" : vector(0.203940047396, -0.203940047396) * inch, "end" : vector(0.252224318643, -0.197583302492) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.252224318643, -0.197583302492) * inch, "end" : vector(0.284175724504, -0.216030455267) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.284175724504, -0.216030455267) * inch, "mid" : vector(0.298668239437, -0.218198849407) * inch, "end" : vector(0.310749004758, -0.209904873793) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.310749004758, -0.209904873793) * inch, "mid" : vector(0.324759526419, -0.1875) * inch, "end" : vector(0.337157455462, -0.164164095424) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.337157455462, -0.164164095424) * inch, "mid" : vector(0.338299866381, -0.149554857952) * inch, "end" : vector(0.329175724504, -0.138088168926) * inch },
            { "operation" : SketchOperation.LINE, "start" : vector(0.329175724504, -0.138088168926) * inch, "end" : vector(0.297224318643, -0.119641016151) * inch },
            { "operation" : SketchOperation.ARC, "start" : vector(0.297224318643, -0.119641016151) * inch, "mid" : vector(0.278587285592, -0.074647238196) * inch, "end" : vector(0.317224318643, -0.045) * inch },
        ] as SketchDataArray;

export const SWYFT_HEX_ADAPTER_PROFILE = [
            { "operation" : SketchOperation.ARC, "start" : vector(-0.580077690748, 0.153329294984) * inch, "mid" : vector(-0.586888560443, 0.124747014492) * inch, "end" : vector(-0.592291982189, 0.095865571702) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.592291982189, 0.095865571702) * inch, vector(-0.573853429026, 0.077060226373) * inch, vector(-0.571385068785, 0.074748711938) * inch, vector(-0.561571808453, 0.066011111782) * inch, vector(-0.554355085575, 0.060032015211) * inch, vector(-0.549646501166, 0.056328826012) * inch, vector(-0.538180715674, 0.047948936649) * inch, vector(-0.529483087289, 0.042184784133) * inch, vector(-0.519290729331, 0.036075562194) * inch, vector(-0.513437611681, 0.032884362488) * inch, vector(-0.501169064177, 0.026968067313) * inch, vector(-0.489300917461, 0.022309336893) * inch, vector(-0.477471659148, 0.018830921593) * inch, vector(-0.470481921043, 0.018063413624) * inch, vector(-0.461036149668, 0.019515075117) * inch, vector(-0.460411401764, 0.019569642884) * inch, vector(-0.459786417945, 0.019624154556) * inch, vector(-0.446988044919, 0.020158032452) * inch, vector(-0.442871500055, 0.020075610052) * inch, vector(-0.438828743246, 0.019864079892) * inch, vector(-0.429327683273, 0.018811179062) * inch, vector(-0.421836174467, 0.017360103693) * inch, vector(-0.41068045291, 0.013957791972) * inch, vector(-0.400295692648, 0.009028614018) * inch, vector(-0.390403438396, 0.001927049706) * inch, vector(-0.39000217439, 0.001567736109) * inch, vector(-0.386884723607, -0.0014838362) * inch, vector(-0.382610660817, -0.006646256422) * inch, vector(-0.377429242876, -0.01572465138) * inch, vector(-0.374210825838, -0.026752794901) * inch, vector(-0.372945710763, -0.039198173725) * inch, vector(-0.371766299733, -0.049386230954) * inch, vector(-0.371952564813, -0.060141085739) * inch, vector(-0.372701495517, -0.064254621068) * inch, vector(-0.376342835937, -0.074585805044) * inch, vector(-0.377898945827, -0.077555312669) * inch, vector(-0.381153740496, -0.082619488814) * inch, vector(-0.381471530422, -0.083054378025) * inch, vector(-0.389671116941, -0.092057471426) * inch, vector(-0.398804111553, -0.099038048079) * inch, vector(-0.409008673446, -0.104685416057) * inch, vector(-0.416034779277, -0.10766235421) * inch, vector(-0.425109307903, -0.110667628075) * inch, vector(-0.429019741182, -0.111715072197) * inch, vector(-0.433029193084, -0.112651571273) * inch, vector(-0.445658890408, -0.114790291265) * inch, vector(-0.446281550445, -0.114866912246) * inch, vector(-0.446903991385, -0.11494342931) * inch, vector(-0.456445167388, -0.115487376401) * inch, vector(-0.463122589066, -0.117691360747) * inch, vector(-0.473970146497, -0.123553205424) * inch, vector(-0.484610341214, -0.130577657857) * inch, vector(-0.495380724585, -0.138915442243) * inch, vector(-0.500442449846, -0.143253838167) * inch, vector(-0.509141901665, -0.151348669325) * inch, vector(-0.516451031306, -0.158795199902) * inch, vector(-0.52592398491, -0.169375839426) * inch, vector(-0.529759739124, -0.173977074801) * inch, vector(-0.535575635215, -0.181325954823) * inch, vector(-0.543357803042, -0.191912908999) * inch, vector(-0.545291632815, -0.194687112249) * inch, vector(-0.559417408209, -0.216915106428) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.559417408209, -0.216915106428) * inch, "mid" : vector(-0.548127274589, -0.244041985845) * inch, "end" : vector(-0.535522648473, -0.270583615497) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.535522648473, -0.270583615497) * inch, vector(-0.509552040962, -0.274959549833) * inch, vector(-0.506196421484, -0.275378738546) * inch, vector(-0.493121494594, -0.276679515862) * inch, vector(-0.483768618355, -0.277274823322) * inch, vector(-0.477782613551, -0.277503129843) * inch, vector(-0.46358102285, -0.27754318313) * inch, vector(-0.453156409835, -0.277094142779) * inch, vector(-0.441319708476, -0.276045689456) * inch, vector(-0.434708696702, -0.275187048016) * inch, vector(-0.421305722223, -0.272762160067) * inch, vector(-0.408965856804, -0.269555230537) * inch, vector(-0.397351224582, -0.265416264047) * inch, vector(-0.391245277804, -0.261928726061) * inch, vector(-0.384456753454, -0.255202222132) * inch, vector(-0.38398339591, -0.254790858277) * inch, vector(-0.383509814537, -0.254379401136) * inch, vector(-0.373469518813, -0.246424789928) * inch, vector(-0.370090717388, -0.244071826689) * inch, vector(-0.366695724117, -0.241866685352) * inch, vector(-0.358390325554, -0.237133917084) * inch, vector(-0.351476646915, -0.233904463324) * inch, vector(-0.340451649937, -0.230099822716) * inch, vector(-0.329152904296, -0.227983602518) * inch, vector(-0.316975707722, -0.227914367572) * inch, vector(-0.316439879089, -0.227969201314) * inch, vector(-0.312124139227, -0.228605583576) * inch, vector(-0.305631955322, -0.230269838193) * inch, vector(-0.296103953482, -0.234568852943) * inch, vector(-0.287018019282, -0.241599070397) * inch, vector(-0.278679309554, -0.250923977385) * inch, vector(-0.271736756199, -0.258473048413) * inch, vector(-0.265565902781, -0.267283392573) * inch, vector(-0.263753925047, -0.271051522983) * inch, vector(-0.260627313749, -0.281549952589) * inch, vector(-0.260140800307, -0.284866993168) * inch, vector(-0.259797336454, -0.290877118036) * inch, vector(-0.259798812441, -0.291415743031) * inch, vector(-0.261140531755, -0.303518994625) * inch, vector(-0.264426199596, -0.31453463931) * inch, vector(-0.269362423976, -0.325101546965) * inch, vector(-0.273296862655, -0.33163978191) * inch, vector(-0.278871854872, -0.339404973637) * inch, vector(-0.281419789643, -0.342550868744) * inch, vector(-0.284113044024, -0.34566520911) * inch, vector(-0.293073575722, -0.354819019758) * inch, vector(-0.293532281591, -0.35524699782) * inch, vector(-0.293990871288, -0.35567476303) * inch, vector(-0.301390120743, -0.361722988015) * inch, vector(-0.305496798864, -0.367430938792) * inch, vector(-0.310827151321, -0.378549305035) * inch, vector(-0.315306380125, -0.390486355966) * inch, vector(-0.319118976609, -0.403562437737) * inch, vector(-0.320663953223, -0.410047481227) * inch, vector(-0.322943935212, -0.421709746683) * inch, vector(-0.324480184451, -0.432030315079) * inch, vector(-0.325924821032, -0.446158294689) * inch, vector(-0.326323473082, -0.452135372061) * inch, vector(-0.326709068559, -0.461499238839) * inch, vector(-0.326782119053, -0.474638508166) * inch, vector(-0.326715984446, -0.478019562362) * inch, vector(-0.325078689632, -0.504305309858) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.325078689632, -0.504305309858) * inch, "mid" : vector(-0.300000000002, -0.519615242274) * inch, "end" : vector(-0.274201864784, -0.53367905838) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.274201864784, -0.53367905838) * inch, vector(-0.250619092288, -0.521954123534) * inch, vector(-0.24765794616, -0.520320870685) * inch, vector(-0.236315530382, -0.513687972439) * inch, vector(-0.228398981614, -0.50867210357) * inch, vector(-0.223422006794, -0.505338322082) * inch, vector(-0.211909135838, -0.497023240299) * inch, vector(-0.203739386044, -0.490532525233) * inch, vector(-0.194779558889, -0.482726870183) * inch, vector(-0.189935834789, -0.478146359442) * inch, vector(-0.180517914035, -0.468306513146) * inch, vector(-0.172419739085, -0.458458861747) * inch, vector(-0.165456127698, -0.448283457987) * inch, vector(-0.162566236382, -0.441872995021) * inch, vector(-0.161027944625, -0.432440944531) * inch, vector(-0.160886783935, -0.431829911599) * inch, vector(-0.160745496995, -0.431218671632) * inch, vector(-0.157298330282, -0.418881718226) * inch, vector(-0.1559478596, -0.414992121331) * inch, vector(-0.154497401905, -0.411212597538) * inch, vector(-0.150560044713, -0.402501916789) * inch, vector(-0.146864986493, -0.395825475471) * inch, vector(-0.140181888215, -0.386267125932) * inch, vector(-0.132284893999, -0.37791383177) * inch, vector(-0.122474030307, -0.370700242962) * inch, vector(-0.122008305372, -0.370429652223) * inch, vector(-0.118142742371, -0.368407768044) * inch, vector(-0.111912230942, -0.365938168357) * inch, vector(-0.101677018061, -0.363815725384) * inch, vector(-0.090194084743, -0.364162712652) * inch, vector(-0.077966884057, -0.366805350275) * inch, vector(-0.067913007789, -0.368831946553) * inch, vector(-0.057742092139, -0.372332528072) * inch, vector(-0.054061319875, -0.374315955822) * inch, vector(-0.045361016106, -0.380971587776) * inch, vector(-0.043017710929, -0.383369164549) * inch, vector(-0.039207180074, -0.388029574719) * inch, vector(-0.038891778343, -0.388466199056) * inch, vector(-0.032863139279, -0.399046578108) * inch, vector(-0.02904646691, -0.409889688964) * inch, vector(-0.026828883839, -0.421339936727) * inch, vector(-0.026168833516, -0.428942084942) * inch, vector(-0.026114831785, -0.438501155221) * inch, vector(-0.026327043566, -0.442543876307) * inch, vector(-0.026675368793, -0.446646485795) * inch, vector(-0.028544116315, -0.459318942558) * inch, vector(-0.028663657965, -0.459934804629) * inch, vector(-0.028783230742, -0.460550426213) * inch, vector(-0.031214291847, -0.46979271272) * inch, vector(-0.031181614951, -0.476824386737) * inch, vector(-0.028958748966, -0.488952436541) * inch, vector(-0.025566098697, -0.501242538239) * inch, vector(-0.020964626023, -0.514062298598) * inch, vector(-0.018402725436, -0.520216923459) * inch, vector(-0.013392361969, -0.530992034195) * inch, vector(-0.008568935813, -0.540244534066) * inch, vector(-0.001433453298, -0.552523445743) * inch, vector(0.001757268351, -0.55759332471) * inch, vector(0.006949257853, -0.565395499401) * inch, vector(0.014613227499, -0.576068329583) * inch, vector(0.016654065313, -0.57876478694) * inch, vector(0.033429039365, -0.599068025629) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(0.033429039365, -0.599068025629) * inch, "mid" : vector(0.062717077961, -0.596713137224) * inch, "end" : vector(0.091854711473, -0.592927240042) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(0.091854711473, -0.592927240042) * inch, vector(0.104041831411, -0.569579962613) * inch, vector(0.105477447013, -0.566518115278) * inch, vector(0.110754934365, -0.554485083155) * inch, vector(0.114211303108, -0.545773929384) * inch, vector(0.116278212725, -0.540151451104) * inch, vector(0.120704838539, -0.526657312873) * inch, vector(0.123499158369, -0.516604155636) * inch, vector(0.126159761881, -0.505022793782) * inch, vector(0.127386060332, -0.498470013158) * inch, vector(0.129221601736, -0.484973695356) * inch, vector(0.129984858632, -0.472246790214) * inch, vector(0.129637586321, -0.459921607571) * inch, vector(0.128207581915, -0.453036798593) * inch, vector(0.123908065912, -0.444501924247) * inch, vector(0.123663111163, -0.443924616049) * inch, vector(0.123418136861, -0.443347066148) * inch, vector(0.118955474043, -0.431340067427) * inch, vector(0.117761780083, -0.427399530687) * inch, vector(0.116713676662, -0.423489274066) * inch, vector(0.114779055861, -0.414127864817) * inch, vector(0.113844107012, -0.406554609601) * inch, vector(0.113632590199, -0.394893515778) * inch, vector(0.115111449608, -0.383493822105) * inch, vector(0.118808563946, -0.371891225178) * inch, vector(0.119026294088, -0.371398566424) * inch, vector(0.120965166546, -0.367490706839) * inch, vector(0.124554161901, -0.36183055599) * inch, vector(0.131587082384, -0.35409735637) * inch, vector(0.141080924582, -0.34762857611) * inch, vector(0.152526241153, -0.342579546616) * inch, vector(0.161851201318, -0.338309577247) * inch, vector(0.172137235118, -0.335163292965) * inch, vector(0.176280872012, -0.334604416068) * inch, vector(0.187231647926, -0.334875025181) * inch, vector(0.190536681905, -0.335437345311) * inch, vector(0.196358786492, -0.336967922499) * inch, vector(0.196870593198, -0.337135770522) * inch, vector(0.207966855425, -0.342151931849) * inch, vector(0.217428028883, -0.348680809072) * inch, vector(0.225952378044, -0.356640791477) * inch, vector(0.230954800579, -0.362403090732) * inch, vector(0.236617169432, -0.370104799616) * inch, vector(0.238821738329, -0.373500164634) * inch, vector(0.240951390653, -0.377023985862) * inch, vector(0.246888225346, -0.388374640977) * inch, vector(0.247153508762, -0.388943148678) * inch, vector(0.247418625642, -0.389511480117) * inch, vector(0.250884335599, -0.398417588832) * inch, vector(0.25504388605, -0.404087125613) * inch, vector(0.263970911222, -0.41259235617) * inch, vector(0.273939563472, -0.420541107512) * inch, vector(0.285197499142, -0.42820783373) * inch, vector(0.290887717982, -0.431681182454) * inch, vector(0.301274638357, -0.4374534124) * inch, vector(0.310615355059, -0.442103703276) * inch, vector(0.323605444875, -0.447843420105) * inch, vector(0.329166793001, -0.450069579219) * inch, vector(0.337953203962, -0.453329896278) * inch, vector(0.350426817831, -0.457459628942) * inch, vector(0.353662828173, -0.458441534399) * inch, vector(0.379168011536, -0.465007117183) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(0.379168011536, -0.465007117183) * inch, "mid" : vector(0.401478363815, -0.445886895287) * inch, "end" : vector(0.422825909972, -0.425697368862) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(0.422825909972, -0.425697368862) * inch, vector(0.418962311762, -0.399645615285) * inch, vector(0.418324040474, -0.396324695077) * inch, vector(0.415520778607, -0.383487738361) * inch, vector(0.413196751942, -0.374408664347) * inch, vector(0.411564107133, -0.368645084877) * inch, vector(0.407213667199, -0.355126192353) * inch, vector(0.403565221867, -0.345350557314) * inch, vector(0.398910341625, -0.33441717525) * inch, vector(0.396050810099, -0.32839506422) * inch, vector(0.389602857725, -0.31639740959) * inch, vector(0.382739658375, -0.305652495897) * inch, vector(0.375214148584, -0.295885335223) * inch, vector(0.370010461536, -0.291155943258) * inch, vector(0.361515406751, -0.286778276965) * inch, vector(0.360977900951, -0.286455205611) * inch, vector(0.360440237263, -0.286131950208) * inch, vector(0.349772330432, -0.279041171581) * inch, vector(0.34649042235, -0.276554846098) * inch, vector(0.343344097696, -0.274007441773) * inch, vector(0.336276458293, -0.267571044174) * inch, vector(0.331068621057, -0.261993701147) * inch, vector(0.324043281386, -0.252684004534) * inch, vector(0.318539131958, -0.242592206871) * inch, vector(0.314710324927, -0.231032399495) * inch, vector(0.314596894761, -0.230505851624) * inch, vector(0.313868493297, -0.226204686171) * inch, vector(0.313445098338, -0.219515969403) * inch, vector(0.314589389839, -0.209125832549) * inch, vector(0.318467815882, -0.198312138954) * inch, vector(0.324759526419, -0.1875) * inch, vector(0.329793752641, -0.178564448152) * inch, vector(0.336265989289, -0.169973071726) * inch, vector(0.339289762358, -0.167085362161) * inch, vector(0.348308186219, -0.16086758495) * inch, vector(0.351312538355, -0.159379861261) * inch, vector(0.356922370607, -0.157195977003) * inch, vector(0.357435089523, -0.157030936472) * inch, vector(0.36936057989, -0.15456687694) * inch, vector(0.38085240775, -0.154287711339) * inch, vector(0.392427511353, -0.155716985658) * inch, vector(0.399861550718, -0.157438433489) * inch, vector(0.408969454249, -0.160340989958) * inch, vector(0.412748733435, -0.161792084874) * inch, vector(0.416542908507, -0.163391137904) * inch, vector(0.428017656346, -0.169084426912) * inch, vector(0.428566435581, -0.169388429623) * inch, vector(0.429114976481, -0.169692387624) * inch, vector(0.437153674092, -0.174860487727) * inch, vector(0.443851291202, -0.177002316922) * inch, vector(0.456072655364, -0.17863601924) * inch, vector(0.468809623259, -0.179207267382) * inch, vector(0.482423873142, -0.178792530625) * inch, vector(0.48906894004, -0.178257902054) * inch, vector(0.500864966779, -0.176822455563) * inch, vector(0.511155137726, -0.175094284387) * inch, vector(0.52503806205, -0.172102429625) * inch, vector(0.530845790692, -0.170634551769) * inch, vector(0.539870512765, -0.168107680894) * inch, vector(0.552389274321, -0.164116898526) * inch, vector(0.555584411229, -0.163009197572) * inch, vector(0.580077690748, -0.153329294984) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(0.580077690748, -0.153329294984) * inch, "mid" : vector(0.586888560444, -0.124747014491) * inch, "end" : vector(0.59229198219, -0.095865571702) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(0.59229198219, -0.095865571702) * inch, vector(0.573853429026, -0.077060226373) * inch, vector(0.571385068785, -0.074748711938) * inch, vector(0.561571808453, -0.066011111782) * inch, vector(0.554355085575, -0.060032015211) * inch, vector(0.549646501166, -0.056328826012) * inch, vector(0.538180715674, -0.047948936649) * inch, vector(0.529483087289, -0.042184784133) * inch, vector(0.519290729331, -0.036075562194) * inch, vector(0.513437611681, -0.032884362488) * inch, vector(0.501169064177, -0.026968067313) * inch, vector(0.489300917461, -0.022309336893) * inch, vector(0.477471659148, -0.018830921593) * inch, vector(0.470481921043, -0.018063413624) * inch, vector(0.461036149668, -0.019515075117) * inch, vector(0.460411401764, -0.019569642884) * inch, vector(0.459786417945, -0.019624154556) * inch, vector(0.446988044919, -0.020158032452) * inch, vector(0.442871500055, -0.020075610052) * inch, vector(0.438828743246, -0.019864079892) * inch, vector(0.429327683273, -0.018811179062) * inch, vector(0.421836174467, -0.017360103693) * inch, vector(0.41068045291, -0.013957791972) * inch, vector(0.400295692648, -0.009028614018) * inch, vector(0.390403438396, -0.001927049706) * inch, vector(0.39000217439, -0.001567736109) * inch, vector(0.386884723607, 0.0014838362) * inch, vector(0.382610660817, 0.006646256422) * inch, vector(0.377429242876, 0.01572465138) * inch, vector(0.374210825838, 0.026752794901) * inch, vector(0.372945710763, 0.039198173725) * inch, vector(0.371766299733, 0.049386230954) * inch, vector(0.371952564813, 0.060141085739) * inch, vector(0.372701495517, 0.064254621068) * inch, vector(0.376342835937, 0.074585805044) * inch, vector(0.377898945827, 0.077555312669) * inch, vector(0.381153740496, 0.082619488814) * inch, vector(0.381471530422, 0.083054378025) * inch, vector(0.389671116941, 0.092057471426) * inch, vector(0.398804111553, 0.099038048079) * inch, vector(0.409008673446, 0.104685416057) * inch, vector(0.416034779277, 0.10766235421) * inch, vector(0.425109307903, 0.110667628075) * inch, vector(0.429019741182, 0.111715072197) * inch, vector(0.433029193084, 0.112651571273) * inch, vector(0.445658890408, 0.114790291265) * inch, vector(0.446281550445, 0.114866912246) * inch, vector(0.446903991385, 0.11494342931) * inch, vector(0.456445167388, 0.115487376401) * inch, vector(0.463122589066, 0.117691360747) * inch, vector(0.473970146497, 0.123553205424) * inch, vector(0.484610341214, 0.130577657857) * inch, vector(0.495380724585, 0.138915442243) * inch, vector(0.500442449846, 0.143253838167) * inch, vector(0.509141901665, 0.151348669325) * inch, vector(0.516451031306, 0.158795199902) * inch, vector(0.52592398491, 0.169375839426) * inch, vector(0.529759739124, 0.173977074801) * inch, vector(0.535575635215, 0.181325954823) * inch, vector(0.543357803042, 0.191912908999) * inch, vector(0.545291632815, 0.194687112249) * inch, vector(0.559417408209, 0.216915106428) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(0.559417408209, 0.216915106428) * inch, "mid" : vector(0.548127274589, 0.244041985847) * inch, "end" : vector(0.535522648473, 0.2705836155) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(0.535522648473, 0.2705836155) * inch, vector(0.509552040962, 0.274959549833) * inch, vector(0.506196421484, 0.275378738546) * inch, vector(0.493121494594, 0.276679515862) * inch, vector(0.483768618355, 0.277274823322) * inch, vector(0.477782613551, 0.277503129843) * inch, vector(0.46358102285, 0.27754318313) * inch, vector(0.453156409835, 0.277094142779) * inch, vector(0.441319708476, 0.276045689456) * inch, vector(0.434708696702, 0.275187048016) * inch, vector(0.421305722223, 0.272762160067) * inch, vector(0.408965856804, 0.269555230537) * inch, vector(0.397351224582, 0.265416264047) * inch, vector(0.391245277804, 0.261928726061) * inch, vector(0.384456753454, 0.255202222132) * inch, vector(0.38398339591, 0.254790858277) * inch, vector(0.383509814537, 0.254379401136) * inch, vector(0.373469518813, 0.246424789928) * inch, vector(0.370090717388, 0.244071826689) * inch, vector(0.366695724117, 0.241866685352) * inch, vector(0.358390325554, 0.237133917084) * inch, vector(0.351476646915, 0.233904463324) * inch, vector(0.340451649937, 0.230099822716) * inch, vector(0.329152904296, 0.227983602518) * inch, vector(0.316975707722, 0.227914367572) * inch, vector(0.316439879089, 0.227969201314) * inch, vector(0.312124139227, 0.228605583576) * inch, vector(0.305631955322, 0.230269838193) * inch, vector(0.296103953482, 0.234568852943) * inch, vector(0.287018019282, 0.241599070397) * inch, vector(0.278679309554, 0.250923977385) * inch, vector(0.271736756199, 0.258473048413) * inch, vector(0.265565902781, 0.267283392573) * inch, vector(0.263753925047, 0.271051522983) * inch, vector(0.260627313749, 0.281549952589) * inch, vector(0.260140800307, 0.284866993168) * inch, vector(0.259797336454, 0.290877118036) * inch, vector(0.259798812441, 0.291415743031) * inch, vector(0.261140531755, 0.303518994625) * inch, vector(0.264426199596, 0.31453463931) * inch, vector(0.269362423976, 0.325101546965) * inch, vector(0.273296862655, 0.33163978191) * inch, vector(0.278871854872, 0.339404973637) * inch, vector(0.281419789643, 0.342550868744) * inch, vector(0.284113044024, 0.34566520911) * inch, vector(0.293073575722, 0.354819019758) * inch, vector(0.293532281591, 0.35524699782) * inch, vector(0.293990871288, 0.35567476303) * inch, vector(0.301390120743, 0.361722988015) * inch, vector(0.305496798864, 0.367430938792) * inch, vector(0.310827151321, 0.378549305035) * inch, vector(0.315306380125, 0.390486355966) * inch, vector(0.319118976609, 0.403562437737) * inch, vector(0.320663953223, 0.410047481227) * inch, vector(0.322943935212, 0.421709746683) * inch, vector(0.324480184451, 0.432030315079) * inch, vector(0.325924821032, 0.446158294689) * inch, vector(0.326323473082, 0.452135372061) * inch, vector(0.326709068559, 0.461499238839) * inch, vector(0.326782119053, 0.474638508166) * inch, vector(0.326715984446, 0.478019562362) * inch, vector(0.325078689632, 0.504305309858) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(0.325078689632, 0.504305309858) * inch, "mid" : vector(0.300000000002, 0.519615242274) * inch, "end" : vector(0.274201864784, 0.53367905838) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(0.274201864784, 0.53367905838) * inch, vector(0.250619092288, 0.521954123534) * inch, vector(0.24765794616, 0.520320870685) * inch, vector(0.236315530382, 0.513687972439) * inch, vector(0.228398981614, 0.50867210357) * inch, vector(0.223422006794, 0.505338322082) * inch, vector(0.211909135838, 0.497023240299) * inch, vector(0.203739386044, 0.490532525233) * inch, vector(0.194779558889, 0.482726870183) * inch, vector(0.189935834789, 0.478146359442) * inch, vector(0.180517914035, 0.468306513146) * inch, vector(0.172419739085, 0.458458861747) * inch, vector(0.165456127698, 0.448283457987) * inch, vector(0.162566236382, 0.441872995021) * inch, vector(0.161027944625, 0.432440944531) * inch, vector(0.160886783935, 0.431829911599) * inch, vector(0.160745496995, 0.431218671632) * inch, vector(0.157298330282, 0.418881718226) * inch, vector(0.1559478596, 0.414992121331) * inch, vector(0.154497401905, 0.411212597538) * inch, vector(0.150560044713, 0.402501916789) * inch, vector(0.146864986493, 0.395825475471) * inch, vector(0.140181888215, 0.386267125932) * inch, vector(0.132284893999, 0.37791383177) * inch, vector(0.122474030307, 0.370700242962) * inch, vector(0.122008305372, 0.370429652223) * inch, vector(0.118142742371, 0.368407768044) * inch, vector(0.111912230942, 0.365938168357) * inch, vector(0.101677018061, 0.363815725384) * inch, vector(0.090194084743, 0.364162712652) * inch, vector(0.077966884057, 0.366805350275) * inch, vector(0.067913007789, 0.368831946553) * inch, vector(0.057742092139, 0.372332528072) * inch, vector(0.054061319875, 0.374315955822) * inch, vector(0.045361016106, 0.380971587776) * inch, vector(0.043017710929, 0.383369164549) * inch, vector(0.039207180074, 0.388029574719) * inch, vector(0.038891778343, 0.388466199056) * inch, vector(0.032863139279, 0.399046578108) * inch, vector(0.02904646691, 0.409889688964) * inch, vector(0.026828883839, 0.421339936727) * inch, vector(0.026168833516, 0.428942084942) * inch, vector(0.026114831785, 0.438501155221) * inch, vector(0.026327043566, 0.442543876307) * inch, vector(0.026675368793, 0.446646485795) * inch, vector(0.028544116315, 0.459318942558) * inch, vector(0.028663657965, 0.459934804629) * inch, vector(0.028783230742, 0.460550426213) * inch, vector(0.031214291847, 0.46979271272) * inch, vector(0.031181614951, 0.476824386737) * inch, vector(0.028958748966, 0.488952436541) * inch, vector(0.025566098697, 0.501242538239) * inch, vector(0.020964626023, 0.514062298598) * inch, vector(0.018402725436, 0.520216923459) * inch, vector(0.013392361969, 0.530992034195) * inch, vector(0.008568935813, 0.540244534066) * inch, vector(0.001433453298, 0.552523445743) * inch, vector(-0.001757268351, 0.55759332471) * inch, vector(-0.006949257853, 0.565395499401) * inch, vector(-0.014613227499, 0.576068329583) * inch, vector(-0.016654065313, 0.57876478694) * inch, vector(-0.033429039365, 0.599068025629) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.033429039365, 0.599068025629) * inch, "mid" : vector(-0.062717077961, 0.596713137224) * inch, "end" : vector(-0.091854711473, 0.592927240042) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.091854711473, 0.592927240042) * inch, vector(-0.104041831411, 0.569579962613) * inch, vector(-0.105477447013, 0.566518115278) * inch, vector(-0.110754934365, 0.554485083155) * inch, vector(-0.114211303108, 0.545773929384) * inch, vector(-0.116278212725, 0.540151451104) * inch, vector(-0.120704838538, 0.526657312873) * inch, vector(-0.123499158369, 0.516604155636) * inch, vector(-0.126159761881, 0.505022793782) * inch, vector(-0.127386060332, 0.498470013158) * inch, vector(-0.129221601736, 0.484973695356) * inch, vector(-0.129984858632, 0.472246790214) * inch, vector(-0.129637586321, 0.459921607571) * inch, vector(-0.128207581915, 0.453036798593) * inch, vector(-0.123908065912, 0.444501924247) * inch, vector(-0.123663111163, 0.443924616049) * inch, vector(-0.123418136861, 0.443347066148) * inch, vector(-0.118955474043, 0.431340067427) * inch, vector(-0.117761780083, 0.427399530687) * inch, vector(-0.116713676662, 0.423489274066) * inch, vector(-0.114779055861, 0.414127864817) * inch, vector(-0.113844107012, 0.406554609601) * inch, vector(-0.113632590199, 0.394893515778) * inch, vector(-0.115111449608, 0.383493822105) * inch, vector(-0.118808563946, 0.371891225178) * inch, vector(-0.119026294088, 0.371398566424) * inch, vector(-0.121784601943, 0.366047743485) * inch, vector(-0.123578216039, 0.363215358975) * inch, vector(-0.130704613603, 0.35489627368) * inch, vector(-0.133892574345, 0.352190913) * inch, vector(-0.143113419263, 0.346652175317) * inch, vector(-0.152526241153, 0.342579546616) * inch, vector(-0.163936812913, 0.337452478997) * inch, vector(-0.175096673877, 0.334725638152) * inch, vector(-0.185549503507, 0.334673680237) * inch, vector(-0.192157321959, 0.33579391708) * inch, vector(-0.196358786492, 0.336967922499) * inch, vector(-0.196870593198, 0.337135770522) * inch, vector(-0.207966855425, 0.342151931849) * inch, vector(-0.217428028883, 0.348680809072) * inch, vector(-0.225952378044, 0.356640791477) * inch, vector(-0.230954800579, 0.362403090732) * inch, vector(-0.236617169432, 0.370104799616) * inch, vector(-0.238821738329, 0.373500164634) * inch, vector(-0.240951390653, 0.377023985862) * inch, vector(-0.246888225346, 0.388374640977) * inch, vector(-0.247153508762, 0.388943148678) * inch, vector(-0.247418625642, 0.389511480117) * inch, vector(-0.250884335599, 0.398417588832) * inch, vector(-0.25504388605, 0.404087125613) * inch, vector(-0.263970911222, 0.41259235617) * inch, vector(-0.273939563472, 0.420541107512) * inch, vector(-0.285197499142, 0.42820783373) * inch, vector(-0.290887717982, 0.431681182454) * inch, vector(-0.301274638357, 0.4374534124) * inch, vector(-0.310615355059, 0.442103703276) * inch, vector(-0.323605444875, 0.447843420105) * inch, vector(-0.329166793001, 0.450069579219) * inch, vector(-0.337953203962, 0.453329896278) * inch, vector(-0.350426817831, 0.457459628942) * inch, vector(-0.353662828173, 0.458441534399) * inch, vector(-0.379168011536, 0.465007117183) * inch] },
            { "operation" : SketchOperation.ARC, "start" : vector(-0.379168011536, 0.465007117183) * inch, "mid" : vector(-0.401478363817, 0.445886895289) * inch, "end" : vector(-0.422825909974, 0.425697368864) * inch },
            { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.422825909974, 0.425697368864) * inch, vector(-0.418962311762, 0.399645615285) * inch, vector(-0.418324040474, 0.396324695077) * inch, vector(-0.415520778607, 0.383487738361) * inch, vector(-0.413196751942, 0.374408664347) * inch, vector(-0.411564107133, 0.368645084877) * inch, vector(-0.407213667199, 0.355126192353) * inch, vector(-0.403565221867, 0.345350557314) * inch, vector(-0.398910341625, 0.33441717525) * inch, vector(-0.396050810099, 0.32839506422) * inch, vector(-0.389602857725, 0.31639740959) * inch, vector(-0.382739658375, 0.305652495897) * inch, vector(-0.375214148584, 0.295885335223) * inch, vector(-0.370010461536, 0.291155943258) * inch, vector(-0.361515406751, 0.286778276965) * inch, vector(-0.360977900951, 0.286455205611) * inch, vector(-0.360440237263, 0.286131950208) * inch, vector(-0.349772330432, 0.279041171581) * inch, vector(-0.34649042235, 0.276554846098) * inch, vector(-0.343344097696, 0.274007441773) * inch, vector(-0.336276458293, 0.267571044174) * inch, vector(-0.331068621057, 0.261993701147) * inch, vector(-0.324043281386, 0.252684004534) * inch, vector(-0.318539131958, 0.242592206871) * inch, vector(-0.314710324927, 0.231032399495) * inch, vector(-0.314596894761, 0.230505851624) * inch, vector(-0.313868493297, 0.226204686171) * inch, vector(-0.313445098338, 0.219515969403) * inch, vector(-0.314589389839, 0.209125832549) * inch, vector(-0.318467815882, 0.198312138954) * inch, vector(-0.324759526419, 0.1875) * inch, vector(-0.329793752641, 0.178564448152) * inch, vector(-0.336265989289, 0.169973071726) * inch, vector(-0.339289762358, 0.167085362161) * inch, vector(-0.348308186219, 0.16086758495) * inch, vector(-0.351312538355, 0.159379861261) * inch, vector(-0.356922370607, 0.157195977003) * inch, vector(-0.357435089523, 0.157030936472) * inch, vector(-0.36936057989, 0.15456687694) * inch, vector(-0.38085240775, 0.154287711339) * inch, vector(-0.392427511353, 0.155716985658) * inch, vector(-0.399861550718, 0.157438433489) * inch, vector(-0.408969454249, 0.160340989958) * inch, vector(-0.412748733435, 0.161792084874) * inch, vector(-0.416542908507, 0.163391137904) * inch, vector(-0.428017656346, 0.169084426912) * inch, vector(-0.428566435581, 0.169388429623) * inch, vector(-0.429114976481, 0.169692387624) * inch, vector(-0.437153674092, 0.174860487727) * inch, vector(-0.443851291202, 0.177002316922) * inch, vector(-0.456072655364, 0.17863601924) * inch, vector(-0.468809623259, 0.179207267382) * inch, vector(-0.482423873142, 0.178792530625) * inch, vector(-0.48906894004, 0.178257902054) * inch, vector(-0.500864966779, 0.176822455563) * inch, vector(-0.511155137726, 0.175094284387) * inch, vector(-0.52503806205, 0.172102429625) * inch, vector(-0.530845790692, 0.170634551769) * inch, vector(-0.539870512765, 0.168107680894) * inch, vector(-0.552389274321, 0.164116898526) * inch, vector(-0.555584411229, 0.163009197572) * inch, vector(-0.580077690748, 0.153329294984) * inch] },
        ] as SketchDataArray;

export const PRINT_ADAPTER_PARAMETERS = {
        PrintAdapterVendor.ANDYMARK : "andyMarkAdapter",
        PrintAdapterVendor.LAST_ANVIL : "lastAnvilAdapter",
        PrintAdapterVendor.SWYFT : "swyftAdapter",
        PrintAdapterVendor.TTB : "ttbAdapter",
        PrintAdapterVendor.WCP : "wcpAdapter"
    };

export const PRINT_ADAPTERS = {
        PrintAdapterVendor.ANDYMARK : {
            AndyMarkAdapter.HEX_INSERT : { "vendor" : "AndyMark", "partNumber" : "am-5654", "profile" : ANDYMARK_HEX_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.5 * inch }, "boss" : 0.03 * inch, "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts" },
            AndyMarkAdapter.HEX_3_8_INSERT : { "vendor" : "AndyMark", "partNumber" : "am-5655", "profile" : ANDYMARK_SMALL_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.375 * inch }, "boss" : 0.03 * inch, "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts" },
            AndyMarkAdapter.KEYED_8MM_INSERT : { "vendor" : "AndyMark", "partNumber" : "am-5656", "profile" : ANDYMARK_SMALL_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "diameter" : 10 * millimeter }, "boss" : 0.03 * inch, "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts" },
            AndyMarkAdapter.KRAKEN_INSERT : { "vendor" : "AndyMark", "partNumber" : "am-5657", "profile" : ANDYMARK_SMALL_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "diameter" : 8.5 * millimeter, "splineXs" : true }, "boss" : 0.03 * inch, "url" : "https://andymark.com/products/bore-inserts-for-3d-printed-parts" }
        },
        PrintAdapterVendor.LAST_ANVIL : {
            LastAnvilAdapter.HEX_3_8_INSERT : { "vendor" : "Last Anvil", "partNumber" : "260160", "profile" : LAST_ANVIL_HEX_3_8_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.375 * inch } },
            LastAnvilAdapter.HEX_INSERT : { "vendor" : "Last Anvil", "partNumber" : "260161", "profile" : LAST_ANVIL_HEX_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.5 * inch } }
        },
        PrintAdapterVendor.SWYFT : {
            SwyftAdapter.HEX_ADAPTER : { "vendor" : "Swyft", "partNumber" : "SR-HEXto3DPRINT-01", "profile" : SWYFT_HEX_ADAPTER_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.5 * inch } }
        },
        PrintAdapterVendor.TTB : {
            TtbAdapter.HEX_INSERT : { "vendor" : "TTB", "partNumber" : "TTB-0034", "profile" : TTB_HEX_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.5 * inch }, "url" : "https://www.thethriftybot.com/products/qty-5-aluminum-insert-for-3d-printed-parts" },
            TtbAdapter.SPLINE_INSERT : { "vendor" : "TTB", "partNumber" : "TTB-0356", "profile" : WCP_SPLINE_ADAPTER_PROFILE, "depth" : 0.25 * inch, "bore" : { "diameter" : 8.5 * millimeter, "splineXs" : true }, "url" : "https://www.thethriftybot.com/products/spline-xs-3d-print-insert" },
            TtbAdapter.HEX_7MM_INSERT : { "vendor" : "TTB", "partNumber" : "TTB-0437", "profile" : TTB_HEX_7MM_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.2755905511811024 * inch }, "url" : "https://www.thethriftybot.com/products/7mm-hex-3d-print-insert" },
            TtbAdapter.HEX_3_8_INSERT : { "vendor" : "TTB", "partNumber" : "TTB-0438", "profile" : TTB_HEX_3_8_INSERT_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.375 * inch }, "url" : "https://www.thethriftybot.com/products/3-8-hex-3d-print-insert" }
        },
        PrintAdapterVendor.WCP : {
            WcpAdapter.SPLINE_ADAPTER : { "vendor" : "WCP", "partNumber" : "WCP-1021", "profile" : WCP_SPLINE_ADAPTER_PROFILE, "depth" : 0.25 * inch, "bore" : { "diameter" : 8.5 * millimeter, "splineXs" : true }, "url" : "https://wcproducts.com/products/wcp-1021" },
            WcpAdapter.HEX_ADAPTER : { "vendor" : "WCP", "partNumber" : "WCP-1121", "profile" : WCP_HEX_ADAPTER_PROFILE, "depth" : 0.25 * inch, "bore" : { "hexSize" : 0.5 * inch }, "url" : "https://wcproducts.com/products/wcp-1121" }
        }
    };

/**
 * A 3D print adapter (see printAdapterProfiles.ts).
 *
 * @type {{
 *      @field vendor {string} :
 *      @field partNumber {string} : Its vendor's.
 *      @field url {string} : @optional Its page in its vendor's store.
 *      @field profile {SketchDataArray} : Its outline.
 *      @field depth {ValueWithUnits} : Its thickness.
 *      @field boss {ValueWithUnits} : @optional How tall the boss on one side of it is, if it has one.
 *      @field bore {map} : The bore cut through the print for its shaft: a hex (`hexSize` across flats, with a corner
 *              on the X axis, which the profile is timed to), or a clearance circle (`diameter`), which SplineXS
 *              adapters (`splineXs`) can replace with a SplineXS profile.
 * }}
 */
export type PrintAdapter typecheck canBePrintAdapter;

export predicate canBePrintAdapter(value)
{
    value is map;
    value.vendor is string;
    value.partNumber is string;
    value.profile is SketchDataArray;
    isLength(value.depth);
    value.boss == undefined || isLength(value.boss);
    value.bore is map;
}

/**
 * The adapter chosen by printAdapterSelectionPredicate's parameters.
 */
export function getPrintAdapter(definition is map) returns PrintAdapter
{
    const vendor = definition.adapterVendor;
    // Each vendor's adapters are chosen with a parameter of their own
    const adapter = definition[PRINT_ADAPTER_PARAMETERS[vendor]];
    return PRINT_ADAPTERS[vendor][adapter] as PrintAdapter;
}
