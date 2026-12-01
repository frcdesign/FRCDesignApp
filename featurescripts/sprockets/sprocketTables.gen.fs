FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/bore.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");

/* Generated from sprocketTables.ts by `fs gen` -- DO NOT EDIT */

export enum SprocketBore
{
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "HXL" }
    HXL,
    annotation { "Name" : "1/2 in rounded hex" }
    ROUNDED_HEX_1_2,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "8 mm keyed" }
    KEY_8MM,
    annotation { "Name" : "SplineXL" }
    SPLINE_XL
}

export enum SprocketTeeth
{
    annotation { "Name" : "9" }
    T9,
    annotation { "Name" : "10" }
    T10,
    annotation { "Name" : "12" }
    T12,
    annotation { "Name" : "14" }
    T14,
    annotation { "Name" : "15" }
    T15,
    annotation { "Name" : "16" }
    T16,
    annotation { "Name" : "17" }
    T17,
    annotation { "Name" : "18" }
    T18,
    annotation { "Name" : "20" }
    T20,
    annotation { "Name" : "22" }
    T22,
    annotation { "Name" : "24" }
    T24,
    annotation { "Name" : "26" }
    T26,
    annotation { "Name" : "28" }
    T28,
    annotation { "Name" : "30" }
    T30,
    annotation { "Name" : "32" }
    T32,
    annotation { "Name" : "34" }
    T34,
    annotation { "Name" : "36" }
    T36,
    annotation { "Name" : "42" }
    T42,
    annotation { "Name" : "48" }
    T48,
    annotation { "Name" : "54" }
    T54,
    annotation { "Name" : "60" }
    T60,
    annotation { "Name" : "66" }
    T66,
    annotation { "Name" : "72" }
    T72,
    annotation { "Name" : "84" }
    T84
}

export enum SprocketChain
{
    annotation { "Name" : "#25" }
    ANSI_25,
    annotation { "Name" : "#35" }
    ANSI_35
}

export enum SprocketMaterial
{
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Steel" }
    STEEL
}

export enum SprocketDesign
{
    annotation { "Name" : "Hub" }
    HUB,
    annotation { "Name" : "Chain in tube" }
    CHAIN_IN_TUBE
}

/** The letters WCP engraves, each 1 inch tall, its bottom on y = 0 and centered on x = 0 (from its STEP files). */
export const SPROCKET_GLYPHS = {
    "0" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.324827, 0.634352) * inch, "end" : vector(0.324972, 0.367293) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.000446, 0.999971) * inch, vector(0.069219, 0.993908) * inch, vector(0.131749, 0.975591) * inch, vector(0.187144, 0.94502) * inch, vector(0.235404, 0.902195) * inch, vector(0.274441, 0.848839) * inch, vector(0.302491, 0.786226) * inch, vector(0.319233, 0.714805) * inch, vector(0.324827, 0.634352) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.325114, 0.634252) * inch, vector(-0.31966, 0.714675) * inch, vector(-0.303036, 0.786166) * inch, vector(-0.27524, 0.848725) * inch, vector(-0.236498, 0.902192) * inch, vector(-0.188437, 0.945056) * inch, vector(-0.133132, 0.975485) * inch, vector(-0.07033, 0.993834) * inch, vector(-0.000446, 0.999971) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.324969, 0.367193) * inch, "end" : vector(-0.325114, 0.634252) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.000783, 0.002088) * inch, vector(-0.069459, 0.008245) * inch, vector(-0.132405, 0.026433) * inch, vector(-0.187831, 0.056812) * inch, vector(-0.236122, 0.099445) * inch, vector(-0.274999, 0.152578) * inch, vector(-0.302696, 0.214935) * inch, vector(-0.319407, 0.286548) * inch, vector(-0.324969, 0.367193) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.324972, 0.367293) * inch, vector(0.319487, 0.286678) * inch, vector(0.302831, 0.214995) * inch, vector(0.275098, 0.15282) * inch, vector(0.236195, 0.099577) * inch, vector(0.188165, 0.056906) * inch, vector(0.133053, 0.026445) * inch, vector(0.070475, 0.008257) * inch, vector(0.000783, 0.002088) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.00084, 0.150892) * inch, vector(0.030386, 0.154153) * inch, vector(0.056614, 0.163679) * inch, vector(0.079172, 0.179727) * inch, vector(0.098221, 0.202072) * inch, vector(0.113312, 0.230394) * inch, vector(0.12416, 0.264146) * inch, vector(0.130604, 0.303552) * inch, vector(0.132836, 0.348581) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.133039, 0.34844) * inch, vector(-0.130916, 0.303488) * inch, vector(-0.124327, 0.264122) * inch, vector(-0.113496, 0.23018) * inch, vector(-0.098167, 0.202016) * inch, vector(-0.078726, 0.179692) * inch, vector(-0.055878, 0.163719) * inch, vector(-0.029238, 0.154034) * inch, vector(0.00084, 0.150892) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.133048, 0.65495) * inch, "end" : vector(-0.133039, 0.34844) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.000311, 0.851136) * inch, vector(-0.030241, 0.847938) * inch, vector(-0.05647, 0.838411) * inch, vector(-0.07922, 0.822395) * inch, vector(-0.0983, 0.799858) * inch, vector(-0.113391, 0.771536) * inch, vector(-0.124239, 0.737784) * inch, vector(-0.130781, 0.698986) * inch, vector(-0.133048, 0.65495) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.132826, 0.655091) * inch, vector(0.130546, 0.699082) * inch, vector(0.124055, 0.73784) * inch, vector(0.112969, 0.771429) * inch, vector(0.09748, 0.799816) * inch, vector(0.078262, 0.822301) * inch, vector(0.055414, 0.838274) * inch, vector(0.029351, 0.847864) * inch, vector(-0.000311, 0.851136) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(0.132836, 0.348581) * inch, "end" : vector(0.132826, 0.655091) * inch },
    ] as SketchDataArray,
    "1" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.191689, 0.983792) * inch, "end" : vector(0.179933, 0.055105) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.171883, 0.983997) * inch, "end" : vector(0.191689, 0.983792) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.211609, 0.844777) * inch, "end" : vector(0.171883, 0.983997) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.213397, 0.700638) * inch, "end" : vector(-0.211609, 0.844777) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.005793, 0.766267) * inch, "end" : vector(-0.213397, 0.700638) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.003157, 0.057474) * inch, "end" : vector(0.005793, 0.766267) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.179933, 0.055105) * inch, "end" : vector(-0.003157, 0.057474) * inch },
    ] as SketchDataArray,
    "2" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.320866, 0.169646) * inch, "end" : vector(0.320972, 0.022901) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.066223, 0.169237) * inch, "end" : vector(0.320866, 0.169646) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.067732, 0.172383) * inch, "end" : vector(-0.066223, 0.169237) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.088073, 0.362267) * inch, "end" : vector(-0.067732, 0.172383) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.288955, 0.716629) * inch, vector(0.286118, 0.674475) * inch, vector(0.277624, 0.634239) * inch, vector(0.263493, 0.59573) * inch, vector(0.243705, 0.559139) * inch, vector(0.217157, 0.52026) * inch, vector(0.182212, 0.474439) * inch, vector(0.139255, 0.421717) * inch, vector(0.088073, 0.362267) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.01879, 0.993985) * inch, vector(0.050028, 0.989361) * inch, vector(0.110719, 0.975293) * inch, vector(0.163283, 0.951783) * inch, vector(0.207721, 0.91883) * inch, vector(0.243097, 0.877889) * inch, vector(0.268453, 0.83061) * inch, vector(0.28381, 0.776799) * inch, vector(0.288955, 0.716629) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.333829, 0.690923) * inch, vector(-0.329911, 0.751879) * inch, vector(-0.314788, 0.808207) * inch, vector(-0.288589, 0.859311) * inch, vector(-0.250993, 0.905808) * inch, vector(-0.203974, 0.944371) * inch, vector(-0.149722, 0.971844) * inch, vector(-0.087873, 0.98846) * inch, vector(-0.01879, 0.993985) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.332643, 0.687158) * inch, "end" : vector(-0.333829, 0.690923) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.147753, 0.687302) * inch, "end" : vector(-0.332643, 0.687158) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.018492, 0.847261) * inch, vector(-0.040525, 0.845772) * inch, vector(-0.060822, 0.840931) * inch, vector(-0.07901, 0.832917) * inch, vector(-0.095347, 0.82182) * inch, vector(-0.109678, 0.807365) * inch, vector(-0.128748, 0.777918) * inch, vector(-0.143201, 0.735772) * inch, vector(-0.147753, 0.687302) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.098767, 0.716885) * inch, vector(0.096883, 0.745098) * inch, vector(0.091422, 0.770394) * inch, vector(0.082213, 0.79256) * inch, vector(0.069426, 0.811809) * inch, vector(0.052952, 0.82735) * inch, vector(0.032876, 0.838413) * inch, vector(0.008983, 0.845172) * inch, vector(-0.018492, 0.847261) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.02201, 0.483882) * inch, vector(0.001144, 0.51232) * inch, vector(0.02181, 0.539422) * inch, vector(0.039804, 0.564469) * inch, vector(0.055075, 0.588175) * inch, vector(0.067621, 0.609716) * inch, vector(0.083338, 0.64359) * inch, vector(0.094872, 0.681205) * inch, vector(0.098767, 0.716885) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.314923, 0.147205) * inch, "end" : vector(-0.02201, 0.483882) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.314818, 0.022064) * inch, "end" : vector(-0.314923, 0.147205) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.320972, 0.022901) * inch, "end" : vector(-0.314818, 0.022064) * inch },
    ] as SketchDataArray,
    "3" : [
        { "operation" : SketchOperation.LINE, "start" : vector(-0.116076, 0.588763) * inch, "end" : vector(-0.010175, 0.588953) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.115823, 0.443687) * inch, "end" : vector(-0.116076, 0.588763) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.009922, 0.443877) * inch, "end" : vector(-0.115823, 0.443687) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.139974, 0.294145) * inch, vector(0.137569, 0.329777) * inch, vector(0.130322, 0.360413) * inch, vector(0.118292, 0.386239) * inch, vector(0.101606, 0.40701) * inch, vector(0.080381, 0.423096) * inch, vector(0.054676, 0.434684) * inch, vector(0.024617, 0.44153) * inch, vector(-0.009922, 0.443877) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.006994, 0.156223) * inch, vector(0.016585, 0.157686) * inch, vector(0.038613, 0.161799) * inch, vector(0.05884, 0.168618) * inch, vector(0.077283, 0.178336) * inch, vector(0.093962, 0.190608) * inch, vector(0.11697, 0.216169) * inch, vector(0.134418, 0.252388) * inch, vector(0.139974, 0.294145) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.142567, 0.282872) * inch, vector(-0.14013, 0.257019) * inch, vector(-0.132931, 0.233331) * inch, vector(-0.121154, 0.211868) * inch, vector(-0.104614, 0.192571) * inch, vector(-0.084375, 0.176592) * inch, vector(-0.061256, 0.165209) * inch, vector(-0.035443, 0.158482) * inch, vector(-0.006994, 0.156223) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.329033, 0.282644) * inch, "end" : vector(-0.142567, 0.282872) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.330322, 0.278565) * inch, "end" : vector(-0.329033, 0.282644) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.00681, 0.007702) * inch, vector(-0.0701, 0.011995) * inch, vector(-0.12929, 0.025393) * inch, vector(-0.184438, 0.047711) * inch, vector(-0.235545, 0.078949) * inch, vector(-0.278169, 0.118315) * inch, vector(-0.307988, 0.164648) * inch, vector(-0.325558, 0.218123) * inch, vector(-0.330322, 0.278565) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.330842, 0.292166) * inch, vector(0.324939, 0.229589) * inch, vector(0.307305, 0.173776) * inch, vector(0.277688, 0.125217) * inch, vector(0.236214, 0.083666) * inch, vector(0.185567, 0.05052) * inch, vector(0.12807, 0.026676) * inch, vector(0.064026, 0.012445) * inch, vector(-0.00681, 0.007702) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.17433, 0.518425) * inch, vector(0.209696, 0.50256) * inch, vector(0.240758, 0.482754) * inch, vector(0.267447, 0.459435) * inch, vector(0.289891, 0.432359) * inch, vector(0.307776, 0.401828) * inch, vector(0.320664, 0.36839) * inch, vector(0.328251, 0.331732) * inch, vector(0.330842, 0.292166) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.315199, 0.727406) * inch, vector(0.31294, 0.695083) * inch, vector(0.305987, 0.664039) * inch, vector(0.294154, 0.634332) * inch, vector(0.277627, 0.605905) * inch, vector(0.25707, 0.579567) * inch, vector(0.233019, 0.556371) * inch, vector(0.205543, 0.53589) * inch, vector(0.17433, 0.518425) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.007971, 0.999997) * inch, vector(0.062453, 0.995693) * inch, vector(0.125147, 0.982411) * inch, vector(0.180227, 0.960523) * inch, vector(0.227576, 0.929656) * inch, vector(0.265828, 0.890652) * inch, vector(0.293256, 0.843851) * inch, vector(0.309732, 0.789497) * inch, vector(0.315199, 0.727406) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.318527, 0.74062) * inch, vector(-0.314577, 0.794434) * inch, vector(-0.29874, 0.843269) * inch, vector(-0.271202, 0.887183) * inch, vector(-0.231905, 0.926362) * inch, vector(-0.18401, 0.958543) * inch, vector(-0.130681, 0.981461) * inch, vector(-0.072043, 0.99536) * inch, vector(-0.007971, 0.999997) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.316869, 0.736833) * inch, "end" : vector(-0.318527, 0.74062) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.131876, 0.736915) * inch, "end" : vector(-0.316869, 0.736833) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.007787, 0.851475) * inch, vector(-0.033094, 0.849478) * inch, vector(-0.056244, 0.843333) * inch, vector(-0.077365, 0.833283) * inch, vector(-0.09633, 0.819086) * inch, vector(-0.111987, 0.801804) * inch, vector(-0.122998, 0.782442) * inch, vector(-0.129667, 0.760689) * inch, vector(-0.131876, 0.736915) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.124389, 0.725695) * inch, vector(0.122197, 0.751676) * inch, vector(0.115613, 0.775373) * inch, vector(0.104577, 0.796601) * inch, vector(0.089209, 0.815732) * inch, vector(0.070082, 0.83136) * inch, vector(0.04752, 0.842567) * inch, vector(0.021648, 0.84911) * inch, vector(-0.007787, 0.851475) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.010175, 0.588953) * inch, vector(0.014051, 0.590211) * inch, vector(0.036115, 0.59411) * inch, vector(0.055341, 0.600321) * inch, vector(0.072286, 0.609193) * inch, vector(0.086849, 0.620496) * inch, vector(0.105679, 0.644528) * inch, vector(0.11981, 0.681319) * inch, vector(0.124389, 0.725695) * inch] },
    ] as SketchDataArray,
    "4" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.237664, 0.975722) * inch, "end" : vector(0.2376, 0.376094) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.045009, 0.975697) * inch, "end" : vector(0.237664, 0.975722) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.349444, 0.342569) * inch, "end" : vector(0.045009, 0.975697) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.340231, 0.227719) * inch, "end" : vector(-0.349444, 0.342569) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.046872, 0.227778) * inch, "end" : vector(-0.340231, 0.227719) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.046875, 0.0204) * inch, "end" : vector(0.046872, 0.227778) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.237737, 0.020418) * inch, "end" : vector(0.046875, 0.0204) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.237735, 0.227796) * inch, "end" : vector(0.237737, 0.020418) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34484, 0.227949) * inch, "end" : vector(0.237735, 0.227796) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.344705, 0.376247) * inch, "end" : vector(0.34484, 0.227949) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.2376, 0.376094) * inch, "end" : vector(0.344705, 0.376247) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.023328, 0.677912) * inch, "end" : vector(-0.176537, 0.374361) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.042976, 0.7206) * inch, "end" : vector(0.023328, 0.677912) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.046776, 0.719772) * inch, "end" : vector(0.042976, 0.7206) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.046744, 0.374283) * inch, "end" : vector(0.046776, 0.719772) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.176537, 0.374361) * inch, "end" : vector(0.046744, 0.374283) * inch },
    ] as SketchDataArray,
    "5" : [
        { "operation" : SketchOperation.LINE, "start" : vector(-0.13272, 0.436577) * inch, "end" : vector(-0.300923, 0.447904) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.007047, 0.512651) * inch, vector(-0.032895, 0.511385) * inch, vector(-0.055621, 0.507667) * inch, vector(-0.074975, 0.501142) * inch, vector(-0.091207, 0.492163) * inch, vector(-0.104568, 0.481084) * inch, vector(-0.116073, 0.468139) * inch, vector(-0.12531, 0.453196) * inch, vector(-0.13272, 0.436577) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.127881, 0.330698) * inch, vector(0.125658, 0.3703) * inch, vector(0.119409, 0.405558) * inch, vector(0.108722, 0.436604) * inch, vector(0.093788, 0.463466) * inch, vector(0.074784, 0.484997) * inch, vector(0.051639, 0.500404) * inch, vector(0.024352, 0.509686) * inch, vector(-0.007047, 0.512651) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.002271, 0.157195) * inch, vector(0.029416, 0.159953) * inch, vector(0.056492, 0.168458) * inch, vector(0.078794, 0.18249) * inch, vector(0.096706, 0.202107) * inch, vector(0.110256, 0.227118) * inch, vector(0.120138, 0.256848) * inch, vector(0.12594, 0.291429) * inch, vector(0.127881, 0.330698) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.132677, 0.283453) * inch, vector(-0.130482, 0.255399) * inch, vector(-0.123671, 0.230411) * inch, vector(-0.112495, 0.208841) * inch, vector(-0.096732, 0.190527) * inch, vector(-0.077236, 0.175926) * inch, vector(-0.055053, 0.165461) * inch, vector(-0.03002, 0.159355) * inch, vector(-0.002271, 0.157195) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.316599, 0.274915) * inch, "end" : vector(-0.132677, 0.283453) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.317846, 0.271588) * inch, "end" : vector(-0.316599, 0.274915) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.002293, 0.009543) * inch, vector(-0.06584, 0.013987) * inch, vector(-0.124454, 0.027028) * inch, vector(-0.178576, 0.04899) * inch, vector(-0.227764, 0.07955) * inch, vector(-0.268369, 0.117903) * inch, vector(-0.297066, 0.162801) * inch, vector(-0.313411, 0.213922) * inch, vector(-0.317846, 0.271588) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.319046, 0.335463) * inch, vector(0.314166, 0.267148) * inch, vector(0.299274, 0.205311) * inch, vector(0.274562, 0.149979) * inch, vector(0.239868, 0.100933) * inch, vector(0.194968, 0.060879) * inch, vector(0.139669, 0.032333) * inch, vector(0.073969, 0.015295) * inch, vector(-0.002293, 0.009543) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.040246, 0.659798) * inch, vector(0.103028, 0.655235) * inch, vector(0.158084, 0.63988) * inch, vector(0.205855, 0.613409) * inch, vector(0.24593, 0.575953) * inch, vector(0.277909, 0.528822) * inch, vector(0.30066, 0.473016) * inch, vector(0.314372, 0.408562) * inch, vector(0.319046, 0.335463) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.115708, 0.612319) * inch, vector(-0.101345, 0.621987) * inch, vector(-0.085437, 0.630524) * inch, vector(-0.067659, 0.638371) * inch, vector(-0.048364, 0.645278) * inch, vector(-0.027524, 0.651055) * inch, vector(-0.005902, 0.655581) * inch, vector(0.016781, 0.658314) * inch, vector(0.040246, 0.659798) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.089428, 0.839432) * inch, "end" : vector(-0.115708, 0.612319) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.285763, 0.839435) * inch, "end" : vector(-0.089428, 0.839432) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.285594, 0.987057) * inch, "end" : vector(0.285763, 0.839435) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.246031, 0.98689) * inch, "end" : vector(0.285594, 0.987057) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.300923, 0.447904) * inch, "end" : vector(-0.246031, 0.98689) * inch },
    ] as SketchDataArray,
    "6" : [
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.329933, 0.596309) * inch, vector(-0.323396, 0.683212) * inch, vector(-0.303547, 0.761212) * inch, vector(-0.270252, 0.829896) * inch, vector(-0.223866, 0.889514) * inch, vector(-0.167095, 0.937742) * inch, vector(-0.103443, 0.972184) * inch, vector(-0.032496, 0.992971) * inch, vector(0.045525, 0.999941) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.329847, 0.394825) * inch, "end" : vector(-0.329933, 0.596309) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.007697, 0.009775) * inch, vector(-0.063553, 0.01625) * inch, vector(-0.127738, 0.035537) * inch, vector(-0.185241, 0.067696) * inch, vector(-0.235679, 0.112668) * inch, vector(-0.276742, 0.168922) * inch, vector(-0.306152, 0.234736) * inch, vector(-0.323937, 0.30992) * inch, vector(-0.329847, 0.394825) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.328732, 0.337211) * inch, vector(0.323155, 0.267976) * inch, vector(0.306678, 0.205512) * inch, vector(0.278697, 0.149715) * inch, vector(0.239846, 0.100879) * inch, vector(0.192008, 0.061064) * inch, vector(0.137507, 0.032652) * inch, vector(0.075933, 0.015512) * inch, vector(0.007697, 0.009775) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.068663, 0.654523) * inch, vector(0.126539, 0.648934) * inch, vector(0.177646, 0.632445) * inch, vector(0.221982, 0.605055) * inch, vector(0.25971, 0.566545) * inch, vector(0.289815, 0.519224) * inch, vector(0.311445, 0.465181) * inch, vector(0.324436, 0.404638) * inch, vector(0.328732, 0.337211) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.139445, 0.574595) * inch, vector(-0.119462, 0.592465) * inch, vector(-0.097861, 0.608129) * inch, vector(-0.07423, 0.621718) * inch, vector(-0.048952, 0.633291) * inch, vector(-0.021894, 0.642435) * inch, vector(0.006944, 0.649152) * inch, vector(0.036928, 0.653147) * inch, vector(0.068663, 0.654523) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.139541, 0.60574) * inch, "end" : vector(-0.139445, 0.574595) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.047051, 0.852275) * inch, vector(0.007239, 0.848032) * inch, vector(-0.028691, 0.835947) * inch, vector(-0.060445, 0.815386) * inch, vector(-0.088316, 0.786983) * inch, vector(-0.110849, 0.751296) * inch, vector(-0.126718, 0.709297) * inch, vector(-0.136365, 0.66066) * inch, vector(-0.139541, 0.60574) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.208658, 0.822284) * inch, vector(0.186841, 0.829366) * inch, vector(0.166407, 0.835255) * inch, vector(0.146841, 0.840423) * inch, vector(0.128687, 0.844591) * inch, vector(0.110415, 0.847994) * inch, vector(0.090599, 0.850264) * inch, vector(0.069487, 0.851755) * inch, vector(0.047051, 0.852275) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(0.242497, 0.960586) * inch, "end" : vector(0.208658, 0.822284) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.045525, 0.999941) * inch, vector(0.066005, 0.99949) * inch, vector(0.086026, 0.998598) * inch, vector(0.105497, 0.996868) * inch, vector(0.124337, 0.994259) * inch, vector(0.142505, 0.991123) * inch, vector(0.172344, 0.984508) * inch, vector(0.20759, 0.9738) * inch, vector(0.242497, 0.960586) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.007539, 0.157427) * inch, vector(0.028914, 0.1591) * inch, vector(0.048749, 0.164391) * inch, vector(0.066798, 0.1733) * inch, vector(0.083136, 0.185524) * inch, vector(0.097897, 0.201463) * inch, vector(0.117853, 0.234214) * inch, vector(0.132818, 0.280538) * inch, vector(0.137664, 0.333561) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.139252, 0.387779) * inch, vector(-0.136674, 0.335889) * inch, vector(-0.129019, 0.290264) * inch, vector(-0.116508, 0.250745) * inch, vector(-0.09892, 0.217491) * inch, vector(-0.077122, 0.191225) * inch, vector(-0.052204, 0.172505) * inch, vector(-0.024003, 0.161112) * inch, vector(0.007539, 0.157427) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.139402, 0.438904) * inch, "end" : vector(-0.139252, 0.387779) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.00538, 0.501766) * inch, vector(-0.019454, 0.500698) * inch, vector(-0.04245, 0.497584) * inch, vector(-0.063607, 0.492425) * inch, vector(-0.082764, 0.484999) * inch, vector(-0.100024, 0.475911) * inch, vector(-0.115194, 0.46513) * inch, vector(-0.128247, 0.452849) * inch, vector(-0.139402, 0.438904) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.137664, 0.333561) * inch, vector(0.135362, 0.370724) * inch, vector(0.12872, 0.403858) * inch, vector(0.117486, 0.432608) * inch, vector(0.101882, 0.457137) * inch, vector(0.082584, 0.476753) * inch, vector(0.060078, 0.490793) * inch, vector(0.034333, 0.499067) * inch, vector(0.00538, 0.501766) * inch] },
    ] as SketchDataArray,
    "7" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.33777, 0.991171) * inch, "end" : vector(0.337697, 0.842429) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.337636, 0.991853) * inch, "end" : vector(0.33777, 0.991171) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.337709, 0.843111) * inch, "end" : vector(-0.337636, 0.991853) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.15248, 0.842667) * inch, "end" : vector(-0.337709, 0.843111) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.135931, 0.139805) * inch, vector(-0.131315, 0.239183) * inch, vector(-0.117235, 0.334279) * inch, vector(-0.094355, 0.424594) * inch, vector(-0.062011, 0.510627) * inch, vector(-0.020928, 0.594255) * inch, vector(0.028584, 0.677495) * inch, vector(0.086304, 0.760179) * inch, vector(0.15248, 0.842667) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.13598, 0.019469) * inch, "end" : vector(-0.135931, 0.139805) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.056558, 0.019391) * inch, "end" : vector(-0.13598, 0.019469) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.056607, 0.139727) * inch, "end" : vector(0.056558, 0.019391) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.337697, 0.842429) * inch, vector(0.262797, 0.748336) * inch, vector(0.200786, 0.658952) * inch, vector(0.151859, 0.57425) * inch, vector(0.115849, 0.494451) * inch, vector(0.090036, 0.414213) * inch, vector(0.071535, 0.328415) * inch, vector(0.060512, 0.236837) * inch, vector(0.056607, 0.139727) * inch] },
    ] as SketchDataArray,
    "8" : [
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.005519, 0.999999) * inch, vector(0.068792, 0.995759) * inch, vector(0.125765, 0.982841) * inch, vector(0.17663, 0.961214) * inch, vector(0.221418, 0.931072) * inch, vector(0.257848, 0.892971) * inch, vector(0.283862, 0.847629) * inch, vector(0.299593, 0.794631) * inch, vector(0.304716, 0.734423) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.305799, 0.733659) * inch, vector(-0.300442, 0.793994) * inch, vector(-0.284219, 0.846893) * inch, vector(-0.25732, 0.892389) * inch, vector(-0.219523, 0.930644) * inch, vector(-0.173129, 0.960834) * inch, vector(-0.119992, 0.982464) * inch, vector(-0.060497, 0.995593) * inch, vector(0.005519, 0.999999) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.160326, 0.519523) * inch, vector(-0.192562, 0.536637) * inch, vector(-0.220978, 0.556702) * inch, vector(-0.245929, 0.579971) * inch, vector(-0.267061, 0.606191) * inch, vector(-0.284018, 0.635108) * inch, vector(-0.29596, 0.665801) * inch, vector(-0.303402, 0.698746) * inch, vector(-0.305799, 0.733659) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.337616, 0.285955) * inch, vector(-0.335949, 0.31479) * inch, vector(-0.33091, 0.342327) * inch, vector(-0.322619, 0.368799) * inch, vector(-0.310764, 0.39382) * inch, vector(-0.29572, 0.417784) * inch, vector(-0.263936, 0.454334) * inch, vector(-0.216674, 0.491041) * inch, vector(-0.160326, 0.519523) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.007834, 0.002044) * inch, vector(-0.064479, 0.006524) * inch, vector(-0.129763, 0.020553) * inch, vector(-0.188655, 0.043838) * inch, vector(-0.240549, 0.076481) * inch, vector(-0.283, 0.117701) * inch, vector(-0.313242, 0.166274) * inch, vector(-0.331437, 0.222423) * inch, vector(-0.337616, 0.285955) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.33764, 0.286786) * inch, vector(0.331961, 0.223148) * inch, vector(0.314644, 0.167065) * inch, vector(0.285659, 0.118345) * inch, vector(0.245036, 0.077181) * inch, vector(0.19546, 0.044334) * inch, vector(0.139486, 0.02098) * inch, vector(0.076859, 0.006766) * inch, vector(0.007834, 0.002044) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.166326, 0.519792) * inch, vector(0.220781, 0.491555) * inch, vector(0.266231, 0.454921) * inch, vector(0.296855, 0.418644) * inch, vector(0.311609, 0.394689) * inch, vector(0.322913, 0.369612) * inch, vector(0.33114, 0.343264) * inch, vector(0.336063, 0.315605) * inch, vector(0.33764, 0.286786) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.304716, 0.734423) * inch, vector(0.30237, 0.699467) * inch, vector(0.295614, 0.666587) * inch, vector(0.284033, 0.635651) * inch, vector(0.267849, 0.606821) * inch, vector(0.247702, 0.580391) * inch, vector(0.224129, 0.557264) * inch, vector(0.196844, 0.536892) * inch, vector(0.166326, 0.519792) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.113155, 0.727599) * inch, vector(-0.111046, 0.699638) * inch, vector(-0.104924, 0.674597) * inch, vector(-0.094598, 0.652447) * inch, vector(-0.080097, 0.632995) * inch, vector(-0.062233, 0.617354) * inch, vector(-0.041715, 0.606032) * inch, vector(-0.018484, 0.599414) * inch, vector(0.007209, 0.597144) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.005572, 0.851191) * inch, vector(-0.020018, 0.849102) * inch, vector(-0.043102, 0.84287) * inch, vector(-0.063266, 0.832625) * inch, vector(-0.080925, 0.818237) * inch, vector(-0.094994, 0.800323) * inch, vector(-0.105029, 0.779208) * inch, vector(-0.111191, 0.755115) * inch, vector(-0.113155, 0.727599) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.112636, 0.727764) * inch, vector(0.11076, 0.754702) * inch, vector(0.105257, 0.778658) * inch, vector(0.095964, 0.799856) * inch, vector(0.082822, 0.81791) * inch, vector(0.066955, 0.832447) * inch, vector(0.048658, 0.842827) * inch, vector(0.028345, 0.849183) * inch, vector(0.005572, 0.851191) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.007209, 0.597144) * inch, vector(0.029849, 0.599302) * inch, vector(0.050044, 0.60599) * inch, vector(0.067988, 0.617176) * inch, vector(0.08365, 0.632668) * inch, vector(0.096361, 0.65198) * inch, vector(0.105392, 0.67424) * inch, vector(0.110965, 0.699609) * inch, vector(0.112636, 0.727764) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.144168, 0.293779) * inch, vector(-0.14155, 0.262778) * inch, vector(-0.133481, 0.235063) * inch, vector(-0.120154, 0.210664) * inch, vector(-0.101568, 0.189582) * inch, vector(-0.078788, 0.172575) * inch, vector(-0.052879, 0.160404) * inch, vector(-0.024002, 0.153291) * inch, vector(0.007781, 0.150852) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.006048, 0.440633) * inch, vector(-0.024953, 0.438016) * inch, vector(-0.053023, 0.4302) * inch, vector(-0.078739, 0.417278) * inch, vector(-0.101525, 0.399158) * inch, vector(-0.120204, 0.377036) * inch, vector(-0.133571, 0.352301) * inch, vector(-0.141525, 0.324346) * inch, vector(-0.144168, 0.293779) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.144793, 0.294063) * inch, vector(0.142308, 0.324648) * inch, vector(0.134654, 0.352495) * inch, vector(0.122188, 0.37735) * inch, vector(0.104747, 0.399437) * inch, vector(0.08372, 0.417549) * inch, vector(0.060081, 0.430349) * inch, vector(0.034274, 0.438162) * inch, vector(0.006048, 0.440633) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.007781, 0.150852) * inch, vector(0.049269, 0.156187) * inch, vector(0.085212, 0.172603) * inch, vector(0.110551, 0.194663) * inch, vector(0.122816, 0.210888) * inch, vector(0.132571, 0.228935) * inch, vector(0.139238, 0.248758) * inch, vector(0.143455, 0.2706) * inch, vector(0.144793, 0.294063) * inch] },
    ] as SketchDataArray,
    "9" : [
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.139099, 0.175714) * inch, vector(-0.081085, 0.181762) * inch, vector(-0.030152, 0.194253) * inch, vector(0.013519, 0.213251) * inch, vector(0.05029, 0.238626) * inch, vector(0.079979, 0.270444) * inch, vector(0.102587, 0.308704) * inch, vector(0.11818, 0.353588) * inch, vector(0.126626, 0.404732) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.180856, 0.175044) * inch, "end" : vector(-0.139099, 0.175714) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.180729, 0.017936) * inch, "end" : vector(-0.180856, 0.175044) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.134469, 0.018617) * inch, "end" : vector(-0.180729, 0.017936) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.317619, 0.542324) * inch, vector(0.310367, 0.428782) * inch, vector(0.288345, 0.32814) * inch, vector(0.251486, 0.240217) * inch, vector(0.199857, 0.165195) * inch, vector(0.134834, 0.104619) * inch, vector(0.057368, 0.05999) * inch, vector(-0.032361, 0.03124) * inch, vector(-0.134469, 0.018617) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(0.317541, 0.612907) * inch, "end" : vector(0.317619, 0.542324) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.004062, 0.999999) * inch, vector(0.063496, 0.993398) * inch, vector(0.125004, 0.973439) * inch, vector(0.180643, 0.940057) * inch, vector(0.227895, 0.894774) * inch, vector(0.265789, 0.837736) * inch, vector(0.294111, 0.770044) * inch, vector(0.311422, 0.695079) * inch, vector(0.317541, 0.612907) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.322791, 0.657598) * inch, vector(-0.306816, 0.770308) * inch, vector(-0.271448, 0.851338) * inch, vector(-0.240309, 0.894771) * inch, vector(-0.202904, 0.931297) * inch, vector(-0.159219, 0.960955) * inch, vector(-0.110974, 0.982566) * inch, vector(-0.059302, 0.995681) * inch, vector(-0.004062, 0.999999) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.045355, 0.332263) * inch, vector(-0.105153, 0.337698) * inch, vector(-0.158716, 0.354174) * inch, vector(-0.205861, 0.381627) * inch, vector(-0.246952, 0.420186) * inch, vector(-0.279961, 0.468098) * inch, vector(-0.303719, 0.523508) * inch, vector(-0.317914, 0.586713) * inch, vector(-0.322791, 0.657598) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.126626, 0.404732) * inch, vector(0.107831, 0.387796) * inch, vector(0.088177, 0.37301) * inch, vector(0.067975, 0.360671) * inch, vector(0.046913, 0.350484) * inch, vector(0.024992, 0.342447) * inch, vector(0.002277, 0.336742) * inch, vector(-0.021232, 0.333369) * inch, vector(-0.045355, 0.332263) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.135048, 0.663842) * inch, vector(-0.132846, 0.627463) * inch, vector(-0.126, 0.594315) * inch, vector(-0.114988, 0.564775) * inch, vector(-0.099332, 0.538467) * inch, vector(-0.079661, 0.517049) * inch, vector(-0.056372, 0.501687) * inch, vector(-0.029646, 0.492446) * inch, vector(0.000763, 0.489442) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.005398, 0.842806) * inch, vector(-0.025872, 0.841122) * inch, vector(-0.045003, 0.835633) * inch, vector(-0.062836, 0.826674) * inch, vector(-0.079121, 0.814208) * inch, vector(-0.094086, 0.79789) * inch, vector(-0.114604, 0.764645) * inch, vector(-0.130045, 0.717649) * inch, vector(-0.135048, 0.663842) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.129219, 0.644706) * inch, vector(0.126915, 0.689302) * inch, vector(0.119974, 0.728415) * inch, vector(0.108524, 0.762407) * inch, vector(0.092436, 0.790916) * inch, vector(0.072615, 0.813616) * inch, vector(0.049833, 0.829817) * inch, vector(0.02373, 0.839651) * inch, vector(-0.005398, 0.842806) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(0.129277, 0.568403) * inch, "end" : vector(0.129219, 0.644706) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.000763, 0.489442) * inch, vector(0.022765, 0.490906) * inch, vector(0.043198, 0.495389) * inch, vector(0.062114, 0.502466) * inch, vector(0.079281, 0.512628) * inch, vector(0.094734, 0.524841) * inch, vector(0.108327, 0.538134) * inch, vector(0.119699, 0.552638) * inch, vector(0.129277, 0.568403) * inch] },
    ] as SketchDataArray,
    "-" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.192477, 0.503957) * inch, "end" : vector(0.192346, 0.358052) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.192218, 0.504305) * inch, "end" : vector(0.192477, 0.503957) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.19235, 0.358399) * inch, "end" : vector(-0.192218, 0.504305) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.192346, 0.358052) * inch, "end" : vector(-0.19235, 0.358399) * inch },
    ] as SketchDataArray,
    "#" : [
        { "operation" : SketchOperation.LINE, "start" : vector(-0.015347, 0.021725) * inch, "end" : vector(0.032035, 0.289984) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.105047, 0.021631) * inch, "end" : vector(-0.015347, 0.021725) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.152443, 0.302492) * inch, "end" : vector(0.105047, 0.021631) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.318596, 0.302254) * inch, "end" : vector(0.152443, 0.302492) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.318572, 0.418182) * inch, "end" : vector(0.318596, 0.302254) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.171418, 0.418404) * inch, "end" : vector(0.318572, 0.418182) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.204978, 0.617007) * inch, "end" : vector(0.171418, 0.418404) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.368597, 0.617004) * inch, "end" : vector(0.204978, 0.617007) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.368637, 0.72867) * inch, "end" : vector(0.368597, 0.617004) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.224596, 0.728693) * inch, "end" : vector(0.368637, 0.72867) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.272612, 0.976828) * inch, "end" : vector(0.224596, 0.728693) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.152991, 0.976969) * inch, "end" : vector(0.272612, 0.976828) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.104203, 0.728787) * inch, "end" : vector(0.152991, 0.976969) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.021429, 0.728952) * inch, "end" : vector(0.104203, 0.728787) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.026586, 0.977087) * inch, "end" : vector(-0.021429, 0.728952) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.093023, 0.977035) * inch, "end" : vector(0.026586, 0.977087) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.141244, 0.729081) * inch, "end" : vector(-0.093023, 0.977035) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.312624, 0.729197) * inch, "end" : vector(-0.141244, 0.729081) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.312664, 0.61753) * inch, "end" : vector(-0.312624, 0.729197) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.160862, 0.617395) * inch, "end" : vector(-0.312664, 0.61753) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.19441, 0.418599) * inch, "end" : vector(-0.160862, 0.617395) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.361916, 0.418755) * inch, "end" : vector(-0.19441, 0.418599) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.361892, 0.302827) * inch, "end" : vector(-0.361916, 0.418755) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.213386, 0.302687) * inch, "end" : vector(-0.361892, 0.302827) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.260782, 0.021826) * inch, "end" : vector(-0.213386, 0.302687) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.140388, 0.021732) * inch, "end" : vector(-0.260782, 0.021826) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.093586, 0.289956) * inch, "end" : vector(-0.140388, 0.021732) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.032035, 0.289984) * inch, "end" : vector(-0.093586, 0.289956) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.041048, 0.617266) * inch, "end" : vector(-0.073974, 0.427425) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.084584, 0.617101) * inch, "end" : vector(-0.041048, 0.617266) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.051067, 0.427418) * inch, "end" : vector(0.084584, 0.617101) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.073974, 0.427425) * inch, "end" : vector(0.051067, 0.427418) * inch },
    ] as SketchDataArray,
    "C" : [
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.422684, 0.933184) * inch, vector(0.42594, 0.925468) * inch, vector(0.428625, 0.915163) * inch, vector(0.431134, 0.902472) * inch, vector(0.433076, 0.886995) * inch, vector(0.434642, 0.869328) * inch, vector(0.435639, 0.848874) * inch, vector(0.436462, 0.826034) * inch, vector(0.436714, 0.800606) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.303856, 0.975119) * inch, vector(0.326511, 0.974549) * inch, vector(0.346995, 0.972567) * inch, vector(0.365106, 0.969369) * inch, vector(0.381046, 0.964758) * inch, vector(0.394815, 0.958736) * inch, vector(0.40641, 0.9515) * inch, vector(0.415633, 0.943048) * inch, vector(0.422684, 0.933184) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.311631, 0.973191) * inch, "end" : vector(0.303856, 0.975119) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.440828, 0.858465) * inch, vector(-0.438951, 0.889677) * inch, vector(-0.433444, 0.915361) * inch, vector(-0.424306, 0.935518) * inch, vector(-0.411337, 0.949951) * inch, vector(-0.394152, 0.960055) * inch, vector(-0.371772, 0.967231) * inch, vector(-0.3442, 0.971677) * inch, vector(-0.311631, 0.973191) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.438598, 0.132317) * inch, "end" : vector(-0.440828, 0.858465) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.406687, 0.03985) * inch, vector(-0.414105, 0.046532) * inch, vector(-0.420544, 0.054812) * inch, vector(-0.426003, 0.064295) * inch, vector(-0.430481, 0.075178) * inch, vector(-0.433981, 0.087461) * inch, vector(-0.436498, 0.100946) * inch, vector(-0.438039, 0.116031) * inch, vector(-0.438598, 0.132317) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(-0.308736, 0.019562) * inch, vector(-0.326023, 0.019788) * inch, vector(-0.341729, 0.020825) * inch, vector(-0.356049, 0.022272) * inch, vector(-0.369184, 0.024526) * inch, vector(-0.380537, 0.027394) * inch, vector(-0.390704, 0.030869) * inch, vector(-0.399488, 0.035153) * inch, vector(-0.406687, 0.03985) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(0.309533, 0.021518) * inch, "end" : vector(-0.308736, 0.019562) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.438721, 0.137039) * inch, vector(0.437714, 0.115253) * inch, vector(0.434164, 0.095668) * inch, vector(0.428546, 0.078746) * inch, vector(0.42037, 0.06414) * inch, vector(0.409989, 0.051981) * inch, vector(0.387661, 0.036796) * inch, vector(0.352408, 0.025182) * inch, vector(0.309533, 0.021518) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(0.438261, 0.323792) * inch, "end" : vector(0.438721, 0.137039) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.310953, 0.359286) * inch, "end" : vector(0.438261, 0.323792) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.311577, 0.135977) * inch, "end" : vector(0.310953, 0.359286) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.31146, 0.133974) * inch, "end" : vector(0.311577, 0.135977) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.313676, 0.858732) * inch, "end" : vector(-0.31146, 0.133974) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.309361, 0.860735) * inch, "end" : vector(-0.313676, 0.858732) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.310148, 0.641004) * inch, "end" : vector(0.309361, 0.860735) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.437238, 0.667496) * inch, "end" : vector(0.310148, 0.641004) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.436714, 0.800606) * inch, "end" : vector(0.437238, 0.667496) * inch },
    ] as SketchDataArray,
    "P" : [
        { "operation" : SketchOperation.LINE, "start" : vector(-0.297739, 0.414476) * inch, "end" : vector(-0.297979, 0.019351) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.244764, 0.414117) * inch, "end" : vector(-0.297739, 0.414476) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.389633, 0.455842) * inch, vector(0.377172, 0.446015) * inch, vector(0.363213, 0.437677) * inch, vector(0.347388, 0.430405) * inch, vector(0.330066, 0.424621) * inch, vector(0.311274, 0.419931) * inch, vector(0.290786, 0.416715) * inch, vector(0.268616, 0.414777) * inch, vector(0.244764, 0.414117) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.441589, 0.654018) * inch, vector(0.440711, 0.617911) * inch, vector(0.438211, 0.585077) * inch, vector(0.434303, 0.555332) * inch, vector(0.428561, 0.529044) * inch, vector(0.421212, 0.505831) * inch, vector(0.412241, 0.485891) * inch, vector(0.401847, 0.469237) * inch, vector(0.389633, 0.455842) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.441728, 0.732293) * inch, vector(0.441732, 0.722236) * inch, vector(0.441731, 0.712179) * inch, vector(0.441723, 0.70232) * inch, vector(0.441707, 0.692462) * inch, vector(0.441683, 0.682801) * inch, vector(0.441654, 0.673141) * inch, vector(0.441622, 0.663579) * inch, vector(0.441589, 0.654018) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.410259, 0.910136) * inch, vector(0.417578, 0.896505) * inch, vector(0.424072, 0.880427) * inch, vector(0.429542, 0.861888) * inch, vector(0.433803, 0.840676) * inch, vector(0.437409, 0.817427) * inch, vector(0.439807, 0.791505) * inch, vector(0.44118, 0.763122) * inch, vector(0.441728, 0.732293) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.246236, 0.975018) * inch, vector(0.275774, 0.974083) * inch, vector(0.302676, 0.970972) * inch, vector(0.326927, 0.965885) * inch, vector(0.348726, 0.958836) * inch, vector(0.368085, 0.949626) * inch, vector(0.384596, 0.938425) * inch, vector(0.398654, 0.925262) * inch, vector(0.410259, 0.910136) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.424918, 0.975405) * inch, "end" : vector(0.246236, 0.975018) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.425441, 0.01946) * inch, "end" : vector(-0.424918, 0.975405) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.297979, 0.019351) * inch, "end" : vector(-0.425441, 0.01946) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.314104, 0.714666) * inch, vector(0.31395, 0.73696) * inch, vector(0.313366, 0.756834) * inch, vector(0.312326, 0.774685) * inch, vector(0.310657, 0.790103) * inch, vector(0.308942, 0.803327) * inch, vector(0.306586, 0.814316) * inch, vector(0.303786, 0.823083) * inch, vector(0.300544, 0.829629) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.314077, 0.629031) * inch, vector(0.314173, 0.634265) * inch, vector(0.314183, 0.640588) * inch, vector(0.314146, 0.647906) * inch, vector(0.314187, 0.656123) * inch, vector(0.314259, 0.665985) * inch, vector(0.314209, 0.681913) * inch, vector(0.314089, 0.699581) * inch, vector(0.314104, 0.714666) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.295079, 0.55562) * inch, vector(0.299469, 0.56175) * inch, vector(0.30337, 0.568145) * inch, vector(0.306857, 0.576214) * inch, vector(0.30939, 0.584694) * inch, vector(0.311553, 0.594727) * inch, vector(0.312968, 0.604857) * inch, vector(0.313778, 0.616919) * inch, vector(0.314077, 0.629031) * inch] },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.202144, 0.528853) * inch, vector(0.21845, 0.529189) * inch, vector(0.233499, 0.530433) * inch, vector(0.24729, 0.532586) * inch, vector(0.25944, 0.535421) * inch, vector(0.270517, 0.539377) * inch, vector(0.279967, 0.543817) * inch, vector(0.288145, 0.549363) * inch, vector(0.295079, 0.55562) * inch] },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.29774, 0.529185) * inch, "end" : vector(0.202144, 0.528853) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.297456, 0.860587) * inch, "end" : vector(-0.29774, 0.529185) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.190878, 0.860248) * inch, "end" : vector(-0.297456, 0.860587) * inch },
        { "operation" : SketchOperation.SPLINE, "points" : [vector(0.300544, 0.829629) * inch, vector(0.294273, 0.836761) * inch, vector(0.286076, 0.842962) * inch, vector(0.275555, 0.848206) * inch, vector(0.262909, 0.852506) * inch, vector(0.248138, 0.855861) * inch, vector(0.231243, 0.858272) * inch, vector(0.212023, 0.859726) * inch, vector(0.190878, 0.860248) * inch] },
    ] as SketchDataArray,
    "T" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.365576, 0.977437) * inch, "end" : vector(0.365738, 0.831249) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.3659, 0.977436) * inch, "end" : vector(0.365576, 0.977437) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.365738, 0.831247) * inch, "end" : vector(-0.3659, 0.977436) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.09761, 0.831311) * inch, "end" : vector(-0.365738, 0.831247) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.097715, 0.022099) * inch, "end" : vector(-0.09761, 0.831311) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.093437, 0.022029) * inch, "end" : vector(-0.097715, 0.022099) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.093542, 0.83124) * inch, "end" : vector(0.093437, 0.022029) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.365738, 0.831249) * inch, "end" : vector(0.093542, 0.83124) * inch },
    ] as SketchDataArray,
    "W" : [
        { "operation" : SketchOperation.LINE, "start" : vector(-0.657344, 0.96766) * inch, "end" : vector(-0.522965, 0.964937) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.351737, 0.008037) * inch, "end" : vector(-0.657344, 0.96766) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.232049, 0.002617) * inch, "end" : vector(-0.351737, 0.008037) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.003335, 0.680264) * inch, "end" : vector(-0.232049, 0.002617) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.212547, -0.001283) * inch, "end" : vector(-0.003335, 0.680264) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.3223, -0.003119) * inch, "end" : vector(0.212547, -0.001283) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.656537, 0.946015) * inch, "end" : vector(0.3223, -0.003119) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.522308, 0.947933) * inch, "end" : vector(0.656537, 0.946015) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.27118, 0.235214) * inch, "end" : vector(0.522308, 0.947933) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.042941, 0.956117) * inch, "end" : vector(0.27118, 0.235214) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.039572, 0.957506) * inch, "end" : vector(0.042941, 0.956117) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.293801, 0.246168) * inch, "end" : vector(-0.039572, 0.957506) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(-0.522965, 0.964937) * inch, "end" : vector(-0.293801, 0.246168) * inch },
    ] as SketchDataArray
};

/** Hubs' half sections, revolved about the axis: X along the radius and Y along the axis, through the plates. */
export const SPROCKET_HUBS = {
    "HUB_25_0_5625_UNFILLETED" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.1875) * inch, "end" : vector(0.26125, -0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.26125, -0.1875) * inch, "end" : vector(0.28125, -0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, -0.1675) * inch, "end" : vector(0.28125, -0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, -0.055) * inch, "end" : vector(0.28125, 0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, 0.055) * inch, "end" : vector(0.28125, 0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, 0.1675) * inch, "end" : vector(0.26125, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.26125, 0.1875) * inch, "end" : vector(0, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.1875) * inch, "end" : vector(0, -0.1875) * inch },
    ] as SketchDataArray,
    "HUB_25_0_5625" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.1875) * inch, "end" : vector(0.26125, -0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.26125, -0.1875) * inch, "end" : vector(0.28125, -0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, -0.1675) * inch, "end" : vector(0.28125, -0.09437) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.28125, -0.09437) * inch, "mid" : vector(0.292781, -0.066531) * inch, "end" : vector(0.32062, -0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.32062, -0.055) * inch, "end" : vector(0.32062, 0.055) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.32062, 0.055) * inch, "mid" : vector(0.292781, 0.066531) * inch, "end" : vector(0.28125, 0.09437) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, 0.09437) * inch, "end" : vector(0.28125, 0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.28125, 0.1675) * inch, "end" : vector(0.26125, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.26125, 0.1875) * inch, "end" : vector(0, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.1875) * inch, "end" : vector(0, -0.1875) * inch },
    ] as SketchDataArray,
    "HUB_25_0_6875_UNFILLETED" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.1875) * inch, "end" : vector(0.32375, -0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.32375, -0.1875) * inch, "end" : vector(0.34375, -0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, -0.1675) * inch, "end" : vector(0.34375, -0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, -0.055) * inch, "end" : vector(0.34375, 0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, 0.055) * inch, "end" : vector(0.34375, 0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, 0.1675) * inch, "end" : vector(0.32375, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.32375, 0.1875) * inch, "end" : vector(0, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.1875) * inch, "end" : vector(0, -0.1875) * inch },
    ] as SketchDataArray,
    "HUB_25_0_75" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.1875) * inch, "end" : vector(0.355, -0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.355, -0.1875) * inch, "end" : vector(0.375, -0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.375, -0.1675) * inch, "end" : vector(0.375, -0.09437) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.375, -0.09437) * inch, "mid" : vector(0.386531, -0.066531) * inch, "end" : vector(0.41437, -0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.41437, -0.055) * inch, "end" : vector(0.41437, 0.055) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.41437, 0.055) * inch, "mid" : vector(0.386531, 0.066531) * inch, "end" : vector(0.375, 0.09437) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.375, 0.09437) * inch, "end" : vector(0.375, 0.1675) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.375, 0.1675) * inch, "end" : vector(0.355, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.355, 0.1875) * inch, "end" : vector(0, 0.1875) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.1875) * inch, "end" : vector(0, -0.1875) * inch },
    ] as SketchDataArray,
    "CHAIN_IN_TUBE_25_0_7874" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.245) * inch, "end" : vector(0.3937, -0.245) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.3937, -0.245) * inch, "end" : vector(0.3937, -0.1725) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.3937, -0.1725) * inch, "end" : vector(0.43307, -0.1725) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.43307, -0.1725) * inch, "end" : vector(0.43307, -0.125) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.43307, -0.125) * inch, "mid" : vector(0.405231, -0.113469) * inch, "end" : vector(0.3937, -0.08563) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.3937, -0.08563) * inch, "end" : vector(0.3937, 0.08563) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.3937, 0.08563) * inch, "mid" : vector(0.405231, 0.113469) * inch, "end" : vector(0.43307, 0.125) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.43307, 0.125) * inch, "end" : vector(0.43307, 0.1725) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.43307, 0.1725) * inch, "end" : vector(0.3937, 0.1725) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.3937, 0.1725) * inch, "end" : vector(0.3937, 0.245) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.3937, 0.245) * inch, "end" : vector(0, 0.245) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.245) * inch, "end" : vector(0, -0.245) * inch },
    ] as SketchDataArray,
    "VEX_HUB_25_1" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.3062) * inch, "end" : vector(0.48031, -0.3062) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.48031, -0.3062) * inch, "end" : vector(0.5, -0.28651) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.5, -0.28651) * inch, "end" : vector(0.5, -0.07469) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.07469) * inch, "mid" : vector(0.505767, -0.060767) * inch, "end" : vector(0.51969, -0.055) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.51969, -0.055) * inch, "end" : vector(0.51969, 0) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.51969, 0) * inch, "end" : vector(0, 0) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0) * inch, "end" : vector(0, -0.3062) * inch },
    ] as SketchDataArray,
    "HUB_35_0_75" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.2656) * inch, "end" : vector(0.355, -0.2656) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.355, -0.2656) * inch, "end" : vector(0.375, -0.2456) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.375, -0.2456) * inch, "end" : vector(0.375, -0.12387) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.375, -0.12387) * inch, "mid" : vector(0.386531, -0.096031) * inch, "end" : vector(0.41437, -0.0845) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.41437, -0.0845) * inch, "end" : vector(0.41437, 0.0845) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.41437, 0.0845) * inch, "mid" : vector(0.386531, 0.096031) * inch, "end" : vector(0.375, 0.12387) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.375, 0.12387) * inch, "end" : vector(0.375, 0.2456) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.375, 0.2456) * inch, "end" : vector(0.355, 0.2656) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.355, 0.2656) * inch, "end" : vector(0, 0.2656) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.2656) * inch, "end" : vector(0, -0.2656) * inch },
    ] as SketchDataArray,
    "HUB_35_0_6875_UNFILLETED" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0, -0.2656) * inch, "end" : vector(0.32375, -0.2656) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.32375, -0.2656) * inch, "end" : vector(0.34375, -0.2456) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, -0.2456) * inch, "end" : vector(0.34375, -0.0845) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, -0.0845) * inch, "end" : vector(0.34375, 0.0845) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, 0.0845) * inch, "end" : vector(0.34375, 0.2456) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.34375, 0.2456) * inch, "end" : vector(0.32375, 0.2656) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.32375, 0.2656) * inch, "end" : vector(0, 0.2656) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0, 0.2656) * inch, "end" : vector(0, -0.2656) * inch },
    ] as SketchDataArray
};

/** WCP's plate sprockets' pockets, each with its centroid on +X (from its STEP files). */
export const SPROCKET_POCKETS = {
    "P0" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.164583, -0.036748) * inch, "end" : vector(1.047488, -0.101847) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.069345, 0.134558) * inch, "mid" : vector(1.202617, 0.096525) * inch, "end" : vector(1.164583, -0.036748) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.95225, 0.069459) * inch, "end" : vector(1.069345, 0.134558) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.95225, 0.069459) * inch, "mid" : vector(0.905631, 0.0107) * inch, "end" : vector(0.914216, -0.063813) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.914216, -0.063813) * inch, "mid" : vector(0.972975, -0.110432) * inch, "end" : vector(1.047488, -0.101847) * inch },
    ] as SketchDataArray,
    "P1" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.979616, -0.095857) * inch, "end" : vector(0.91982, -0.083141) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.979616, -0.095857) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(0.979616, 0.095857) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.91982, 0.083141) * inch, "end" : vector(0.979616, 0.095857) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.8525, 0) * inch, "mid" : vector(0.87144, 0.053489) * inch, "end" : vector(0.91982, 0.083141) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.91982, -0.083141) * inch, "mid" : vector(0.87144, -0.053489) * inch, "end" : vector(0.8525, 0) * inch },
    ] as SketchDataArray,
    "P2" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.323055, 0.084812) * inch, "mid" : vector(1.456968, 0.049102) * inch, "end" : vector(1.421258, -0.084811) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.421258, -0.084811) * inch, "mid" : vector(1.287344, -0.049101) * inch, "end" : vector(1.323055, 0.084812) * inch },
    ] as SketchDataArray,
    "P3" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.323055, -0.084812) * inch, "mid" : vector(1.287344, 0.049101) * inch, "end" : vector(1.421258, 0.084811) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.421258, 0.084811) * inch, "mid" : vector(1.456968, -0.049102) * inch, "end" : vector(1.323055, -0.084812) * inch },
    ] as SketchDataArray,
    "P4" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.977798, -0.112901) * inch, "end" : vector(0.918233, -0.099146) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.977798, -0.112901) * inch, "mid" : vector(1.097834, -0.019121) * inch, "end" : vector(0.981137, 0.078783) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.921128, 0.067111) * inch, "end" : vector(0.981137, 0.078783) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.896146, 0.058015) * inch, "mid" : vector(0.908279, 0.063546) * inch, "end" : vector(0.921128, 0.067111) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.918233, -0.099146) * inch, "mid" : vector(0.853185, -0.028155) * inch, "end" : vector(0.896146, 0.058015) * inch },
    ] as SketchDataArray,
    "P5" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.069345, -0.134558) * inch, "end" : vector(0.95225, -0.069459) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.164583, 0.036748) * inch, "mid" : vector(1.202617, -0.096525) * inch, "end" : vector(1.069345, -0.134558) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.047488, 0.101847) * inch, "end" : vector(1.164583, 0.036748) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.047488, 0.101847) * inch, "mid" : vector(0.972975, 0.110432) * inch, "end" : vector(0.914216, 0.063813) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.914216, 0.063813) * inch, "mid" : vector(0.905631, -0.0107) * inch, "end" : vector(0.95225, -0.069459) * inch },
    ] as SketchDataArray,
    "P6" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.981137, -0.078783) * inch, "end" : vector(0.921128, -0.067111) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.981137, -0.078783) * inch, "mid" : vector(1.097834, 0.019121) * inch, "end" : vector(0.977798, 0.112901) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.918233, 0.099146) * inch, "end" : vector(0.977798, 0.112901) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.896146, -0.058015) * inch, "mid" : vector(0.853185, 0.028155) * inch, "end" : vector(0.918233, 0.099146) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.921128, -0.067111) * inch, "mid" : vector(0.908279, -0.063546) * inch, "end" : vector(0.896146, -0.058015) * inch },
    ] as SketchDataArray,
    "P7" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.421258, -0.084811) * inch, "mid" : vector(1.456968, 0.049102) * inch, "end" : vector(1.323055, 0.084812) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323055, 0.084812) * inch, "mid" : vector(1.287344, -0.049101) * inch, "end" : vector(1.421258, -0.084811) * inch },
    ] as SketchDataArray,
    "P8" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.421258, 0.084811) * inch, "mid" : vector(1.287344, 0.049101) * inch, "end" : vector(1.323055, -0.084812) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323055, -0.084812) * inch, "mid" : vector(1.456968, -0.049102) * inch, "end" : vector(1.421258, 0.084811) * inch },
    ] as SketchDataArray,
    "P9" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.91982, -0.083141) * inch, "end" : vector(0.979616, -0.095857) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.979616, -0.095857) * inch, "mid" : vector(1.06167, -0.076163) * inch, "end" : vector(1.098, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1.06167, 0.076163) * inch, "end" : vector(0.979616, 0.095857) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.979616, 0.095857) * inch, "end" : vector(0.91982, 0.083141) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.91982, 0.083141) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.91982, -0.083141) * inch },
    ] as SketchDataArray,
    "P10" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.043954, 0.133284) * inch, "mid" : vector(0.911885, 0.091262) * inch, "end" : vector(0.953907, -0.040807) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.953907, -0.040807) * inch, "end" : vector(1.072906, -0.102358) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.072906, -0.102358) * inch, "mid" : vector(1.147643, -0.108699) * inch, "end" : vector(1.204975, -0.060336) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.204975, -0.060336) * inch, "mid" : vector(1.211316, 0.014401) * inch, "end" : vector(1.162952, 0.071733) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.162952, 0.071733) * inch, "end" : vector(1.043954, 0.133284) * inch },
    ] as SketchDataArray,
    "P11" : [
        { "operation" : SketchOperation.ARC, "start" : vector(0.953907, 0.040807) * inch, "mid" : vector(0.911885, -0.091262) * inch, "end" : vector(1.043954, -0.133284) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.043954, -0.133284) * inch, "end" : vector(1.162952, -0.071733) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.162952, -0.071733) * inch, "mid" : vector(1.211316, -0.014401) * inch, "end" : vector(1.204975, 0.060336) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.204975, 0.060336) * inch, "mid" : vector(1.147643, 0.108699) * inch, "end" : vector(1.072906, 0.102358) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.072906, 0.102358) * inch, "end" : vector(0.953907, 0.040807) * inch },
    ] as SketchDataArray,
    "P12" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.918146, -0.099944) * inch, "end" : vector(0.9777, -0.113751) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.9777, -0.113751) * inch, "mid" : vector(1.090665, -0.055074) * inch, "end" : vector(1.050376, 0.065677) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.050376, 0.065677) * inch, "mid" : vector(1.016926, 0.078215) * inch, "end" : vector(0.981205, 0.07793) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.981205, 0.07793) * inch, "end" : vector(0.921186, 0.06631) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.921186, 0.06631) * inch, "mid" : vector(0.852358, -0.015586) * inch, "end" : vector(0.918146, -0.099944) * inch },
    ] as SketchDataArray,
    "P13" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.921186, -0.06631) * inch, "end" : vector(0.981205, -0.07793) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.981205, -0.07793) * inch, "mid" : vector(1.016926, -0.078215) * inch, "end" : vector(1.050376, -0.065677) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.050376, -0.065677) * inch, "mid" : vector(1.090665, 0.055074) * inch, "end" : vector(0.9777, 0.113751) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.9777, 0.113751) * inch, "end" : vector(0.918146, 0.099944) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.918146, 0.099944) * inch, "mid" : vector(0.852358, 0.015586) * inch, "end" : vector(0.921186, -0.06631) * inch },
    ] as SketchDataArray,
    "P14" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
    ] as SketchDataArray,
    "P15" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.432491, 0.386059) * inch, "end" : vector(1.732953, 0.564633) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.432491, 0.386059) * inch, "mid" : vector(1.352143, 0.289142) * inch, "end" : vector(1.351202, 0.163254) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351202, 0.163254) * inch, "mid" : vector(1.363272, 0.050998) * inch, "end" : vector(1.324724, -0.055122) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324724, -0.055122) * inch, "mid" : vector(1.294487, -0.153534) * inch, "end" : vector(1.320768, -0.253075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320768, -0.253075) * inch, "mid" : vector(1.351053, -0.291528) * inch, "end" : vector(1.390259, -0.320832) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.390259, -0.320832) * inch, "end" : vector(1.746673, -0.520643) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.746673, -0.520643) * inch, "mid" : vector(1.917206, -0.527209) * inch, "end" : vector(2.022423, -0.392844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.011845, 0.443846) * inch, "mid" : vector(2.060059, 0.026043) * inch, "end" : vector(2.022423, -0.392844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.011845, 0.443846) * inch, "mid" : vector(1.903265, 0.575508) * inch, "end" : vector(1.732953, 0.564633) * inch },
    ] as SketchDataArray,
    "P16" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.324724, 0.055122) * inch, "mid" : vector(1.294487, 0.153534) * inch, "end" : vector(1.320768, 0.253075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324724, 0.055122) * inch, "mid" : vector(1.363272, -0.050998) * inch, "end" : vector(1.351202, -0.163254) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351202, -0.163254) * inch, "mid" : vector(1.352143, -0.289142) * inch, "end" : vector(1.432491, -0.386059) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432491, -0.386059) * inch, "end" : vector(1.732953, -0.564633) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.732953, -0.564633) * inch, "mid" : vector(1.903265, -0.575508) * inch, "end" : vector(2.011845, -0.443846) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.022423, 0.392844) * inch, "mid" : vector(2.060059, -0.026043) * inch, "end" : vector(2.011845, -0.443846) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.022423, 0.392844) * inch, "mid" : vector(1.917206, 0.527209) * inch, "end" : vector(1.746673, 0.520643) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.390259, 0.320832) * inch, "end" : vector(1.746673, 0.520643) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320768, 0.253075) * inch, "mid" : vector(1.351053, 0.291528) * inch, "end" : vector(1.390259, 0.320832) * inch },
    ] as SketchDataArray,
    "P17" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.049, -0.08487) * inch, "mid" : vector(2.08487, 0.049) * inch, "end" : vector(1.951, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.951, 0.08487) * inch, "mid" : vector(1.91513, -0.049) * inch, "end" : vector(2.049, -0.08487) * inch },
    ] as SketchDataArray,
    "P18" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.319919, -0.125476) * inch, "mid" : vector(1.364055, -0.021556) * inch, "end" : vector(1.35797, 0.091184) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319919, -0.125476) * inch, "mid" : vector(1.287317, -0.271007) * inch, "end" : vector(1.371235, -0.394295) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.371235, -0.394295) * inch, "end" : vector(1.716522, -0.612773) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.716522, -0.612773) * inch, "mid" : vector(1.886464, -0.628396) * inch, "end" : vector(1.998676, -0.499815) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.998676, -0.499815) * inch, "mid" : vector(2.05853, -0.083521) * inch, "end" : vector(2.032598, 0.336253) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.032598, 0.336253) * inch, "mid" : vector(2.025386, 0.365254) * inch, "end" : vector(2.013659, 0.392741) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.013659, 0.392741) * inch, "mid" : vector(1.903443, 0.484646) * inch, "end" : vector(1.760522, 0.471698) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.45099, 0.309352) * inch, "end" : vector(1.760522, 0.471698) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.45099, 0.309352) * inch, "mid" : vector(1.365603, 0.216843) * inch, "end" : vector(1.35797, 0.091184) * inch },
    ] as SketchDataArray,
    "P19" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.049, 0.08487) * inch, "mid" : vector(1.91513, 0.049) * inch, "end" : vector(1.951, -0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.951, -0.08487) * inch, "mid" : vector(2.08487, -0.049) * inch, "end" : vector(2.049, 0.08487) * inch },
    ] as SketchDataArray,
    "P20" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.322293, 0.364405) * inch, "end" : vector(1.716096, 0.613965) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.322293, 0.364405) * inch, "mid" : vector(1.252311, 0.284374) * inch, "end" : vector(1.237095, 0.179156) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24765, -0.076613) * inch, "mid" : vector(1.248937, 0.051542) * inch, "end" : vector(1.237095, 0.179156) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24765, -0.076613) * inch, "mid" : vector(1.271485, -0.18022) * inch, "end" : vector(1.347823, -0.254212) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.347823, -0.254212) * inch, "end" : vector(1.760849, -0.470475) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.760849, -0.470475) * inch, "mid" : vector(1.806805, -0.487326) * inch, "end" : vector(1.855555, -0.491708) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.855555, -0.491708) * inch, "mid" : vector(1.972077, -0.444786) * inch, "end" : vector(2.032831, -0.334841) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.032831, -0.334841) * inch, "mid" : vector(2.058471, 0.084951) * inch, "end" : vector(1.998328, 0.501204) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.998328, 0.501204) * inch, "mid" : vector(1.886027, 0.629707) * inch, "end" : vector(1.716096, 0.613965) * inch },
    ] as SketchDataArray,
    "P21" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.237095, -0.179156) * inch, "mid" : vector(1.248937, -0.051542) * inch, "end" : vector(1.24765, 0.076613) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.237095, -0.179156) * inch, "mid" : vector(1.252311, -0.284374) * inch, "end" : vector(1.322293, -0.364405) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.322293, -0.364405) * inch, "end" : vector(1.716096, -0.613965) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.716096, -0.613965) * inch, "mid" : vector(1.886027, -0.629707) * inch, "end" : vector(1.998328, -0.501204) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.998328, -0.501204) * inch, "mid" : vector(2.058471, -0.084951) * inch, "end" : vector(2.032831, 0.334841) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.032831, 0.334841) * inch, "mid" : vector(1.972077, 0.444786) * inch, "end" : vector(1.855555, 0.491708) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.855555, 0.491708) * inch, "mid" : vector(1.806805, 0.487326) * inch, "end" : vector(1.760849, 0.470475) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.347823, 0.254212) * inch, "end" : vector(1.760849, 0.470475) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.347823, 0.254212) * inch, "mid" : vector(1.271485, 0.18022) * inch, "end" : vector(1.24765, 0.076613) * inch },
    ] as SketchDataArray,
    "P22" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.098, 0) * inch, "mid" : vector(2, 0.098) * inch, "end" : vector(1.902, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.902, 0) * inch, "mid" : vector(2, -0.098) * inch, "end" : vector(2.098, 0) * inch },
    ] as SketchDataArray,
    "P23" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.319919, 0.125476) * inch, "mid" : vector(1.287317, 0.271007) * inch, "end" : vector(1.371235, 0.394295) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.35797, -0.091184) * inch, "mid" : vector(1.364055, 0.021556) * inch, "end" : vector(1.319919, 0.125476) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.35797, -0.091184) * inch, "mid" : vector(1.365603, -0.216843) * inch, "end" : vector(1.45099, -0.309352) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.45099, -0.309352) * inch, "end" : vector(1.760522, -0.471698) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.760522, -0.471698) * inch, "mid" : vector(1.903443, -0.484646) * inch, "end" : vector(2.013659, -0.392741) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.013659, -0.392741) * inch, "mid" : vector(2.025386, -0.365254) * inch, "end" : vector(2.032598, -0.336253) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.032598, -0.336253) * inch, "mid" : vector(2.05853, 0.083521) * inch, "end" : vector(1.998676, 0.499815) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.998676, 0.499815) * inch, "mid" : vector(1.886464, 0.628396) * inch, "end" : vector(1.716522, 0.612773) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.371235, 0.394295) * inch, "end" : vector(1.716522, 0.612773) * inch },
    ] as SketchDataArray,
    "P24" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.951, 0.08487) * inch, "mid" : vector(2.08487, 0.049) * inch, "end" : vector(2.049, -0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.049, -0.08487) * inch, "mid" : vector(1.91513, -0.049) * inch, "end" : vector(1.951, 0.08487) * inch },
    ] as SketchDataArray,
    "P25" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.902, 0) * inch, "mid" : vector(2, 0.098) * inch, "end" : vector(2.098, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.098, 0) * inch, "mid" : vector(2, -0.098) * inch, "end" : vector(1.902, 0) * inch },
    ] as SketchDataArray,
    "P26" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.951, -0.08487) * inch, "mid" : vector(1.91513, 0.049) * inch, "end" : vector(2.049, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.049, 0.08487) * inch, "mid" : vector(2.08487, -0.049) * inch, "end" : vector(1.951, -0.08487) * inch },
    ] as SketchDataArray,
    "P27" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.432766, 0.385037) * inch, "end" : vector(1.948189, 0.69087) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.432766, 0.385037) * inch, "mid" : vector(1.352349, 0.288177) * inch, "end" : vector(1.351318, 0.16229) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351318, 0.16229) * inch, "mid" : vector(1.363308, 0.050024) * inch, "end" : vector(1.324684, -0.056067) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324684, -0.056067) * inch, "mid" : vector(1.294377, -0.154458) * inch, "end" : vector(1.320587, -0.254018) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320587, -0.254018) * inch, "mid" : vector(1.350845, -0.292492) * inch, "end" : vector(1.39003, -0.321824) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.39003, -0.321824) * inch, "end" : vector(1.964114, -0.644204) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.964114, -0.644204) * inch, "mid" : vector(2.131469, -0.652323) * inch, "end" : vector(2.238496, -0.523407) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.225374, 0.576653) * inch, "mid" : vector(2.29871, 0.027419) * inch, "end" : vector(2.238496, -0.523407) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.225374, 0.576653) * inch, "mid" : vector(2.115303, 0.702979) * inch, "end" : vector(1.948189, 0.69087) * inch },
    ] as SketchDataArray,
    "P28" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.324684, 0.056067) * inch, "mid" : vector(1.294377, 0.154458) * inch, "end" : vector(1.320587, 0.254018) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324684, 0.056067) * inch, "mid" : vector(1.363308, -0.050024) * inch, "end" : vector(1.351318, -0.16229) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351318, -0.16229) * inch, "mid" : vector(1.352349, -0.288177) * inch, "end" : vector(1.432766, -0.385037) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432766, -0.385037) * inch, "end" : vector(1.948189, -0.69087) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.948189, -0.69087) * inch, "mid" : vector(2.115303, -0.702979) * inch, "end" : vector(2.225374, -0.576653) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.238496, 0.523407) * inch, "mid" : vector(2.29871, -0.027419) * inch, "end" : vector(2.225374, -0.576653) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.238496, 0.523407) * inch, "mid" : vector(2.131469, 0.652323) * inch, "end" : vector(1.964114, 0.644204) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.39003, 0.321824) * inch, "end" : vector(1.964114, 0.644204) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320587, 0.254018) * inch, "mid" : vector(1.350845, 0.292492) * inch, "end" : vector(1.39003, 0.321824) * inch },
    ] as SketchDataArray,
    "P29" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.319193, 0.132896) * inch, "mid" : vector(1.285772, 0.278242) * inch, "end" : vector(1.368996, 0.401999) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.358462, -0.083546) * inch, "mid" : vector(1.363912, 0.029226) * inch, "end" : vector(1.319193, 0.132896) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.358462, -0.083546) * inch, "mid" : vector(1.366801, -0.209161) * inch, "end" : vector(1.452707, -0.301187) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.452707, -0.301187) * inch, "end" : vector(1.985019, -0.576574) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.985019, -0.576574) * inch, "mid" : vector(2.128011, -0.588718) * inch, "end" : vector(2.237708, -0.496195) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.237708, -0.496195) * inch, "mid" : vector(2.248163, -0.471939) * inch, "end" : vector(2.255105, -0.446454) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.255105, -0.446454) * inch, "mid" : vector(2.296423, 0.106111) * inch, "end" : vector(2.204324, 0.652512) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.204324, 0.652512) * inch, "mid" : vector(2.089993, 0.774995) * inch, "end" : vector(1.923391, 0.757171) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.368996, 0.401999) * inch, "end" : vector(1.923391, 0.757171) * inch },
    ] as SketchDataArray,
    "P30" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.236047, -0.186246) * inch, "mid" : vector(1.248621, -0.058702) * inch, "end" : vector(1.248069, 0.069458) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.236047, -0.186246) * inch, "mid" : vector(1.25066, -0.291549) * inch, "end" : vector(1.320182, -0.37198) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.320182, -0.37198) * inch, "end" : vector(1.922781, -0.758719) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.922781, -0.758719) * inch, "mid" : vector(2.089368, -0.776677) * inch, "end" : vector(2.203799, -0.654285) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.203799, -0.654285) * inch, "mid" : vector(2.296337, -0.107959) * inch, "end" : vector(2.255463, 0.444639) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.255463, 0.444639) * inch, "mid" : vector(2.193945, 0.550375) * inch, "end" : vector(2.080309, 0.595667) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.080309, 0.595667) * inch, "mid" : vector(2.031534, 0.591564) * inch, "end" : vector(1.985483, 0.574977) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.349258, 0.24648) * inch, "end" : vector(1.985483, 0.574977) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.349258, 0.24648) * inch, "mid" : vector(1.272497, 0.172927) * inch, "end" : vector(1.248069, 0.069458) * inch },
    ] as SketchDataArray,
    "P31" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.319193, -0.132896) * inch, "mid" : vector(1.363912, -0.029226) * inch, "end" : vector(1.358462, 0.083546) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319193, -0.132896) * inch, "mid" : vector(1.285772, -0.278242) * inch, "end" : vector(1.368996, -0.401999) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.368996, -0.401999) * inch, "end" : vector(1.923391, -0.757171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.923391, -0.757171) * inch, "mid" : vector(2.089993, -0.774995) * inch, "end" : vector(2.204324, -0.652512) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.204324, -0.652512) * inch, "mid" : vector(2.296423, -0.106111) * inch, "end" : vector(2.255105, 0.446454) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.255105, 0.446454) * inch, "mid" : vector(2.248163, 0.471939) * inch, "end" : vector(2.237708, 0.496195) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.237708, 0.496195) * inch, "mid" : vector(2.128011, 0.588718) * inch, "end" : vector(1.985019, 0.576574) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.452707, 0.301187) * inch, "end" : vector(1.985019, 0.576574) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.452707, 0.301187) * inch, "mid" : vector(1.366801, 0.209161) * inch, "end" : vector(1.358462, 0.083546) * inch },
    ] as SketchDataArray,
    "P32" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.320182, 0.37198) * inch, "end" : vector(1.922781, 0.758719) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320182, 0.37198) * inch, "mid" : vector(1.25066, 0.291549) * inch, "end" : vector(1.236047, 0.186246) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248069, -0.069458) * inch, "mid" : vector(1.248621, 0.058702) * inch, "end" : vector(1.236047, 0.186246) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248069, -0.069458) * inch, "mid" : vector(1.272497, -0.172927) * inch, "end" : vector(1.349258, -0.24648) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.349258, -0.24648) * inch, "end" : vector(1.985483, -0.574977) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.985483, -0.574977) * inch, "mid" : vector(2.031534, -0.591564) * inch, "end" : vector(2.080309, -0.595667) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.080309, -0.595667) * inch, "mid" : vector(2.193945, -0.550375) * inch, "end" : vector(2.255463, -0.444639) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.255463, -0.444639) * inch, "mid" : vector(2.296337, 0.107959) * inch, "end" : vector(2.203799, 0.654285) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.203799, 0.654285) * inch, "mid" : vector(2.089368, 0.776677) * inch, "end" : vector(1.922781, 0.758719) * inch },
    ] as SketchDataArray,
    "P33" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.38314, 0.350256) * inch, "end" : vector(1.595524, 0.475317) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.38314, 0.350256) * inch, "mid" : vector(1.295322, 0.229714) * inch, "end" : vector(1.323256, 0.083215) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323256, 0.083215) * inch, "mid" : vector(1.364047, -0.022062) * inch, "end" : vector(1.354361, -0.13455) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354361, -0.13455) * inch, "mid" : vector(1.357973, -0.26039) * inch, "end" : vector(1.440359, -0.35558) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.440359, -0.35558) * inch, "end" : vector(1.603443, -0.447881) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.603443, -0.447881) * inch, "mid" : vector(1.77646, -0.453965) * inch, "end" : vector(1.880709, -0.315747) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.875016, 0.347959) * inch, "mid" : vector(1.906959, 0.016356) * inch, "end" : vector(1.880709, -0.315747) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.875016, 0.347959) * inch, "mid" : vector(1.768412, 0.484368) * inch, "end" : vector(1.595524, 0.475317) * inch },
    ] as SketchDataArray,
    "P34" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.394571, -0.301538) * inch, "mid" : vector(1.302581, -0.18415) * inch, "end" : vector(1.32536, -0.036761) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.394571, -0.301538) * inch, "end" : vector(1.611211, -0.419075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.611211, -0.419075) * inch, "mid" : vector(1.705594, -0.441702) * inch, "end" : vector(1.798645, -0.414107) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.798645, -0.414107) * inch, "mid" : vector(1.856993, -0.357736) * inch, "end" : vector(1.886065, -0.281994) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.86848, 0.381504) * inch, "mid" : vector(1.90636, 0.050526) * inch, "end" : vector(1.886065, -0.281994) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.86848, 0.381504) * inch, "mid" : vector(1.759448, 0.515981) * inch, "end" : vector(1.586751, 0.503833) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.427004, 0.40587) * inch, "end" : vector(1.586751, 0.503833) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.427004, 0.40587) * inch, "mid" : vector(1.348007, 0.307849) * inch, "end" : vector(1.34881, 0.18196) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.34881, 0.18196) * inch, "mid" : vector(1.362434, 0.069882) * inch, "end" : vector(1.32536, -0.036761) * inch },
    ] as SketchDataArray,
    "P35" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.394571, 0.301538) * inch, "end" : vector(1.611211, 0.419075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.394571, 0.301538) * inch, "mid" : vector(1.302581, 0.18415) * inch, "end" : vector(1.32536, 0.036761) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.34881, -0.18196) * inch, "mid" : vector(1.362434, -0.069882) * inch, "end" : vector(1.32536, 0.036761) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.34881, -0.18196) * inch, "mid" : vector(1.348007, -0.307849) * inch, "end" : vector(1.427004, -0.40587) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.427004, -0.40587) * inch, "end" : vector(1.586751, -0.503833) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.586751, -0.503833) * inch, "mid" : vector(1.759448, -0.515981) * inch, "end" : vector(1.86848, -0.381504) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.86848, -0.381504) * inch, "mid" : vector(1.90636, -0.050526) * inch, "end" : vector(1.886065, 0.281994) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.886065, 0.281994) * inch, "mid" : vector(1.856993, 0.357736) * inch, "end" : vector(1.798645, 0.414107) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.798645, 0.414107) * inch, "mid" : vector(1.705594, 0.441702) * inch, "end" : vector(1.611211, 0.419075) * inch },
    ] as SketchDataArray,
    "P36" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.25, 0) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.242691, -0.13758) * inch, "end" : vector(1.242444, -0.147192) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.242444, -0.147192) * inch, "mid" : vector(1.267565, -0.240942) * inch, "end" : vector(1.336194, -0.309572) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, -0.309572) * inch, "end" : vector(1.599542, -0.461616) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.599542, -0.461616) * inch, "mid" : vector(1.772501, -0.469184) * inch, "end" : vector(1.877931, -0.331865) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.877931, -0.331865) * inch, "mid" : vector(1.907029, 0) * inch, "end" : vector(1.877931, 0.331865) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.877931, 0.331865) * inch, "mid" : vector(1.772501, 0.469184) * inch, "end" : vector(1.599542, 0.461616) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, 0.309572) * inch, "end" : vector(1.599542, 0.461616) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.336194, 0.309572) * inch, "mid" : vector(1.267565, 0.240942) * inch, "end" : vector(1.242444, 0.147192) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.242444, 0.147192) * inch, "mid" : vector(1.242691, 0.13758) * inch, "end" : vector(1.24343, 0.127993) * inch },
    ] as SketchDataArray,
    "P37" : [
        { "operation" : SketchOperation.LINE, "start" : vector(0.979616, 0.095857) * inch, "end" : vector(0.91982, 0.083141) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.91982, 0.083141) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.91982, -0.083141) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(0.91982, -0.083141) * inch, "end" : vector(0.979616, -0.095857) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.979616, -0.095857) * inch, "mid" : vector(1.06167, -0.076163) * inch, "end" : vector(1.098, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1.06167, 0.076163) * inch, "end" : vector(0.979616, 0.095857) * inch },
    ] as SketchDataArray,
    "P38" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.08487, 0.049) * inch, "mid" : vector(1.951, 0.08487) * inch, "end" : vector(1.91513, -0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.91513, -0.049) * inch, "mid" : vector(2.049, -0.08487) * inch, "end" : vector(2.08487, 0.049) * inch },
    ] as SketchDataArray,
    "P39" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, 0.309572) * inch, "end" : vector(1.599542, 0.461616) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.336194, 0.309572) * inch, "mid" : vector(1.262972, 0.232495) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.25, 0) * inch, "mid" : vector(1.248356, 0.064081) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.248356, -0.064081) * inch, "end" : vector(1.25, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.262972, -0.232495) * inch, "end" : vector(1.336194, -0.309572) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, -0.309572) * inch, "end" : vector(1.599542, -0.461616) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.599542, -0.461616) * inch, "mid" : vector(1.772501, -0.469184) * inch, "end" : vector(1.877931, -0.331865) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.877931, -0.331865) * inch, "mid" : vector(1.899741, -0.166569) * inch, "end" : vector(1.907029, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.907029, 0) * inch, "mid" : vector(1.899741, 0.166569) * inch, "end" : vector(1.877931, 0.331865) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.877931, 0.331865) * inch, "mid" : vector(1.772501, 0.469184) * inch, "end" : vector(1.599542, 0.461616) * inch },
    ] as SketchDataArray,
    "P40" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2, 0.098) * inch, "mid" : vector(1.902, 0) * inch, "end" : vector(2, -0.098) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2, -0.098) * inch, "mid" : vector(2.098, 0) * inch, "end" : vector(2, 0.098) * inch },
    ] as SketchDataArray,
    "P41" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.91513, 0.049) * inch, "mid" : vector(1.951, -0.08487) * inch, "end" : vector(2.08487, -0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.08487, -0.049) * inch, "mid" : vector(2.049, 0.08487) * inch, "end" : vector(1.91513, 0.049) * inch },
    ] as SketchDataArray,
    "P42" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.38314, -0.350256) * inch, "mid" : vector(1.295322, -0.229714) * inch, "end" : vector(1.323256, -0.083215) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.38314, -0.350256) * inch, "end" : vector(1.595524, -0.475317) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.595524, -0.475317) * inch, "mid" : vector(1.768412, -0.484368) * inch, "end" : vector(1.875016, -0.347959) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.875016, -0.347959) * inch, "mid" : vector(1.906959, -0.016356) * inch, "end" : vector(1.880709, 0.315747) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.880709, 0.315747) * inch, "mid" : vector(1.77646, 0.453965) * inch, "end" : vector(1.603443, 0.447881) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.440359, 0.35558) * inch, "end" : vector(1.603443, 0.447881) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.440359, 0.35558) * inch, "mid" : vector(1.357973, 0.26039) * inch, "end" : vector(1.354361, 0.13455) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323256, -0.083215) * inch, "mid" : vector(1.364047, 0.022062) * inch, "end" : vector(1.354361, 0.13455) * inch },
    ] as SketchDataArray,
    "P43" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.08487, -0.049) * inch, "mid" : vector(1.951, -0.08487) * inch, "end" : vector(1.91513, 0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.91513, 0.049) * inch, "mid" : vector(2.049, 0.08487) * inch, "end" : vector(2.08487, -0.049) * inch },
    ] as SketchDataArray,
    "P44" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2, -0.098) * inch, "mid" : vector(1.902, 0) * inch, "end" : vector(2, 0.098) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2, 0.098) * inch, "mid" : vector(2.098, 0) * inch, "end" : vector(2, -0.098) * inch },
    ] as SketchDataArray,
    "P45" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.91513, -0.049) * inch, "mid" : vector(1.951, 0.08487) * inch, "end" : vector(2.08487, 0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.08487, 0.049) * inch, "mid" : vector(2.049, -0.08487) * inch, "end" : vector(1.91513, -0.049) * inch },
    ] as SketchDataArray,
    "P46" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.390061, 0.321688) * inch, "end" : vector(1.933255, 0.626651) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.390061, 0.321688) * inch, "mid" : vector(1.350873, 0.29236) * inch, "end" : vector(1.320611, 0.253889) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320611, 0.253889) * inch, "mid" : vector(1.294392, 0.154331) * inch, "end" : vector(1.324689, 0.055938) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324689, 0.055938) * inch, "mid" : vector(1.363303, -0.050158) * inch, "end" : vector(1.351302, -0.162422) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351302, -0.162422) * inch, "mid" : vector(1.352321, -0.288309) * inch, "end" : vector(1.432728, -0.385177) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432728, -0.385177) * inch, "end" : vector(1.917626, -0.672962) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.917626, -0.672962) * inch, "mid" : vector(2.085151, -0.684917) * inch, "end" : vector(2.195044, -0.557909) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.207826, 0.50496) * inch, "mid" : vector(2.264672, -0.027235) * inch, "end" : vector(2.195044, -0.557909) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.207826, 0.50496) * inch, "mid" : vector(2.101019, 0.634575) * inch, "end" : vector(1.933255, 0.626651) * inch },
    ] as SketchDataArray,
    "P47" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.390061, -0.321688) * inch, "mid" : vector(1.350873, -0.29236) * inch, "end" : vector(1.320611, -0.253889) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.390061, -0.321688) * inch, "end" : vector(1.933255, -0.626651) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.933255, -0.626651) * inch, "mid" : vector(2.101019, -0.634575) * inch, "end" : vector(2.207826, -0.50496) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.195044, 0.557909) * inch, "mid" : vector(2.264672, 0.027235) * inch, "end" : vector(2.207826, -0.50496) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.195044, 0.557909) * inch, "mid" : vector(2.085151, 0.684917) * inch, "end" : vector(1.917626, 0.672962) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432728, 0.385177) * inch, "end" : vector(1.917626, 0.672962) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.432728, 0.385177) * inch, "mid" : vector(1.352321, 0.288309) * inch, "end" : vector(1.351302, 0.162422) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351302, 0.162422) * inch, "mid" : vector(1.363303, 0.050158) * inch, "end" : vector(1.324689, -0.055938) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320611, -0.253889) * inch, "mid" : vector(1.294392, -0.154331) * inch, "end" : vector(1.324689, -0.055938) * inch },
    ] as SketchDataArray,
    "P48" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.369298, -0.400972) * inch, "mid" : vector(1.285981, -0.277276) * inch, "end" : vector(1.319292, -0.131906) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.369298, -0.400972) * inch, "end" : vector(1.894084, -0.736621) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.894084, -0.736621) * inch, "mid" : vector(2.061117, -0.754163) * inch, "end" : vector(2.17519, -0.630896) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.17519, -0.630896) * inch, "mid" : vector(2.262499, -0.102842) * inch, "end" : vector(2.223456, 0.430954) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.223456, 0.430954) * inch, "mid" : vector(2.21647, 0.456887) * inch, "end" : vector(2.205851, 0.481557) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.205851, 0.481557) * inch, "mid" : vector(2.096084, 0.573997) * inch, "end" : vector(1.953102, 0.561746) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.452481, 0.302277) * inch, "end" : vector(1.953102, 0.561746) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.452481, 0.302277) * inch, "mid" : vector(1.366644, 0.210186) * inch, "end" : vector(1.358399, 0.084565) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319292, -0.131906) * inch, "mid" : vector(1.363934, -0.028203) * inch, "end" : vector(1.358399, 0.084565) * inch },
    ] as SketchDataArray,
    "P49" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.320466, 0.370971) * inch, "end" : vector(1.893501, 0.738118) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320466, 0.370971) * inch, "mid" : vector(1.250883, 0.290593) * inch, "end" : vector(1.236189, 0.185301) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248015, -0.070412) * inch, "mid" : vector(1.248665, 0.057748) * inch, "end" : vector(1.236189, 0.185301) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248015, -0.070412) * inch, "mid" : vector(1.272364, -0.173899) * inch, "end" : vector(1.349069, -0.247512) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.349069, -0.247512) * inch, "end" : vector(1.953545, -0.560202) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.953545, -0.560202) * inch, "mid" : vector(1.999584, -0.576824) * inch, "end" : vector(2.048356, -0.580964) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.048356, -0.580964) * inch, "mid" : vector(2.162364, -0.535468) * inch, "end" : vector(2.223796, -0.429196) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.223796, -0.429196) * inch, "mid" : vector(2.262417, 0.104631) * inch, "end" : vector(2.17469, 0.632615) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.17469, 0.632615) * inch, "mid" : vector(2.06052, 0.755793) * inch, "end" : vector(1.893501, 0.738118) * inch },
    ] as SketchDataArray,
    "P50" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.369298, 0.400972) * inch, "end" : vector(1.894084, 0.736621) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.369298, 0.400972) * inch, "mid" : vector(1.285981, 0.277276) * inch, "end" : vector(1.319292, 0.131906) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.358399, -0.084565) * inch, "mid" : vector(1.363934, 0.028203) * inch, "end" : vector(1.319292, 0.131906) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.358399, -0.084565) * inch, "mid" : vector(1.366644, -0.210186) * inch, "end" : vector(1.452481, -0.302277) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.452481, -0.302277) * inch, "end" : vector(1.953102, -0.561746) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.953102, -0.561746) * inch, "mid" : vector(2.096084, -0.573997) * inch, "end" : vector(2.205851, -0.481557) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.205851, -0.481557) * inch, "mid" : vector(2.21647, -0.456887) * inch, "end" : vector(2.223456, -0.430954) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.223456, -0.430954) * inch, "mid" : vector(2.262499, 0.102842) * inch, "end" : vector(2.17519, 0.630896) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.17519, 0.630896) * inch, "mid" : vector(2.061117, 0.754163) * inch, "end" : vector(1.894084, 0.736621) * inch },
    ] as SketchDataArray,
    "P51" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.236189, -0.185301) * inch, "mid" : vector(1.248665, -0.057748) * inch, "end" : vector(1.248015, 0.070412) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.236189, -0.185301) * inch, "mid" : vector(1.250883, -0.290593) * inch, "end" : vector(1.320466, -0.370971) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.320466, -0.370971) * inch, "end" : vector(1.893501, -0.738118) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.893501, -0.738118) * inch, "mid" : vector(2.06052, -0.755793) * inch, "end" : vector(2.17469, -0.632615) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.17469, -0.632615) * inch, "mid" : vector(2.262417, -0.104631) * inch, "end" : vector(2.223796, 0.429196) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.223796, 0.429196) * inch, "mid" : vector(2.162364, 0.535468) * inch, "end" : vector(2.048356, 0.580964) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.048356, 0.580964) * inch, "mid" : vector(1.999584, 0.576824) * inch, "end" : vector(1.953545, 0.560202) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.349069, 0.247512) * inch, "end" : vector(1.953545, 0.560202) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.349069, 0.247512) * inch, "mid" : vector(1.272364, 0.173899) * inch, "end" : vector(1.248015, 0.070412) * inch },
    ] as SketchDataArray,
    "P52" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.399795, -0.276277) * inch, "mid" : vector(1.305698, -0.16057) * inch, "end" : vector(1.325808, -0.012794) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.399795, -0.276277) * inch, "end" : vector(2.281645, -0.734281) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.281645, -0.734281) * inch, "mid" : vector(2.376422, -0.755199) * inch, "end" : vector(2.468959, -0.725926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.468959, -0.725926) * inch, "mid" : vector(2.520778, -0.676675) * inch, "end" : vector(2.550397, -0.611609) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.485811, 0.83626) * inch, "mid" : vector(2.620101, 0.116875) * inch, "end" : vector(2.550397, -0.611609) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.485811, 0.83626) * inch, "mid" : vector(2.370459, 0.9533) * inch, "end" : vector(2.207205, 0.934515) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.419433, 0.431603) * inch, "end" : vector(2.207205, 0.934515) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.419433, 0.431603) * inch, "mid" : vector(1.342221, 0.33217) * inch, "end" : vector(1.3453, 0.206316) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3453, 0.206316) * inch, "mid" : vector(1.360948, 0.094502) * inch, "end" : vector(1.325808, -0.012794) * inch },
    ] as SketchDataArray,
    "P53" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.383655, 0.348213) * inch, "end" : vector(2.24067, 0.851158) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.383655, 0.348213) * inch, "mid" : vector(1.29566, 0.227801) * inch, "end" : vector(1.323377, 0.081261) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323377, 0.081261) * inch, "mid" : vector(1.364013, -0.024076) * inch, "end" : vector(1.354161, -0.136549) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354161, -0.136549) * inch, "mid" : vector(1.357587, -0.262394) * inch, "end" : vector(1.439832, -0.357706) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439832, -0.357706) * inch, "end" : vector(2.252531, -0.819256) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.252531, -0.819256) * inch, "mid" : vector(2.416537, -0.829583) * inch, "end" : vector(2.525689, -0.70674) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.515399, 0.742532) * inch, "mid" : vector(2.62264, 0.018621) * inch, "end" : vector(2.525689, -0.70674) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.515399, 0.742532) * inch, "mid" : vector(2.404513, 0.863813) * inch, "end" : vector(2.24067, 0.851158) * inch },
    ] as SketchDataArray,
    "P54" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.399795, 0.276277) * inch, "end" : vector(2.281645, 0.734281) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.399795, 0.276277) * inch, "mid" : vector(1.305698, 0.16057) * inch, "end" : vector(1.325808, 0.012794) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3453, -0.206316) * inch, "mid" : vector(1.360948, -0.094502) * inch, "end" : vector(1.325808, 0.012794) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3453, -0.206316) * inch, "mid" : vector(1.342221, -0.33217) * inch, "end" : vector(1.419433, -0.431603) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.419433, -0.431603) * inch, "end" : vector(2.207205, -0.934515) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.207205, -0.934515) * inch, "mid" : vector(2.370459, -0.9533) * inch, "end" : vector(2.485811, -0.83626) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.485811, -0.83626) * inch, "mid" : vector(2.620101, -0.116875) * inch, "end" : vector(2.550397, 0.611609) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.550397, 0.611609) * inch, "mid" : vector(2.520778, 0.676675) * inch, "end" : vector(2.468959, 0.725926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.468959, 0.725926) * inch, "mid" : vector(2.376422, 0.755199) * inch, "end" : vector(2.281645, 0.734281) * inch },
    ] as SketchDataArray,
    "P55" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.25, 0) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.242691, -0.13758) * inch, "end" : vector(1.242444, -0.147192) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.242444, -0.147192) * inch, "mid" : vector(1.267565, -0.240942) * inch, "end" : vector(1.336194, -0.309572) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, -0.309572) * inch, "end" : vector(2.246657, -0.835228) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.246657, -0.835228) * inch, "mid" : vector(2.410586, -0.846719) * inch, "end" : vector(2.520608, -0.724654) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.520608, -0.724654) * inch, "mid" : vector(2.622706, 0) * inch, "end" : vector(2.520608, 0.724654) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.520608, 0.724654) * inch, "mid" : vector(2.410586, 0.846719) * inch, "end" : vector(2.246657, 0.835228) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, 0.309572) * inch, "end" : vector(2.246657, 0.835228) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.336194, 0.309572) * inch, "mid" : vector(1.267565, 0.240942) * inch, "end" : vector(1.242444, 0.147192) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.242444, 0.147192) * inch, "mid" : vector(1.242691, 0.13758) * inch, "end" : vector(1.24343, 0.127993) * inch },
    ] as SketchDataArray,
    "P56" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.383655, -0.348213) * inch, "mid" : vector(1.29566, -0.227801) * inch, "end" : vector(1.323377, -0.081261) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.383655, -0.348213) * inch, "end" : vector(2.24067, -0.851158) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.24067, -0.851158) * inch, "mid" : vector(2.404513, -0.863813) * inch, "end" : vector(2.515399, -0.742532) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.515399, -0.742532) * inch, "mid" : vector(2.62264, -0.018621) * inch, "end" : vector(2.525689, 0.70674) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.525689, 0.70674) * inch, "mid" : vector(2.416537, 0.829583) * inch, "end" : vector(2.252531, 0.819256) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439832, 0.357706) * inch, "end" : vector(2.252531, 0.819256) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.439832, 0.357706) * inch, "mid" : vector(1.357587, 0.262394) * inch, "end" : vector(1.354161, 0.136549) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323377, -0.081261) * inch, "mid" : vector(1.364013, 0.024076) * inch, "end" : vector(1.354161, 0.136549) * inch },
    ] as SketchDataArray,
    "P57" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, 0.309572) * inch, "end" : vector(2.246657, 0.835228) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.336194, 0.309572) * inch, "mid" : vector(1.262972, 0.232495) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.25, 0) * inch, "mid" : vector(1.248356, 0.064081) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.248356, -0.064081) * inch, "end" : vector(1.25, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.262972, -0.232495) * inch, "end" : vector(1.336194, -0.309572) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, -0.309572) * inch, "end" : vector(2.246657, -0.835228) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.246657, -0.835228) * inch, "mid" : vector(2.410586, -0.846719) * inch, "end" : vector(2.520608, -0.724654) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.520608, -0.724654) * inch, "mid" : vector(2.597056, -0.365906) * inch, "end" : vector(2.622706, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.622706, 0) * inch, "mid" : vector(2.597056, 0.365906) * inch, "end" : vector(2.520608, 0.724654) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.520608, 0.724654) * inch, "mid" : vector(2.410586, 0.846719) * inch, "end" : vector(2.246657, 0.835228) * inch },
    ] as SketchDataArray,
    "P58" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.389501, -0.324102) * inch, "mid" : vector(1.350364, -0.294706) * inch, "end" : vector(1.320168, -0.256182) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.389501, -0.324102) * inch, "end" : vector(2.575149, -0.992466) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.575149, -0.992466) * inch, "mid" : vector(2.736431, -1.003391) * inch, "end" : vector(2.846271, -0.88479) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.827463, 0.943167) * inch, "mid" : vector(2.980465, 0.030666) * inch, "end" : vector(2.846271, -0.88479) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.827463, 0.943167) * inch, "mid" : vector(2.715205, 1.059483) * inch, "end" : vector(2.554182, 1.045243) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.433395, 0.382688) * inch, "end" : vector(2.554182, 1.045243) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.433395, 0.382688) * inch, "mid" : vector(1.35282, 0.28596) * inch, "end" : vector(1.351582, 0.160075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351582, 0.160075) * inch, "mid" : vector(1.363388, 0.04779) * inch, "end" : vector(1.32459, -0.058238) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320168, -0.256182) * inch, "mid" : vector(1.294122, -0.156579) * inch, "end" : vector(1.32459, -0.058238) * inch },
    ] as SketchDataArray,
    "P59" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.389501, 0.324102) * inch, "end" : vector(2.575149, 0.992466) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.389501, 0.324102) * inch, "mid" : vector(1.350364, 0.294706) * inch, "end" : vector(1.320168, 0.256182) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320168, 0.256182) * inch, "mid" : vector(1.294122, 0.156579) * inch, "end" : vector(1.32459, 0.058238) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.32459, 0.058238) * inch, "mid" : vector(1.363388, -0.04779) * inch, "end" : vector(1.351582, -0.160075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351582, -0.160075) * inch, "mid" : vector(1.35282, -0.28596) * inch, "end" : vector(1.433395, -0.382688) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.433395, -0.382688) * inch, "end" : vector(2.554182, -1.045243) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.554182, -1.045243) * inch, "mid" : vector(2.715205, -1.059483) * inch, "end" : vector(2.827463, -0.943167) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.846271, 0.88479) * inch, "mid" : vector(2.980465, -0.030666) * inch, "end" : vector(2.827463, -0.943167) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.846271, 0.88479) * inch, "mid" : vector(2.736431, 1.003391) * inch, "end" : vector(2.575149, 0.992466) * inch },
    ] as SketchDataArray,
    "P60" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.049, 0.08487) * inch, "mid" : vector(2.91513, 0.049) * inch, "end" : vector(2.951, -0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.951, -0.08487) * inch, "mid" : vector(3.08487, -0.049) * inch, "end" : vector(3.049, 0.08487) * inch },
    ] as SketchDataArray,
    "P61" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.098, 0) * inch, "mid" : vector(3, 0.098) * inch, "end" : vector(2.902, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.902, 0) * inch, "mid" : vector(3, -0.098) * inch, "end" : vector(3.098, 0) * inch },
    ] as SketchDataArray,
    "P62" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.049, -0.08487) * inch, "mid" : vector(3.08487, 0.049) * inch, "end" : vector(2.951, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.951, 0.08487) * inch, "mid" : vector(2.91513, -0.049) * inch, "end" : vector(3.049, -0.08487) * inch },
    ] as SketchDataArray,
    "P63" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.363936, -0.418847) * inch, "mid" : vector(1.282244, -0.294072) * inch, "end" : vector(1.317454, -0.14915) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.363936, -0.418847) * inch, "end" : vector(2.500838, -1.167129) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.500838, -1.167129) * inch, "mid" : vector(2.660987, -1.189114) * inch, "end" : vector(2.778721, -1.078344) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.778721, -1.078344) * inch, "mid" : vector(2.975524, -0.174277) * inch, "end" : vector(2.885607, 0.746582) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.885607, 0.746582) * inch, "mid" : vector(2.879622, 0.765517) * inch, "end" : vector(2.871668, 0.783713) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.871668, 0.783713) * inch, "mid" : vector(2.763119, 0.877581) * inch, "end" : vector(2.619989, 0.867201) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.45631, 0.283254) * inch, "end" : vector(2.619989, 0.867201) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.45631, 0.283254) * inch, "mid" : vector(1.369276, 0.192294) * inch, "end" : vector(1.359388, 0.066791) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.317454, -0.14915) * inch, "mid" : vector(1.363448, -0.046039) * inch, "end" : vector(1.359388, 0.066791) * inch },
    ] as SketchDataArray,
    "P64" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.315433, 0.388442) * inch, "end" : vector(2.499708, 1.169547) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.315433, 0.388442) * inch, "mid" : vector(1.246921, 0.307149) * inch, "end" : vector(1.233624, 0.201671) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248839, -0.053863) * inch, "mid" : vector(1.24779, 0.074294) * inch, "end" : vector(1.233624, 0.201671) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248839, -0.053863) * inch, "mid" : vector(1.274558, -0.157018) * inch, "end" : vector(1.352232, -0.229608) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.352232, -0.229608) * inch, "end" : vector(2.620826, -0.864667) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.620826, -0.864667) * inch, "mid" : vector(2.667081, -0.880678) * inch, "end" : vector(2.715903, -0.884171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.715903, -0.884171) * inch, "mid" : vector(2.82397, -0.841727) * inch, "end" : vector(2.886328, -0.743792) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.886328, -0.743792) * inch, "mid" : vector(2.975354, 0.177154) * inch, "end" : vector(2.777677, 1.08103) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.777677, 1.08103) * inch, "mid" : vector(2.659836, 1.191686) * inch, "end" : vector(2.499708, 1.169547) * inch },
    ] as SketchDataArray,
    "P65" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.233624, -0.201671) * inch, "mid" : vector(1.24779, -0.074294) * inch, "end" : vector(1.248839, 0.053863) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.233624, -0.201671) * inch, "mid" : vector(1.246921, -0.307149) * inch, "end" : vector(1.315433, -0.388442) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.315433, -0.388442) * inch, "end" : vector(2.499708, -1.169547) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.499708, -1.169547) * inch, "mid" : vector(2.659836, -1.191686) * inch, "end" : vector(2.777677, -1.08103) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.777677, -1.08103) * inch, "mid" : vector(2.975354, -0.177154) * inch, "end" : vector(2.886328, 0.743792) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.886328, 0.743792) * inch, "mid" : vector(2.82397, 0.841727) * inch, "end" : vector(2.715903, 0.884171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.715903, 0.884171) * inch, "mid" : vector(2.667081, 0.880678) * inch, "end" : vector(2.620826, 0.864667) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.352232, 0.229608) * inch, "end" : vector(2.620826, 0.864667) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.352232, 0.229608) * inch, "mid" : vector(1.274558, 0.157018) * inch, "end" : vector(1.248839, 0.053863) * inch },
    ] as SketchDataArray,
    "P66" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.363936, 0.418847) * inch, "end" : vector(2.500838, 1.167129) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.363936, 0.418847) * inch, "mid" : vector(1.282244, 0.294072) * inch, "end" : vector(1.317454, 0.14915) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359388, -0.066791) * inch, "mid" : vector(1.363448, 0.046039) * inch, "end" : vector(1.317454, 0.14915) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359388, -0.066791) * inch, "mid" : vector(1.369276, -0.192294) * inch, "end" : vector(1.45631, -0.283254) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.45631, -0.283254) * inch, "end" : vector(2.619989, -0.867201) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.619989, -0.867201) * inch, "mid" : vector(2.763119, -0.877581) * inch, "end" : vector(2.871668, -0.783713) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.871668, -0.783713) * inch, "mid" : vector(2.879622, -0.765517) * inch, "end" : vector(2.885607, -0.746582) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.885607, -0.746582) * inch, "mid" : vector(2.975524, 0.174277) * inch, "end" : vector(2.778721, 1.078344) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.778721, 1.078344) * inch, "mid" : vector(2.660987, 1.189114) * inch, "end" : vector(2.500838, 1.167129) * inch },
    ] as SketchDataArray,
    "P67" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.951, -0.08487) * inch, "mid" : vector(2.91513, 0.049) * inch, "end" : vector(3.049, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.049, 0.08487) * inch, "mid" : vector(3.08487, -0.049) * inch, "end" : vector(2.951, -0.08487) * inch },
    ] as SketchDataArray,
    "P68" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.902, 0) * inch, "mid" : vector(3, 0.098) * inch, "end" : vector(3.098, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.098, 0) * inch, "mid" : vector(3, -0.098) * inch, "end" : vector(2.902, 0) * inch },
    ] as SketchDataArray,
    "P69" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.951, 0.08487) * inch, "mid" : vector(3.08487, 0.049) * inch, "end" : vector(3.049, -0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.049, -0.08487) * inch, "mid" : vector(2.91513, -0.049) * inch, "end" : vector(2.951, 0.08487) * inch },
    ] as SketchDataArray,
    "P70" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.384013, 0.346788) * inch, "end" : vector(2.873713, 1.218966) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.384013, 0.346788) * inch, "mid" : vector(1.295894, 0.226467) * inch, "end" : vector(1.32346, 0.079898) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.32346, 0.079898) * inch, "mid" : vector(1.363987, -0.025481) * inch, "end" : vector(1.35402, -0.137944) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.35402, -0.137944) * inch, "mid" : vector(1.357316, -0.263792) * inch, "end" : vector(1.439463, -0.359189) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439463, -0.359189) * inch, "end" : vector(2.888299, -1.183989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.888299, -1.183989) * inch, "mid" : vector(3.047401, -1.196415) * inch, "end" : vector(3.158446, -1.081799) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.14508, 1.120064) * inch, "mid" : vector(3.338511, 0.020266) * inch, "end" : vector(3.158446, -1.081799) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.14508, 1.120064) * inch, "mid" : vector(3.032652, 1.233323) * inch, "end" : vector(2.873713, 1.218966) * inch },
    ] as SketchDataArray,
    "P71" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.403042, -0.259284) * inch, "mid" : vector(1.307548, -0.144728) * inch, "end" : vector(1.325866, 0.003281) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.403042, -0.259284) * inch, "end" : vector(2.94452, -1.036294) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.94452, -1.036294) * inch, "mid" : vector(3.039543, -1.056061) * inch, "end" : vector(3.131719, -1.025668) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.131719, -1.025668) * inch, "mid" : vector(3.179876, -0.980072) * inch, "end" : vector(3.209148, -0.920563) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.084362, 1.277802) * inch, "mid" : vector(3.333207, 0.189203) * inch, "end" : vector(3.209148, -0.920563) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.084362, 1.277802) * inch, "mid" : vector(2.966346, 1.385226) * inch, "end" : vector(2.808337, 1.362844) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.414096, 0.448781) * inch, "end" : vector(2.808337, 1.362844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.414096, 0.448781) * inch, "mid" : vector(1.338095, 0.348419) * inch, "end" : vector(1.3427, 0.222612) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3427, 0.222612) * inch, "mid" : vector(1.359702, 0.110996) * inch, "end" : vector(1.325866, 0.003281) * inch },
    ] as SketchDataArray,
    "P72" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.384013, -0.346788) * inch, "mid" : vector(1.295894, -0.226467) * inch, "end" : vector(1.32346, -0.079898) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.384013, -0.346788) * inch, "end" : vector(2.873713, -1.218966) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.873713, -1.218966) * inch, "mid" : vector(3.032652, -1.233323) * inch, "end" : vector(3.14508, -1.120064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.14508, -1.120064) * inch, "mid" : vector(3.338511, -0.020266) * inch, "end" : vector(3.158446, 1.081799) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.158446, 1.081799) * inch, "mid" : vector(3.047401, 1.196415) * inch, "end" : vector(2.888299, 1.183989) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439463, 0.359189) * inch, "end" : vector(2.888299, 1.183989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.439463, 0.359189) * inch, "mid" : vector(1.357316, 0.263792) * inch, "end" : vector(1.35402, 0.137944) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.32346, -0.079898) * inch, "mid" : vector(1.363987, 0.025481) * inch, "end" : vector(1.35402, 0.137944) * inch },
    ] as SketchDataArray,
    "P73" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.25, 0) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.242691, -0.13758) * inch, "end" : vector(1.242444, -0.147192) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.242444, -0.147192) * inch, "mid" : vector(1.267565, -0.240942) * inch, "end" : vector(1.336194, -0.309572) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, -0.309572) * inch, "end" : vector(2.881059, -1.2015) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.881059, -1.2015) * inch, "mid" : vector(3.040082, -1.214892) * inch, "end" : vector(3.151821, -1.100952) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.151821, -1.100952) * inch, "mid" : vector(3.338573, 0) * inch, "end" : vector(3.151821, 1.100952) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.151821, 1.100952) * inch, "mid" : vector(3.040082, 1.214892) * inch, "end" : vector(2.881059, 1.2015) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, 0.309572) * inch, "end" : vector(2.881059, 1.2015) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.336194, 0.309572) * inch, "mid" : vector(1.267565, 0.240942) * inch, "end" : vector(1.242444, 0.147192) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.242444, 0.147192) * inch, "mid" : vector(1.242691, 0.13758) * inch, "end" : vector(1.24343, 0.127993) * inch },
    ] as SketchDataArray,
    "P74" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.08487, 0.049) * inch, "mid" : vector(2.951, 0.08487) * inch, "end" : vector(2.91513, -0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.91513, -0.049) * inch, "mid" : vector(3.049, -0.08487) * inch, "end" : vector(3.08487, 0.049) * inch },
    ] as SketchDataArray,
    "P75" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.403042, 0.259284) * inch, "end" : vector(2.94452, 1.036294) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.403042, 0.259284) * inch, "mid" : vector(1.307548, 0.144728) * inch, "end" : vector(1.325866, -0.003281) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3427, -0.222612) * inch, "mid" : vector(1.359702, -0.110996) * inch, "end" : vector(1.325866, -0.003281) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3427, -0.222612) * inch, "mid" : vector(1.338095, -0.348419) * inch, "end" : vector(1.414096, -0.448781) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.414096, -0.448781) * inch, "end" : vector(2.808337, -1.362844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.808337, -1.362844) * inch, "mid" : vector(2.966346, -1.385226) * inch, "end" : vector(3.084362, -1.277802) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.084362, -1.277802) * inch, "mid" : vector(3.333207, -0.189203) * inch, "end" : vector(3.209148, 0.920563) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.209148, 0.920563) * inch, "mid" : vector(3.179876, 0.980072) * inch, "end" : vector(3.131719, 1.025668) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.131719, 1.025668) * inch, "mid" : vector(3.039543, 1.056061) * inch, "end" : vector(2.94452, 1.036294) * inch },
    ] as SketchDataArray,
    "P76" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.91513, 0.049) * inch, "mid" : vector(2.951, -0.08487) * inch, "end" : vector(3.08487, -0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.08487, -0.049) * inch, "mid" : vector(3.049, 0.08487) * inch, "end" : vector(2.91513, 0.049) * inch },
    ] as SketchDataArray,
    "P77" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3, 0.098) * inch, "mid" : vector(2.902, 0) * inch, "end" : vector(3, -0.098) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3, -0.098) * inch, "mid" : vector(3.098, 0) * inch, "end" : vector(3, 0.098) * inch },
    ] as SketchDataArray,
    "P78" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, 0.309572) * inch, "end" : vector(2.881059, 1.2015) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.336194, 0.309572) * inch, "mid" : vector(1.262972, 0.232495) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.25, 0) * inch, "mid" : vector(1.248356, 0.064081) * inch, "end" : vector(1.24343, 0.127993) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.248356, -0.064081) * inch, "end" : vector(1.25, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.24343, -0.127993) * inch, "mid" : vector(1.262972, -0.232495) * inch, "end" : vector(1.336194, -0.309572) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.336194, -0.309572) * inch, "end" : vector(2.881059, -1.2015) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.881059, -1.2015) * inch, "mid" : vector(3.040082, -1.214892) * inch, "end" : vector(3.151821, -1.100952) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.151821, -1.100952) * inch, "mid" : vector(3.291554, -0.558339) * inch, "end" : vector(3.338573, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.338573, 0) * inch, "mid" : vector(3.291554, 0.558339) * inch, "end" : vector(3.151821, 1.100952) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.151821, 1.100952) * inch, "mid" : vector(3.040082, 1.214892) * inch, "end" : vector(2.881059, 1.2015) * inch },
    ] as SketchDataArray,
    "P79" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.08487, -0.049) * inch, "mid" : vector(2.951, -0.08487) * inch, "end" : vector(2.91513, 0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.91513, 0.049) * inch, "mid" : vector(3.049, 0.08487) * inch, "end" : vector(3.08487, -0.049) * inch },
    ] as SketchDataArray,
    "P80" : [
        { "operation" : SketchOperation.ARC, "start" : vector(2.91513, -0.049) * inch, "mid" : vector(2.951, 0.08487) * inch, "end" : vector(3.08487, 0.049) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.08487, 0.049) * inch, "mid" : vector(3.049, -0.08487) * inch, "end" : vector(2.91513, -0.049) * inch },
    ] as SketchDataArray,
    "P81" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3, -0.098) * inch, "mid" : vector(2.902, 0) * inch, "end" : vector(3, 0.098) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3, 0.098) * inch, "mid" : vector(3.098, 0) * inch, "end" : vector(3, -0.098) * inch },
    ] as SketchDataArray,
    "P82" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.231715, -0.213021) * inch, "mid" : vector(1.247053, -0.085781) * inch, "end" : vector(1.249282, 0.042361) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.231715, -0.213021) * inch, "mid" : vector(1.24404, -0.318618) * inch, "end" : vector(1.3118, -0.400538) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.3118, -0.400538) * inch, "end" : vector(3.093563, -1.599414) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.093563, -1.599414) * inch, "mid" : vector(3.249552, -1.624191) * inch, "end" : vector(3.369128, -1.521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.369128, -1.521) * inch, "mid" : vector(3.687833, -0.253675) * inch, "end" : vector(3.545659, 1.045353) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.545659, 1.045353) * inch, "mid" : vector(3.483184, 1.13855) * inch, "end" : vector(3.37868, 1.179388) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.37868, 1.179388) * inch, "mid" : vector(3.329827, 1.176344) * inch, "end" : vector(3.283427, 1.16076) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.354289, 0.217146) * inch, "end" : vector(3.283427, 1.16076) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354289, 0.217146) * inch, "mid" : vector(1.275949, 0.145275) * inch, "end" : vector(1.249282, 0.042361) * inch },
    ] as SketchDataArray,
    "P83" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.354289, -0.217146) * inch, "end" : vector(3.283427, -1.16076) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.283427, -1.16076) * inch, "mid" : vector(3.329827, -1.176344) * inch, "end" : vector(3.37868, -1.179388) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.37868, -1.179388) * inch, "mid" : vector(3.483184, -1.13855) * inch, "end" : vector(3.545659, -1.045353) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.545659, -1.045353) * inch, "mid" : vector(3.687833, 0.253675) * inch, "end" : vector(3.369128, 1.521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.369128, 1.521) * inch, "mid" : vector(3.249552, 1.624191) * inch, "end" : vector(3.093563, 1.599414) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.3118, 0.400538) * inch, "end" : vector(3.093563, 1.599414) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3118, 0.400538) * inch, "mid" : vector(1.24404, 0.318618) * inch, "end" : vector(1.231715, 0.213021) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.249282, -0.042361) * inch, "mid" : vector(1.247053, 0.085781) * inch, "end" : vector(1.231715, 0.213021) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.249282, -0.042361) * inch, "mid" : vector(1.275949, -0.145275) * inch, "end" : vector(1.354289, -0.217146) * inch },
    ] as SketchDataArray,
    "P84" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.316032, -0.161213) * inch, "mid" : vector(1.362969, -0.058528) * inch, "end" : vector(1.359943, 0.054335) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.316032, -0.161213) * inch, "mid" : vector(1.279496, -0.305807) * inch, "end" : vector(1.360042, -0.431324) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.360042, -0.431324) * inch, "end" : vector(3.095183, -1.596276) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.095183, -1.596276) * inch, "mid" : vector(3.251198, -1.620895) * inch, "end" : vector(3.370668, -1.517583) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.370668, -1.517583) * inch, "mid" : vector(3.688088, -0.249935) * inch, "end" : vector(3.544597, 1.048948) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.544597, 1.048948) * inch, "mid" : vector(3.539492, 1.063864) * inch, "end" : vector(3.533151, 1.078299) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.533151, 1.078299) * inch, "mid" : vector(3.425468, 1.173158) * inch, "end" : vector(3.282248, 1.164089) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.458844, 0.269901) * inch, "end" : vector(3.282248, 1.164089) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.458844, 0.269901) * inch, "mid" : vector(1.37098, 0.179742) * inch, "end" : vector(1.359943, 0.054335) * inch },
    ] as SketchDataArray,
    "P85" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.316032, 0.161213) * inch, "mid" : vector(1.279496, 0.305807) * inch, "end" : vector(1.360042, 0.431324) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359943, -0.054335) * inch, "mid" : vector(1.362969, 0.058528) * inch, "end" : vector(1.316032, 0.161213) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359943, -0.054335) * inch, "mid" : vector(1.37098, -0.179742) * inch, "end" : vector(1.458844, -0.269901) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.458844, -0.269901) * inch, "end" : vector(3.282248, -1.164089) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.282248, -1.164089) * inch, "mid" : vector(3.425468, -1.173158) * inch, "end" : vector(3.533151, -1.078299) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.533151, -1.078299) * inch, "mid" : vector(3.539492, -1.063864) * inch, "end" : vector(3.544597, -1.048948) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.544597, -1.048948) * inch, "mid" : vector(3.688088, 0.249935) * inch, "end" : vector(3.370668, 1.517583) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.370668, 1.517583) * inch, "mid" : vector(3.251198, 1.620895) * inch, "end" : vector(3.095183, 1.596276) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.360042, 0.431324) * inch, "end" : vector(3.095183, 1.596276) * inch },
    ] as SketchDataArray,
    "P86" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.324514, 0.059942) * inch, "mid" : vector(1.293919, 0.158243) * inch, "end" : vector(1.319838, 0.25788) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324514, 0.059942) * inch, "mid" : vector(1.363448, -0.046036) * inch, "end" : vector(1.351787, -0.158336) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351787, -0.158336) * inch, "mid" : vector(1.353186, -0.28422) * inch, "end" : vector(1.433886, -0.380844) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.433886, -0.380844) * inch, "end" : vector(3.183447, -1.412064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.183447, -1.412064) * inch, "mid" : vector(3.340636, -1.427494) * inch, "end" : vector(3.453844, -1.317355) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.477002, 1.254959) * inch, "mid" : vector(3.696397, -0.033277) * inch, "end" : vector(3.453844, -1.317355) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.477002, 1.254959) * inch, "mid" : vector(3.365795, 1.367118) * inch, "end" : vector(3.208353, 1.354521) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.389083, 0.325889) * inch, "end" : vector(3.208353, 1.354521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319838, 0.25788) * inch, "mid" : vector(1.349983, 0.296443) * inch, "end" : vector(1.389083, 0.325889) * inch },
    ] as SketchDataArray,
    "P87" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.433886, 0.380844) * inch, "end" : vector(3.183447, 1.412064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.433886, 0.380844) * inch, "mid" : vector(1.353186, 0.28422) * inch, "end" : vector(1.351787, 0.158336) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351787, 0.158336) * inch, "mid" : vector(1.363448, 0.046036) * inch, "end" : vector(1.324514, -0.059942) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324514, -0.059942) * inch, "mid" : vector(1.293919, -0.158243) * inch, "end" : vector(1.319838, -0.25788) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319838, -0.25788) * inch, "mid" : vector(1.349983, -0.296443) * inch, "end" : vector(1.389083, -0.325889) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.389083, -0.325889) * inch, "end" : vector(3.208353, -1.354521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.208353, -1.354521) * inch, "mid" : vector(3.365795, -1.367118) * inch, "end" : vector(3.477002, -1.254959) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.453844, 1.317355) * inch, "mid" : vector(3.696397, 0.033277) * inch, "end" : vector(3.477002, -1.254959) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.453844, 1.317355) * inch, "mid" : vector(3.340636, 1.427494) * inch, "end" : vector(3.183447, 1.412064) * inch },
    ] as SketchDataArray,
    "P88" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.951, -0.08487) * inch, "mid" : vector(3.91513, 0.049) * inch, "end" : vector(4.049, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.049, 0.08487) * inch, "mid" : vector(4.08487, -0.049) * inch, "end" : vector(3.951, -0.08487) * inch },
    ] as SketchDataArray,
    "P89" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.230237, -0.221398) * inch, "mid" : vector(1.246441, -0.094265) * inch, "end" : vector(1.249541, 0.033859) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.230237, -0.221398) * inch, "mid" : vector(1.241843, -0.327076) * inch, "end" : vector(1.309044, -0.409456) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.309044, -0.409456) * inch, "end" : vector(3.680927, -2.028956) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.680927, -2.028956) * inch, "mid" : vector(3.834146, -2.055494) * inch, "end" : vector(3.954701, -1.957278) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.954701, -1.957278) * inch, "mid" : vector(4.399985, -0.33276) * inch, "end" : vector(4.204084, 1.34025) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.204084, 1.34025) * inch, "mid" : vector(4.141706, 1.430401) * inch, "end" : vector(4.039582, 1.470265) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.039582, 1.470265) * inch, "mid" : vector(3.99071, 1.467554) * inch, "end" : vector(3.944205, 1.452286) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.355735, 0.207925) * inch, "end" : vector(3.944205, 1.452286) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.355735, 0.207925) * inch, "mid" : vector(1.276909, 0.136589) * inch, "end" : vector(1.249541, 0.033859) * inch },
    ] as SketchDataArray,
    "P90" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.902, 0) * inch, "mid" : vector(4, 0.098) * inch, "end" : vector(4.098, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.098, 0) * inch, "mid" : vector(4, -0.098) * inch, "end" : vector(3.902, 0) * inch },
    ] as SketchDataArray,
    "P91" : [
        { "operation" : SketchOperation.ARC, "start" : vector(3.951, 0.08487) * inch, "mid" : vector(4.08487, 0.049) * inch, "end" : vector(4.049, -0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.049, -0.08487) * inch, "mid" : vector(3.91513, -0.049) * inch, "end" : vector(3.951, 0.08487) * inch },
    ] as SketchDataArray,
    "P92" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.355735, -0.207925) * inch, "end" : vector(3.944205, -1.452286) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.944205, -1.452286) * inch, "mid" : vector(3.99071, -1.467554) * inch, "end" : vector(4.039582, -1.470265) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.039582, -1.470265) * inch, "mid" : vector(4.141706, -1.430401) * inch, "end" : vector(4.204084, -1.34025) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.204084, -1.34025) * inch, "mid" : vector(4.399985, 0.33276) * inch, "end" : vector(3.954701, 1.957278) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.954701, 1.957278) * inch, "mid" : vector(3.834146, 2.055494) * inch, "end" : vector(3.680927, 2.028956) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.309044, 0.409456) * inch, "end" : vector(3.680927, 2.028956) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.309044, 0.409456) * inch, "mid" : vector(1.241843, 0.327076) * inch, "end" : vector(1.230237, 0.221398) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.249541, -0.033859) * inch, "mid" : vector(1.246441, 0.094265) * inch, "end" : vector(1.230237, 0.221398) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.249541, -0.033859) * inch, "mid" : vector(1.276909, -0.136589) * inch, "end" : vector(1.355735, -0.207925) * inch },
    ] as SketchDataArray,
    "P93" : [
        { "operation" : SketchOperation.ARC, "start" : vector(4.049, -0.08487) * inch, "mid" : vector(4.08487, 0.049) * inch, "end" : vector(3.951, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.951, 0.08487) * inch, "mid" : vector(3.91513, -0.049) * inch, "end" : vector(4.049, -0.08487) * inch },
    ] as SketchDataArray,
    "P94" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.314904, -0.170169) * inch, "mid" : vector(1.362539, -0.067807) * inch, "end" : vector(1.360282, 0.045075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.314904, -0.170169) * inch, "mid" : vector(1.277385, -0.314511) * inch, "end" : vector(1.357074, -0.440574) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.357074, -0.440574) * inch, "end" : vector(3.682976, -2.025235) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.682976, -2.025235) * inch, "mid" : vector(3.836221, -2.051619) * inch, "end" : vector(3.956677, -1.95328) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.956677, -1.95328) * inch, "mid" : vector(4.400319, -0.328313) * inch, "end" : vector(4.202728, 1.344497) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.202728, 1.344497) * inch, "mid" : vector(4.198312, 1.356805) * inch, "end" : vector(4.193049, 1.368775) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.193049, 1.368775) * inch, "mid" : vector(4.086013, 1.464365) * inch, "end" : vector(3.942735, 1.456272) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.460647, 0.259962) * inch, "end" : vector(3.942735, 1.456272) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.460647, 0.259962) * inch, "mid" : vector(1.372172, 0.170403) * inch, "end" : vector(1.360282, 0.045075) * inch },
    ] as SketchDataArray,
    "P95" : [
        { "operation" : SketchOperation.ARC, "start" : vector(4.098, 0) * inch, "mid" : vector(4, 0.098) * inch, "end" : vector(3.902, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.902, 0) * inch, "mid" : vector(4, -0.098) * inch, "end" : vector(4.098, 0) * inch },
    ] as SketchDataArray,
    "P96" : [
        { "operation" : SketchOperation.ARC, "start" : vector(4.049, 0.08487) * inch, "mid" : vector(3.91513, 0.049) * inch, "end" : vector(3.951, -0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.951, -0.08487) * inch, "mid" : vector(4.08487, -0.049) * inch, "end" : vector(4.049, 0.08487) * inch },
    ] as SketchDataArray,
    "P97" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.314904, 0.170169) * inch, "mid" : vector(1.277385, 0.314511) * inch, "end" : vector(1.357074, 0.440574) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.360282, -0.045075) * inch, "mid" : vector(1.362539, 0.067807) * inch, "end" : vector(1.314904, 0.170169) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.360282, -0.045075) * inch, "mid" : vector(1.372172, -0.170403) * inch, "end" : vector(1.460647, -0.259962) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.460647, -0.259962) * inch, "end" : vector(3.942735, -1.456272) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.942735, -1.456272) * inch, "mid" : vector(4.086013, -1.464365) * inch, "end" : vector(4.193049, -1.368775) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.193049, -1.368775) * inch, "mid" : vector(4.198312, -1.356805) * inch, "end" : vector(4.202728, -1.344497) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.202728, -1.344497) * inch, "mid" : vector(4.400319, 0.328313) * inch, "end" : vector(3.956677, 1.95328) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.956677, 1.95328) * inch, "mid" : vector(3.836221, 2.051619) * inch, "end" : vector(3.682976, 2.025235) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.357074, 0.440574) * inch, "end" : vector(3.682976, 2.025235) * inch },
    ] as SketchDataArray,
    "P98" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.324454, 0.061262) * inch, "mid" : vector(1.293761, 0.159533) * inch, "end" : vector(1.31958, 0.259195) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324454, 0.061262) * inch, "mid" : vector(1.363494, -0.044677) * inch, "end" : vector(1.351944, -0.156989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351944, -0.156989) * inch, "mid" : vector(1.353469, -0.282871) * inch, "end" : vector(1.434265, -0.379415) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.434265, -0.379415) * inch, "end" : vector(3.809356, -1.776145) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.809356, -1.776145) * inch, "mid" : vector(3.964015, -1.792293) * inch, "end" : vector(4.077674, -1.686171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.104148, 1.620667) * inch, "mid" : vector(4.412408, -0.035326) * inch, "end" : vector(4.077674, -1.686171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.104148, 1.620667) * inch, "mid" : vector(3.992203, 1.728595) * inch, "end" : vector(3.837306, 1.714926) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.388757, 0.327273) * inch, "end" : vector(3.837306, 1.714926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.31958, 0.259195) * inch, "mid" : vector(1.349687, 0.297788) * inch, "end" : vector(1.388757, 0.327273) * inch },
    ] as SketchDataArray,
    "P99" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.434265, 0.379415) * inch, "end" : vector(3.809356, 1.776145) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.434265, 0.379415) * inch, "mid" : vector(1.353469, 0.282871) * inch, "end" : vector(1.351944, 0.156989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351944, 0.156989) * inch, "mid" : vector(1.363494, 0.044677) * inch, "end" : vector(1.324454, -0.061262) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324454, -0.061262) * inch, "mid" : vector(1.293761, -0.159533) * inch, "end" : vector(1.31958, -0.259195) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.31958, -0.259195) * inch, "mid" : vector(1.349687, -0.297788) * inch, "end" : vector(1.388757, -0.327273) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.388757, -0.327273) * inch, "end" : vector(3.837306, -1.714926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.837306, -1.714926) * inch, "mid" : vector(3.992203, -1.728595) * inch, "end" : vector(4.104148, -1.620667) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.077674, 1.686171) * inch, "mid" : vector(4.412408, 0.035326) * inch, "end" : vector(4.104148, -1.620667) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.077674, 1.686171) * inch, "mid" : vector(3.964015, 1.792293) * inch, "end" : vector(3.809356, 1.776145) * inch },
    ] as SketchDataArray,
    "P100" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(0.902, 0) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(1.098, 0) * inch },
    ] as SketchDataArray,
    "P101" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.049, -0.08487) * inch, "mid" : vector(1.08487, 0.049) * inch, "end" : vector(0.951, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(0.951, 0.08487) * inch, "mid" : vector(0.91513, -0.049) * inch, "end" : vector(1.049, -0.08487) * inch },
    ] as SketchDataArray,
    "P102" : [
        { "operation" : SketchOperation.ARC, "start" : vector(0.951, -0.08487) * inch, "mid" : vector(1.08487, -0.049) * inch, "end" : vector(1.049, 0.08487) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.049, 0.08487) * inch, "mid" : vector(0.91513, 0.049) * inch, "end" : vector(0.951, -0.08487) * inch },
    ] as SketchDataArray,
    "P103" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.390521, 0.319696) * inch, "end" : vector(1.525999, 0.395502) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.390521, 0.319696) * inch, "mid" : vector(1.351291, 0.290424) * inch, "end" : vector(1.320974, 0.251996) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320974, 0.251996) * inch, "mid" : vector(1.294612, 0.152476) * inch, "end" : vector(1.324768, 0.05404) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324768, 0.05404) * inch, "mid" : vector(1.36323, -0.052111) * inch, "end" : vector(1.351068, -0.164358) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351068, -0.164358) * inch, "mid" : vector(1.351906, -0.290247) * inch, "end" : vector(1.432175, -0.387229) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432175, -0.387229) * inch, "end" : vector(1.514802, -0.436428) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.514802, -0.436428) * inch, "mid" : vector(1.689271, -0.445582) * inch, "end" : vector(1.795548, -0.306917) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.803158, 0.258481) * inch, "mid" : vector(1.821425, -0.024515) * inch, "end" : vector(1.795548, -0.306917) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.803158, 0.258481) * inch, "mid" : vector(1.700651, 0.399957) * inch, "end" : vector(1.525999, 0.395502) * inch },
    ] as SketchDataArray,
    "P104" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.432175, 0.387229) * inch, "end" : vector(1.514802, 0.436428) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.432175, 0.387229) * inch, "mid" : vector(1.351906, 0.290247) * inch, "end" : vector(1.351068, 0.164358) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351068, 0.164358) * inch, "mid" : vector(1.36323, 0.052111) * inch, "end" : vector(1.324768, -0.05404) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324768, -0.05404) * inch, "mid" : vector(1.294612, -0.152476) * inch, "end" : vector(1.320974, -0.251996) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320974, -0.251996) * inch, "mid" : vector(1.351291, -0.290424) * inch, "end" : vector(1.390521, -0.319696) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.390521, -0.319696) * inch, "end" : vector(1.525999, -0.395502) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.525999, -0.395502) * inch, "mid" : vector(1.700651, -0.399957) * inch, "end" : vector(1.803158, -0.258481) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.795548, 0.306917) * inch, "mid" : vector(1.821425, 0.024515) * inch, "end" : vector(1.803158, -0.258481) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.795548, 0.306917) * inch, "mid" : vector(1.689271, 0.445582) * inch, "end" : vector(1.514802, 0.436428) * inch },
    ] as SketchDataArray,
    "P105" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.373817, -0.385204) * inch, "mid" : vector(1.289083, -0.262474) * inch, "end" : vector(1.320721, -0.11673) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.373817, -0.385204) * inch, "end" : vector(1.505552, -0.467342) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.505552, -0.467342) * inch, "mid" : vector(1.679797, -0.480064) * inch, "end" : vector(1.78889, -0.343603) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.78889, -0.343603) * inch, "mid" : vector(1.820542, -0.06179) * inch, "end" : vector(1.808071, 0.221521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.808071, 0.221521) * inch, "mid" : vector(1.800764, 0.255165) * inch, "end" : vector(1.787429, 0.286907) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.787429, 0.286907) * inch, "mid" : vector(1.676606, 0.37808) * inch, "end" : vector(1.533774, 0.364185) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.44891, 0.318955) * inch, "end" : vector(1.533774, 0.364185) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.44891, 0.318955) * inch, "mid" : vector(1.364137, 0.225884) * inch, "end" : vector(1.357337, 0.100176) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320721, -0.11673) * inch, "mid" : vector(1.364168, -0.012521) * inch, "end" : vector(1.357337, 0.100176) * inch },
    ] as SketchDataArray,
    "P106" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.324733, 0.355433) * inch, "end" : vector(1.5053, 0.468153) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324733, 0.355433) * inch, "mid" : vector(1.25421, 0.275878) * inch, "end" : vector(1.238281, 0.170766) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.247102, -0.085069) * inch, "mid" : vector(1.249258, 0.043075) * inch, "end" : vector(1.238281, 0.170766) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.247102, -0.085069) * inch, "mid" : vector(1.270234, -0.188835) * inch, "end" : vector(1.346069, -0.263343) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.346069, -0.263343) * inch, "end" : vector(1.533971, -0.363358) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.533971, -0.363358) * inch, "mid" : vector(1.579811, -0.38052) * inch, "end" : vector(1.628531, -0.385233) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.628531, -0.385233) * inch, "mid" : vector(1.748767, -0.336061) * inch, "end" : vector(1.80819, -0.220545) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.80819, -0.220545) * inch, "mid" : vector(1.820508, 0.062772) * inch, "end" : vector(1.788705, 0.344568) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.788705, 0.344568) * inch, "mid" : vector(1.679537, 0.48097) * inch, "end" : vector(1.5053, 0.468153) * inch },
    ] as SketchDataArray,
    "P107" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.320721, 0.11673) * inch, "mid" : vector(1.289083, 0.262474) * inch, "end" : vector(1.373817, 0.385204) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.357337, -0.100176) * inch, "mid" : vector(1.364168, 0.012521) * inch, "end" : vector(1.320721, 0.11673) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.357337, -0.100176) * inch, "mid" : vector(1.364137, -0.225884) * inch, "end" : vector(1.44891, -0.318955) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.44891, -0.318955) * inch, "end" : vector(1.533774, -0.364185) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.533774, -0.364185) * inch, "mid" : vector(1.676606, -0.37808) * inch, "end" : vector(1.787429, -0.286907) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.787429, -0.286907) * inch, "mid" : vector(1.800764, -0.255165) * inch, "end" : vector(1.808071, -0.221521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.808071, -0.221521) * inch, "mid" : vector(1.820542, 0.06179) * inch, "end" : vector(1.78889, 0.343603) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.78889, 0.343603) * inch, "mid" : vector(1.679797, 0.480064) * inch, "end" : vector(1.505552, 0.467342) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.373817, 0.385204) * inch, "end" : vector(1.505552, 0.467342) * inch },
    ] as SketchDataArray,
    "P108" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.238281, -0.170766) * inch, "mid" : vector(1.249258, -0.043075) * inch, "end" : vector(1.247102, 0.085069) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.238281, -0.170766) * inch, "mid" : vector(1.25421, -0.275878) * inch, "end" : vector(1.324733, -0.355433) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.324733, -0.355433) * inch, "end" : vector(1.5053, -0.468153) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.5053, -0.468153) * inch, "mid" : vector(1.679537, -0.48097) * inch, "end" : vector(1.788705, -0.344568) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.788705, -0.344568) * inch, "mid" : vector(1.820508, -0.062772) * inch, "end" : vector(1.80819, 0.220545) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.80819, 0.220545) * inch, "mid" : vector(1.748767, 0.336061) * inch, "end" : vector(1.628531, 0.385233) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.628531, 0.385233) * inch, "mid" : vector(1.579811, 0.38052) * inch, "end" : vector(1.533971, 0.363358) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.346069, 0.263343) * inch, "end" : vector(1.533971, 0.363358) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.346069, 0.263343) * inch, "mid" : vector(1.270234, 0.188835) * inch, "end" : vector(1.247102, 0.085069) * inch },
    ] as SketchDataArray,
    "P109" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.371235, -0.394295) * inch, "mid" : vector(1.287317, -0.271007) * inch, "end" : vector(1.319919, -0.125476) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.371235, -0.394295) * inch, "end" : vector(1.716522, -0.612773) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.716522, -0.612773) * inch, "mid" : vector(1.886464, -0.628396) * inch, "end" : vector(1.998676, -0.499815) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.998676, -0.499815) * inch, "mid" : vector(2.05853, -0.083521) * inch, "end" : vector(2.032598, 0.336253) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.032598, 0.336253) * inch, "mid" : vector(2.025386, 0.365254) * inch, "end" : vector(2.013659, 0.392741) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.013659, 0.392741) * inch, "mid" : vector(1.903443, 0.484646) * inch, "end" : vector(1.760522, 0.471698) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.45099, 0.309352) * inch, "end" : vector(1.760522, 0.471698) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.45099, 0.309352) * inch, "mid" : vector(1.365603, 0.216843) * inch, "end" : vector(1.35797, 0.091184) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319919, -0.125476) * inch, "mid" : vector(1.364055, -0.021556) * inch, "end" : vector(1.35797, 0.091184) * inch },
    ] as SketchDataArray,
    "P110" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.390259, 0.320832) * inch, "end" : vector(1.746673, 0.520643) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.390259, 0.320832) * inch, "mid" : vector(1.351053, 0.291528) * inch, "end" : vector(1.320768, 0.253075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320768, 0.253075) * inch, "mid" : vector(1.294487, 0.153534) * inch, "end" : vector(1.324724, 0.055122) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324724, 0.055122) * inch, "mid" : vector(1.363272, -0.050998) * inch, "end" : vector(1.351202, -0.163254) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351202, -0.163254) * inch, "mid" : vector(1.352143, -0.289142) * inch, "end" : vector(1.432491, -0.386059) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432491, -0.386059) * inch, "end" : vector(1.732953, -0.564633) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.732953, -0.564633) * inch, "mid" : vector(1.903265, -0.575508) * inch, "end" : vector(2.011845, -0.443846) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.022423, 0.392844) * inch, "mid" : vector(2.060059, -0.026043) * inch, "end" : vector(2.011845, -0.443846) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.022423, 0.392844) * inch, "mid" : vector(1.917206, 0.527209) * inch, "end" : vector(1.746673, 0.520643) * inch },
    ] as SketchDataArray,
    "P111" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.368996, -0.401999) * inch, "mid" : vector(1.285772, -0.278242) * inch, "end" : vector(1.319193, -0.132896) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.368996, -0.401999) * inch, "end" : vector(1.923391, -0.757171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.923391, -0.757171) * inch, "mid" : vector(2.089993, -0.774995) * inch, "end" : vector(2.204324, -0.652512) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.204324, -0.652512) * inch, "mid" : vector(2.296423, -0.106111) * inch, "end" : vector(2.255105, 0.446454) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.255105, 0.446454) * inch, "mid" : vector(2.248163, 0.471939) * inch, "end" : vector(2.237708, 0.496195) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.237708, 0.496195) * inch, "mid" : vector(2.128011, 0.588718) * inch, "end" : vector(1.985019, 0.576574) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.452707, 0.301187) * inch, "end" : vector(1.985019, 0.576574) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.452707, 0.301187) * inch, "mid" : vector(1.366801, 0.209161) * inch, "end" : vector(1.358462, 0.083546) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319193, -0.132896) * inch, "mid" : vector(1.363912, -0.029226) * inch, "end" : vector(1.358462, 0.083546) * inch },
    ] as SketchDataArray,
    "P112" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.39003, 0.321824) * inch, "end" : vector(1.964114, 0.644204) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.39003, 0.321824) * inch, "mid" : vector(1.350845, 0.292492) * inch, "end" : vector(1.320587, 0.254018) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320587, 0.254018) * inch, "mid" : vector(1.294377, 0.154458) * inch, "end" : vector(1.324684, 0.056067) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324684, 0.056067) * inch, "mid" : vector(1.363308, -0.050024) * inch, "end" : vector(1.351318, -0.16229) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351318, -0.16229) * inch, "mid" : vector(1.352349, -0.288177) * inch, "end" : vector(1.432766, -0.385037) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.432766, -0.385037) * inch, "end" : vector(1.948189, -0.69087) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.948189, -0.69087) * inch, "mid" : vector(2.115303, -0.702979) * inch, "end" : vector(2.225374, -0.576653) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.238496, 0.523407) * inch, "mid" : vector(2.29871, -0.027419) * inch, "end" : vector(2.225374, -0.576653) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.238496, 0.523407) * inch, "mid" : vector(2.131469, 0.652323) * inch, "end" : vector(1.964114, 0.644204) * inch },
    ] as SketchDataArray,
    "P113" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.389643, 0.323491) * inch, "end" : vector(2.39306, 0.888548) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.389643, 0.323491) * inch, "mid" : vector(1.350493, 0.294112) * inch, "end" : vector(1.320281, 0.255601) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320281, 0.255601) * inch, "mid" : vector(1.294191, 0.15601) * inch, "end" : vector(1.324616, 0.057656) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324616, 0.057656) * inch, "mid" : vector(1.363367, -0.04839) * inch, "end" : vector(1.351512, -0.160669) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351512, -0.160669) * inch, "mid" : vector(1.352694, -0.286555) * inch, "end" : vector(1.433227, -0.383318) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.433227, -0.383318) * inch, "end" : vector(2.373445, -0.939688) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.373445, -0.939688) * inch, "mid" : vector(2.535954, -0.953435) * inch, "end" : vector(2.647756, -0.834697) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.665055, 0.777696) * inch, "mid" : vector(2.776048, -0.029784) * inch, "end" : vector(2.647756, -0.834697) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.665055, 0.777696) * inch, "mid" : vector(2.555827, 0.898805) * inch, "end" : vector(2.39306, 0.888548) * inch },
    ] as SketchDataArray,
    "P114" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.433227, 0.383318) * inch, "end" : vector(2.373445, 0.939688) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.433227, 0.383318) * inch, "mid" : vector(1.352694, 0.286555) * inch, "end" : vector(1.351512, 0.160669) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351512, 0.160669) * inch, "mid" : vector(1.363367, 0.04839) * inch, "end" : vector(1.324616, -0.057656) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324616, -0.057656) * inch, "mid" : vector(1.294191, -0.15601) * inch, "end" : vector(1.320281, -0.255601) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320281, -0.255601) * inch, "mid" : vector(1.350493, -0.294112) * inch, "end" : vector(1.389643, -0.323491) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.389643, -0.323491) * inch, "end" : vector(2.39306, -0.888548) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.39306, -0.888548) * inch, "mid" : vector(2.555827, -0.898805) * inch, "end" : vector(2.665055, -0.777696) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.647756, 0.834697) * inch, "mid" : vector(2.776048, 0.029784) * inch, "end" : vector(2.665055, -0.777696) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.647756, 0.834697) * inch, "mid" : vector(2.535954, 0.953435) * inch, "end" : vector(2.373445, 0.939688) * inch },
    ] as SketchDataArray,
    "P115" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.365284, -0.414433) * inch, "mid" : vector(1.283189, -0.289924) * inch, "end" : vector(1.31793, -0.144888) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.365284, -0.414433) * inch, "end" : vector(2.32925, -1.044436) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.32925, -1.044436) * inch, "mid" : vector(2.490987, -1.065405) * inch, "end" : vector(2.607964, -0.951763) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.607964, -0.951763) * inch, "mid" : vector(2.771969, -0.153361) * inch, "end" : vector(2.69704, 0.65826) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.69704, 0.65826) * inch, "mid" : vector(2.69077, 0.678775) * inch, "end" : vector(2.682198, 0.698439) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.682198, 0.698439) * inch, "mid" : vector(2.573346, 0.791956) * inch, "end" : vector(2.43025, 0.781113) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.455386, 0.287963) * inch, "end" : vector(2.43025, 0.781113) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.455386, 0.287963) * inch, "mid" : vector(1.368647, 0.196721) * inch, "end" : vector(1.359165, 0.071187) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.31793, -0.144888) * inch, "mid" : vector(1.36359, -0.04163) * inch, "end" : vector(1.359165, 0.071187) * inch },
    ] as SketchDataArray,
    "P116" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.316695, 0.384142) * inch, "end" : vector(2.328274, 1.04661) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.316695, 0.384142) * inch, "mid" : vector(1.247918, 0.303073) * inch, "end" : vector(1.234277, 0.197639) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248656, -0.057943) * inch, "mid" : vector(1.248026, 0.070217) * inch, "end" : vector(1.234277, 0.197639) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.248656, -0.057943) * inch, "mid" : vector(1.274038, -0.161182) * inch, "end" : vector(1.351474, -0.234024) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.351474, -0.234024) * inch, "end" : vector(2.430978, -0.778844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.430978, -0.778844) * inch, "mid" : vector(2.477181, -0.795005) * inch, "end" : vector(2.525991, -0.798658) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.525991, -0.798658) * inch, "mid" : vector(2.635426, -0.755551) * inch, "end" : vector(2.697653, -0.655742) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.697653, -0.655742) * inch, "mid" : vector(2.771824, 0.155949) * inch, "end" : vector(2.607075, 0.954198) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.607075, 0.954198) * inch, "mid" : vector(2.489991, 1.067731) * inch, "end" : vector(2.328274, 1.04661) * inch },
    ] as SketchDataArray,
    "P117" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.31793, 0.144888) * inch, "mid" : vector(1.283189, 0.289924) * inch, "end" : vector(1.365284, 0.414433) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359165, -0.071187) * inch, "mid" : vector(1.36359, 0.04163) * inch, "end" : vector(1.31793, 0.144888) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359165, -0.071187) * inch, "mid" : vector(1.368647, -0.196721) * inch, "end" : vector(1.455386, -0.287963) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.455386, -0.287963) * inch, "end" : vector(2.43025, -0.781113) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.43025, -0.781113) * inch, "mid" : vector(2.573346, -0.791956) * inch, "end" : vector(2.682198, -0.698439) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.682198, -0.698439) * inch, "mid" : vector(2.69077, -0.678775) * inch, "end" : vector(2.69704, -0.65826) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.69704, -0.65826) * inch, "mid" : vector(2.771969, 0.153361) * inch, "end" : vector(2.607964, 0.951763) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.607964, 0.951763) * inch, "mid" : vector(2.490987, 1.065405) * inch, "end" : vector(2.32925, 1.044436) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.365284, 0.414433) * inch, "end" : vector(2.32925, 1.044436) * inch },
    ] as SketchDataArray,
    "P118" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.234277, -0.197639) * inch, "mid" : vector(1.248026, -0.070217) * inch, "end" : vector(1.248656, 0.057943) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.234277, -0.197639) * inch, "mid" : vector(1.247918, -0.303073) * inch, "end" : vector(1.316695, -0.384142) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.316695, -0.384142) * inch, "end" : vector(2.328274, -1.04661) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.328274, -1.04661) * inch, "mid" : vector(2.489991, -1.067731) * inch, "end" : vector(2.607075, -0.954198) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.607075, -0.954198) * inch, "mid" : vector(2.771824, -0.155949) * inch, "end" : vector(2.697653, 0.655742) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.697653, 0.655742) * inch, "mid" : vector(2.635426, 0.755551) * inch, "end" : vector(2.525991, 0.798658) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.525991, 0.798658) * inch, "mid" : vector(2.477181, 0.795005) * inch, "end" : vector(2.430978, 0.778844) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.351474, 0.234024) * inch, "end" : vector(2.430978, 0.778844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351474, 0.234024) * inch, "mid" : vector(1.274038, 0.161182) * inch, "end" : vector(1.248656, 0.057943) * inch },
    ] as SketchDataArray,
    "P119" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.32536, 0.036761) * inch, "mid" : vector(1.302581, 0.18415) * inch, "end" : vector(1.394571, 0.301538) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.32536, 0.036761) * inch, "mid" : vector(1.362434, -0.069882) * inch, "end" : vector(1.34881, -0.18196) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.34881, -0.18196) * inch, "mid" : vector(1.348007, -0.307849) * inch, "end" : vector(1.427004, -0.40587) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.427004, -0.40587) * inch, "end" : vector(1.586751, -0.503833) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.586751, -0.503833) * inch, "mid" : vector(1.759448, -0.515981) * inch, "end" : vector(1.86848, -0.381504) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.886065, 0.281994) * inch, "mid" : vector(1.90636, -0.050526) * inch, "end" : vector(1.86848, -0.381504) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.886065, 0.281994) * inch, "mid" : vector(1.856993, 0.357736) * inch, "end" : vector(1.798645, 0.414107) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.798645, 0.414107) * inch, "mid" : vector(1.705594, 0.441702) * inch, "end" : vector(1.611211, 0.419075) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.394571, 0.301538) * inch, "end" : vector(1.611211, 0.419075) * inch },
    ] as SketchDataArray,
    "P120" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.440359, 0.35558) * inch, "end" : vector(1.603443, 0.447881) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.440359, 0.35558) * inch, "mid" : vector(1.357973, 0.26039) * inch, "end" : vector(1.354361, 0.13455) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354361, 0.13455) * inch, "mid" : vector(1.364047, 0.022062) * inch, "end" : vector(1.323256, -0.083215) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.323256, -0.083215) * inch, "mid" : vector(1.295322, -0.229714) * inch, "end" : vector(1.38314, -0.350256) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.38314, -0.350256) * inch, "end" : vector(1.595524, -0.475317) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.595524, -0.475317) * inch, "mid" : vector(1.768412, -0.484368) * inch, "end" : vector(1.875016, -0.347959) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.880709, 0.315747) * inch, "mid" : vector(1.906959, -0.016356) * inch, "end" : vector(1.875016, -0.347959) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.880709, 0.315747) * inch, "mid" : vector(1.77646, 0.453965) * inch, "end" : vector(1.603443, 0.447881) * inch },
    ] as SketchDataArray,
    "P121" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.32536, -0.036761) * inch, "mid" : vector(1.362434, 0.069882) * inch, "end" : vector(1.34881, 0.18196) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.32536, -0.036761) * inch, "mid" : vector(1.302581, -0.18415) * inch, "end" : vector(1.394571, -0.301538) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.394571, -0.301538) * inch, "end" : vector(1.611211, -0.419075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.611211, -0.419075) * inch, "mid" : vector(1.705594, -0.441702) * inch, "end" : vector(1.798645, -0.414107) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.798645, -0.414107) * inch, "mid" : vector(1.856993, -0.357736) * inch, "end" : vector(1.886065, -0.281994) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.886065, -0.281994) * inch, "mid" : vector(1.90636, 0.050526) * inch, "end" : vector(1.86848, 0.381504) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.86848, 0.381504) * inch, "mid" : vector(1.759448, 0.515981) * inch, "end" : vector(1.586751, 0.503833) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.427004, 0.40587) * inch, "end" : vector(1.586751, 0.503833) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.427004, 0.40587) * inch, "mid" : vector(1.348007, 0.307849) * inch, "end" : vector(1.34881, 0.18196) * inch },
    ] as SketchDataArray,
    "P122" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.323256, 0.083215) * inch, "mid" : vector(1.295322, 0.229714) * inch, "end" : vector(1.38314, 0.350256) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354361, -0.13455) * inch, "mid" : vector(1.364047, -0.022062) * inch, "end" : vector(1.323256, 0.083215) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354361, -0.13455) * inch, "mid" : vector(1.357973, -0.26039) * inch, "end" : vector(1.440359, -0.35558) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.440359, -0.35558) * inch, "end" : vector(1.603443, -0.447881) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.603443, -0.447881) * inch, "mid" : vector(1.77646, -0.453965) * inch, "end" : vector(1.880709, -0.315747) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.880709, -0.315747) * inch, "mid" : vector(1.906959, 0.016356) * inch, "end" : vector(1.875016, 0.347959) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.875016, 0.347959) * inch, "mid" : vector(1.768412, 0.484368) * inch, "end" : vector(1.595524, 0.475317) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.38314, 0.350256) * inch, "end" : vector(1.595524, 0.475317) * inch },
    ] as SketchDataArray,
    "P123" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.319292, 0.131906) * inch, "mid" : vector(1.285981, 0.277276) * inch, "end" : vector(1.369298, 0.400972) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.358399, -0.084565) * inch, "mid" : vector(1.363934, 0.028203) * inch, "end" : vector(1.319292, 0.131906) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.358399, -0.084565) * inch, "mid" : vector(1.366644, -0.210186) * inch, "end" : vector(1.452481, -0.302277) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.452481, -0.302277) * inch, "end" : vector(1.953102, -0.561746) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.953102, -0.561746) * inch, "mid" : vector(2.096084, -0.573997) * inch, "end" : vector(2.205851, -0.481557) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.205851, -0.481557) * inch, "mid" : vector(2.21647, -0.456887) * inch, "end" : vector(2.223456, -0.430954) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.223456, -0.430954) * inch, "mid" : vector(2.262499, 0.102842) * inch, "end" : vector(2.17519, 0.630896) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.17519, 0.630896) * inch, "mid" : vector(2.061117, 0.754163) * inch, "end" : vector(1.894084, 0.736621) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.369298, 0.400972) * inch, "end" : vector(1.894084, 0.736621) * inch },
    ] as SketchDataArray,
    "P124" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.432728, 0.385177) * inch, "end" : vector(1.917626, 0.672962) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.432728, 0.385177) * inch, "mid" : vector(1.352321, 0.288309) * inch, "end" : vector(1.351302, 0.162422) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351302, 0.162422) * inch, "mid" : vector(1.363303, 0.050158) * inch, "end" : vector(1.324689, -0.055938) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324689, -0.055938) * inch, "mid" : vector(1.294392, -0.154331) * inch, "end" : vector(1.320611, -0.253889) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320611, -0.253889) * inch, "mid" : vector(1.350873, -0.29236) * inch, "end" : vector(1.390061, -0.321688) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.390061, -0.321688) * inch, "end" : vector(1.933255, -0.626651) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.933255, -0.626651) * inch, "mid" : vector(2.101019, -0.634575) * inch, "end" : vector(2.207826, -0.50496) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.195044, 0.557909) * inch, "mid" : vector(2.264672, 0.027235) * inch, "end" : vector(2.207826, -0.50496) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.195044, 0.557909) * inch, "mid" : vector(2.085151, 0.684917) * inch, "end" : vector(1.917626, 0.672962) * inch },
    ] as SketchDataArray,
    "P125" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.383655, 0.348213) * inch, "end" : vector(2.24067, 0.851158) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.383655, 0.348213) * inch, "mid" : vector(1.29566, 0.227801) * inch, "end" : vector(1.323377, 0.081261) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354161, -0.136549) * inch, "mid" : vector(1.364013, -0.024076) * inch, "end" : vector(1.323377, 0.081261) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354161, -0.136549) * inch, "mid" : vector(1.357587, -0.262394) * inch, "end" : vector(1.439832, -0.357706) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439832, -0.357706) * inch, "end" : vector(2.252531, -0.819256) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.252531, -0.819256) * inch, "mid" : vector(2.416537, -0.829583) * inch, "end" : vector(2.525689, -0.70674) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.525689, -0.70674) * inch, "mid" : vector(2.62264, 0.018621) * inch, "end" : vector(2.515399, 0.742532) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.515399, 0.742532) * inch, "mid" : vector(2.404513, 0.863813) * inch, "end" : vector(2.24067, 0.851158) * inch },
    ] as SketchDataArray,
    "P126" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.325808, -0.012794) * inch, "mid" : vector(1.360948, 0.094502) * inch, "end" : vector(1.3453, 0.206316) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.325808, -0.012794) * inch, "mid" : vector(1.305698, -0.16057) * inch, "end" : vector(1.399795, -0.276277) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.399795, -0.276277) * inch, "end" : vector(2.281645, -0.734281) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.281645, -0.734281) * inch, "mid" : vector(2.376422, -0.755199) * inch, "end" : vector(2.468959, -0.725926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.468959, -0.725926) * inch, "mid" : vector(2.520778, -0.676675) * inch, "end" : vector(2.550397, -0.611609) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.550397, -0.611609) * inch, "mid" : vector(2.620101, 0.116875) * inch, "end" : vector(2.485811, 0.83626) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.485811, 0.83626) * inch, "mid" : vector(2.370459, 0.9533) * inch, "end" : vector(2.207205, 0.934515) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.419433, 0.431603) * inch, "end" : vector(2.207205, 0.934515) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.419433, 0.431603) * inch, "mid" : vector(1.342221, 0.33217) * inch, "end" : vector(1.3453, 0.206316) * inch },
    ] as SketchDataArray,
    "P127" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.383655, -0.348213) * inch, "mid" : vector(1.29566, -0.227801) * inch, "end" : vector(1.323377, -0.081261) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.383655, -0.348213) * inch, "end" : vector(2.24067, -0.851158) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.24067, -0.851158) * inch, "mid" : vector(2.404513, -0.863813) * inch, "end" : vector(2.515399, -0.742532) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.525689, 0.70674) * inch, "mid" : vector(2.62264, -0.018621) * inch, "end" : vector(2.515399, -0.742532) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.525689, 0.70674) * inch, "mid" : vector(2.416537, 0.829583) * inch, "end" : vector(2.252531, 0.819256) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439832, 0.357706) * inch, "end" : vector(2.252531, 0.819256) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.439832, 0.357706) * inch, "mid" : vector(1.357587, 0.262394) * inch, "end" : vector(1.354161, 0.136549) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.354161, 0.136549) * inch, "mid" : vector(1.364013, 0.024076) * inch, "end" : vector(1.323377, -0.081261) * inch },
    ] as SketchDataArray,
    "P128" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.325808, 0.012794) * inch, "mid" : vector(1.305698, 0.16057) * inch, "end" : vector(1.399795, 0.276277) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.325808, 0.012794) * inch, "mid" : vector(1.360948, -0.094502) * inch, "end" : vector(1.3453, -0.206316) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3453, -0.206316) * inch, "mid" : vector(1.342221, -0.33217) * inch, "end" : vector(1.419433, -0.431603) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.419433, -0.431603) * inch, "end" : vector(2.207205, -0.934515) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.207205, -0.934515) * inch, "mid" : vector(2.370459, -0.9533) * inch, "end" : vector(2.485811, -0.83626) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.550397, 0.611609) * inch, "mid" : vector(2.620101, -0.116875) * inch, "end" : vector(2.485811, -0.83626) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.550397, 0.611609) * inch, "mid" : vector(2.520778, 0.676675) * inch, "end" : vector(2.468959, 0.725926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.468959, 0.725926) * inch, "mid" : vector(2.376422, 0.755199) * inch, "end" : vector(2.281645, 0.734281) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.399795, 0.276277) * inch, "end" : vector(2.281645, 0.734281) * inch },
    ] as SketchDataArray,
    "P129" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.317454, 0.14915) * inch, "mid" : vector(1.282244, 0.294072) * inch, "end" : vector(1.363936, 0.418847) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359388, -0.066791) * inch, "mid" : vector(1.363448, 0.046039) * inch, "end" : vector(1.317454, 0.14915) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.359388, -0.066791) * inch, "mid" : vector(1.369276, -0.192294) * inch, "end" : vector(1.45631, -0.283254) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.45631, -0.283254) * inch, "end" : vector(2.619989, -0.867201) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.619989, -0.867201) * inch, "mid" : vector(2.763119, -0.877581) * inch, "end" : vector(2.871668, -0.783713) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.871668, -0.783713) * inch, "mid" : vector(2.879622, -0.765517) * inch, "end" : vector(2.885607, -0.746582) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.885607, -0.746582) * inch, "mid" : vector(2.975524, 0.174277) * inch, "end" : vector(2.778721, 1.078344) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.778721, 1.078344) * inch, "mid" : vector(2.660987, 1.189114) * inch, "end" : vector(2.500838, 1.167129) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.363936, 0.418847) * inch, "end" : vector(2.500838, 1.167129) * inch },
    ] as SketchDataArray,
    "P130" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.433395, 0.382688) * inch, "end" : vector(2.554182, 1.045243) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.433395, 0.382688) * inch, "mid" : vector(1.35282, 0.28596) * inch, "end" : vector(1.351582, 0.160075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351582, 0.160075) * inch, "mid" : vector(1.363388, 0.04779) * inch, "end" : vector(1.32459, -0.058238) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.32459, -0.058238) * inch, "mid" : vector(1.294122, -0.156579) * inch, "end" : vector(1.320168, -0.256182) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.320168, -0.256182) * inch, "mid" : vector(1.350364, -0.294706) * inch, "end" : vector(1.389501, -0.324102) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.389501, -0.324102) * inch, "end" : vector(2.575149, -0.992466) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.575149, -0.992466) * inch, "mid" : vector(2.736431, -1.003391) * inch, "end" : vector(2.846271, -0.88479) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.827463, 0.943167) * inch, "mid" : vector(2.980465, 0.030666) * inch, "end" : vector(2.846271, -0.88479) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.827463, 0.943167) * inch, "mid" : vector(2.715205, 1.059483) * inch, "end" : vector(2.554182, 1.045243) * inch },
    ] as SketchDataArray,
    "P131" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.325866, 0.003281) * inch, "mid" : vector(1.359702, 0.110996) * inch, "end" : vector(1.3427, 0.222612) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.325866, 0.003281) * inch, "mid" : vector(1.307548, -0.144728) * inch, "end" : vector(1.403042, -0.259284) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.403042, -0.259284) * inch, "end" : vector(2.94452, -1.036294) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.94452, -1.036294) * inch, "mid" : vector(3.039543, -1.056061) * inch, "end" : vector(3.131719, -1.025668) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.131719, -1.025668) * inch, "mid" : vector(3.179876, -0.980072) * inch, "end" : vector(3.209148, -0.920563) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.209148, -0.920563) * inch, "mid" : vector(3.333207, 0.189203) * inch, "end" : vector(3.084362, 1.277802) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.084362, 1.277802) * inch, "mid" : vector(2.966346, 1.385226) * inch, "end" : vector(2.808337, 1.362844) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.414096, 0.448781) * inch, "end" : vector(2.808337, 1.362844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.414096, 0.448781) * inch, "mid" : vector(1.338095, 0.348419) * inch, "end" : vector(1.3427, 0.222612) * inch },
    ] as SketchDataArray,
    "P132" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.384013, 0.346788) * inch, "end" : vector(2.873713, 1.218966) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.384013, 0.346788) * inch, "mid" : vector(1.295894, 0.226467) * inch, "end" : vector(1.32346, 0.079898) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.35402, -0.137944) * inch, "mid" : vector(1.363987, -0.025481) * inch, "end" : vector(1.32346, 0.079898) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.35402, -0.137944) * inch, "mid" : vector(1.357316, -0.263792) * inch, "end" : vector(1.439463, -0.359189) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439463, -0.359189) * inch, "end" : vector(2.888299, -1.183989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.888299, -1.183989) * inch, "mid" : vector(3.047401, -1.196415) * inch, "end" : vector(3.158446, -1.081799) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.158446, -1.081799) * inch, "mid" : vector(3.338511, 0.020266) * inch, "end" : vector(3.14508, 1.120064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.14508, 1.120064) * inch, "mid" : vector(3.032652, 1.233323) * inch, "end" : vector(2.873713, 1.218966) * inch },
    ] as SketchDataArray,
    "P133" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.325866, -0.003281) * inch, "mid" : vector(1.307548, 0.144728) * inch, "end" : vector(1.403042, 0.259284) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.325866, -0.003281) * inch, "mid" : vector(1.359702, -0.110996) * inch, "end" : vector(1.3427, -0.222612) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.3427, -0.222612) * inch, "mid" : vector(1.338095, -0.348419) * inch, "end" : vector(1.414096, -0.448781) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.414096, -0.448781) * inch, "end" : vector(2.808337, -1.362844) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.808337, -1.362844) * inch, "mid" : vector(2.966346, -1.385226) * inch, "end" : vector(3.084362, -1.277802) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.209148, 0.920563) * inch, "mid" : vector(3.333207, -0.189203) * inch, "end" : vector(3.084362, -1.277802) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.209148, 0.920563) * inch, "mid" : vector(3.179876, 0.980072) * inch, "end" : vector(3.131719, 1.025668) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.131719, 1.025668) * inch, "mid" : vector(3.039543, 1.056061) * inch, "end" : vector(2.94452, 1.036294) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.403042, 0.259284) * inch, "end" : vector(2.94452, 1.036294) * inch },
    ] as SketchDataArray,
    "P134" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.384013, -0.346788) * inch, "mid" : vector(1.295894, -0.226467) * inch, "end" : vector(1.32346, -0.079898) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.384013, -0.346788) * inch, "end" : vector(2.873713, -1.218966) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(2.873713, -1.218966) * inch, "mid" : vector(3.032652, -1.233323) * inch, "end" : vector(3.14508, -1.120064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.158446, 1.081799) * inch, "mid" : vector(3.338511, -0.020266) * inch, "end" : vector(3.14508, -1.120064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.158446, 1.081799) * inch, "mid" : vector(3.047401, 1.196415) * inch, "end" : vector(2.888299, 1.183989) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.439463, 0.359189) * inch, "end" : vector(2.888299, 1.183989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.439463, 0.359189) * inch, "mid" : vector(1.357316, 0.263792) * inch, "end" : vector(1.35402, 0.137944) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.35402, 0.137944) * inch, "mid" : vector(1.363987, 0.025481) * inch, "end" : vector(1.32346, -0.079898) * inch },
    ] as SketchDataArray,
    "P135" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.360042, -0.431324) * inch, "mid" : vector(1.279496, -0.305807) * inch, "end" : vector(1.316032, -0.161213) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.360042, -0.431324) * inch, "end" : vector(3.095183, -1.596276) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.095183, -1.596276) * inch, "mid" : vector(3.251198, -1.620895) * inch, "end" : vector(3.370668, -1.517583) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.370668, -1.517583) * inch, "mid" : vector(3.688088, -0.249935) * inch, "end" : vector(3.544597, 1.048948) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.544597, 1.048948) * inch, "mid" : vector(3.539492, 1.063864) * inch, "end" : vector(3.533151, 1.078299) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.533151, 1.078299) * inch, "mid" : vector(3.425468, 1.173158) * inch, "end" : vector(3.282248, 1.164089) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.458844, 0.269901) * inch, "end" : vector(3.282248, 1.164089) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.458844, 0.269901) * inch, "mid" : vector(1.37098, 0.179742) * inch, "end" : vector(1.359943, 0.054335) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.316032, -0.161213) * inch, "mid" : vector(1.362969, -0.058528) * inch, "end" : vector(1.359943, 0.054335) * inch },
    ] as SketchDataArray,
    "P136" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.389083, 0.325889) * inch, "end" : vector(3.208353, 1.354521) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.389083, 0.325889) * inch, "mid" : vector(1.349983, 0.296443) * inch, "end" : vector(1.319838, 0.25788) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.319838, 0.25788) * inch, "mid" : vector(1.293919, 0.158243) * inch, "end" : vector(1.324514, 0.059942) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324514, 0.059942) * inch, "mid" : vector(1.363448, -0.046036) * inch, "end" : vector(1.351787, -0.158336) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351787, -0.158336) * inch, "mid" : vector(1.353186, -0.28422) * inch, "end" : vector(1.433886, -0.380844) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.433886, -0.380844) * inch, "end" : vector(3.183447, -1.412064) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.183447, -1.412064) * inch, "mid" : vector(3.340636, -1.427494) * inch, "end" : vector(3.453844, -1.317355) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.477002, 1.254959) * inch, "mid" : vector(3.696397, -0.033277) * inch, "end" : vector(3.453844, -1.317355) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.477002, 1.254959) * inch, "mid" : vector(3.365795, 1.367118) * inch, "end" : vector(3.208353, 1.354521) * inch },
    ] as SketchDataArray,
    "P137" : [
        { "operation" : SketchOperation.ARC, "start" : vector(1.357074, -0.440574) * inch, "mid" : vector(1.277385, -0.314511) * inch, "end" : vector(1.314904, -0.170169) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.357074, -0.440574) * inch, "end" : vector(3.682976, -2.025235) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.682976, -2.025235) * inch, "mid" : vector(3.836221, -2.051619) * inch, "end" : vector(3.956677, -1.95328) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.956677, -1.95328) * inch, "mid" : vector(4.400319, -0.328313) * inch, "end" : vector(4.202728, 1.344497) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.202728, 1.344497) * inch, "mid" : vector(4.198312, 1.356805) * inch, "end" : vector(4.193049, 1.368775) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.193049, 1.368775) * inch, "mid" : vector(4.086013, 1.464365) * inch, "end" : vector(3.942735, 1.456272) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.460647, 0.259962) * inch, "end" : vector(3.942735, 1.456272) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.460647, 0.259962) * inch, "mid" : vector(1.372172, 0.170403) * inch, "end" : vector(1.360282, 0.045075) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.314904, -0.170169) * inch, "mid" : vector(1.362539, -0.067807) * inch, "end" : vector(1.360282, 0.045075) * inch },
    ] as SketchDataArray,
    "P138" : [
        { "operation" : SketchOperation.LINE, "start" : vector(1.388757, 0.327273) * inch, "end" : vector(3.837306, 1.714926) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.388757, 0.327273) * inch, "mid" : vector(1.349687, 0.297788) * inch, "end" : vector(1.31958, 0.259195) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.31958, 0.259195) * inch, "mid" : vector(1.293761, 0.159533) * inch, "end" : vector(1.324454, 0.061262) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.324454, 0.061262) * inch, "mid" : vector(1.363494, -0.044677) * inch, "end" : vector(1.351944, -0.156989) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(1.351944, -0.156989) * inch, "mid" : vector(1.353469, -0.282871) * inch, "end" : vector(1.434265, -0.379415) * inch },
        { "operation" : SketchOperation.LINE, "start" : vector(1.434265, -0.379415) * inch, "end" : vector(3.809356, -1.776145) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(3.809356, -1.776145) * inch, "mid" : vector(3.964015, -1.792293) * inch, "end" : vector(4.077674, -1.686171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.104148, 1.620667) * inch, "mid" : vector(4.412408, -0.035326) * inch, "end" : vector(4.077674, -1.686171) * inch },
        { "operation" : SketchOperation.ARC, "start" : vector(4.104148, 1.620667) * inch, "mid" : vector(3.992203, 1.728595) * inch, "end" : vector(3.837306, 1.714926) * inch },
    ] as SketchDataArray
};

/** What WCP makes, by bore, teeth, chain, material and type: each sprocket's geometry and properties (see sprocketTables.ts). */
export const SPROCKETS = {
    SprocketBore.SPLINE_XS : {
        SprocketTeeth.T10 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "10t Steel Double Hub Sprocket (#25 Chain, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1019", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 10, "clocking" : 18 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_5625_UNFILLETED"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.33125 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 0.31496 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XS, "fit" : Fit.CLOSE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "text" : { "face" : 0.1875 * inch, "inner" : 0.19166 * inch, "height" : 0.041491 * inch, "letters" : [["1", -148.1791 * degree], ["0", -158.1261 * degree], ["T", -167.9308 * degree], ["-", 179.8135 * degree], ["#", 167.6356 * degree], ["2", 158.1252 * degree], ["5", 148.747 * degree], ["W", 16.7033 * degree], ["C", -1.8555 * degree], ["P", -18.5378 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T12 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "12t Steel Double Hub Sprocket (#25 Chain, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1020", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 12, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_5625"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.33125 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 0.31496 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XS, "fit" : Fit.CLOSE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "text" : { "face" : 0.1875 * inch, "inner" : 0.191496 * inch, "height" : 0.041492 * inch, "letters" : [["1", -148.1549 * degree], ["2", -158.1885 * degree], ["T", -167.9225 * degree], ["-", 179.8134 * degree], ["#", 167.6758 * degree], ["2", 158.1342 * degree], ["5", 148.7127 * degree], ["W", 16.7142 * degree], ["C", -1.86 * degree], ["P", -18.5822 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        }
    },
    SprocketBore.HEX_1_2 : {
        SprocketTeeth.T12 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "12t Aluminum Double Hub Sprocket (#35 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0973", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 12, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_75"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.0845 * inch, "inner" : 0.458863 * inch, "height" : 0.13433 * inch, "letters" : [["1", 131.727 * degree], ["2", 118.4769 * degree], ["T", 105.8863 * degree], ["-", 89.7549 * degree], ["#", 73.8416 * degree], ["3", 61.4309 * degree], ["5", 49.0541 * degree], ["W", -68.1373 * degree], ["C", -92.4556 * degree], ["P", -114.2758 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                },
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "12t Steel Double Hub Sprocket (#35 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0977", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 12, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_75"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.0845 * inch, "inner" : 0.458863 * inch, "height" : 0.13433 * inch, "letters" : [["1", 131.727 * degree], ["2", 118.4769 * degree], ["T", 105.8863 * degree], ["-", 89.7549 * degree], ["#", 73.8416 * degree], ["3", 61.4309 * degree], ["5", 49.0541 * degree], ["W", -68.1373 * degree], ["C", -92.4556 * degree], ["P", -114.2758 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                }
            }
        },
        SprocketTeeth.T14 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "14t Steel Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0577", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 14, "clocking" : 12.857 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T15 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "15t Aluminum Double Hub Sprocket (#35 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0974", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 15, "clocking" : 18 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_75"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.0845 * inch, "inner" : 0.639097 * inch, "height" : 0.132283 * inch, "letters" : [["1", 120.2993 * degree], ["5", 110.7252 * degree], ["T", 101.5121 * degree], ["-", 89.8266 * degree], ["#", 78.27 * degree], ["3", 69.3329 * degree], ["5", 60.2212 * degree], ["W", -74.1426 * degree], ["C", -91.7689 * degree], ["P", -107.6627 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                },
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "15t Steel Double Hub Sprocket (#35 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0978", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 15, "clocking" : 18 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_75"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.0845 * inch, "inner" : 0.639097 * inch, "height" : 0.132283 * inch, "letters" : [["1", 120.2993 * degree], ["5", 110.7252 * degree], ["T", 101.5121 * degree], ["-", 89.8266 * degree], ["#", 78.27 * degree], ["3", 69.3329 * degree], ["5", 60.2212 * degree], ["W", -74.1426 * degree], ["C", -91.7689 * degree], ["P", -107.6627 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                }
            }
        },
        SprocketTeeth.T16 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "16t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0558", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 16, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.415169 * inch, "height" : 0.13137 * inch, "letters" : [["1", 134.1577 * degree], ["6", 119.9878 * degree], ["T", 108.8014 * degree], ["-", 93.3076 * degree], ["#", 74.5301 * degree], ["2", 59.3842 * degree], ["5", 46.208 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch },
                    SprocketDesign.CHAIN_IN_TUBE : { "name" : "16t Aluminum Hub Double Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0087", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 16, "clocking" : 0 * degree, "plates" : [{ "center" : -0.1725 * inch, "thickness" : 0.095 * inch }, { "center" : 0.1725 * inch, "thickness" : 0.095 * inch }], "chamfer" : { "axial" : 0.0225 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["CHAIN_IN_TUBE_25_0_7874"], "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.004 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "top" : 0.245 * inch, "bottom" : -0.245 * inch }
                },
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "16t Steel Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0578", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 16, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.415897 * inch, "height" : 0.130458 * inch, "letters" : [["1", 134.0042 * degree], ["6", 120.0642 * degree], ["T", 108.8014 * degree], ["-", 93.2801 * degree], ["#", 74.5115 * degree], ["2", 59.338 * degree], ["5", 46.2956 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T17 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "17t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0579", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 17, "clocking" : 5.294 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.456844 * inch, "height" : 0.130641 * inch, "letters" : [["1", 130.1918 * degree], ["7", 117.5515 * degree], ["T", 107.0956 * degree], ["-", 93.0304 * degree], ["#", 75.8669 * degree], ["2", 62.0828 * degree], ["5", 50.15 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch },
                    SprocketDesign.CHAIN_IN_TUBE : { "name" : "17t Aluminum Hub Double Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0088", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 17, "clocking" : 5.294 * degree, "plates" : [{ "center" : -0.1725 * inch, "thickness" : 0.095 * inch }, { "center" : 0.1725 * inch, "thickness" : 0.095 * inch }], "chamfer" : { "axial" : 0.0225 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["CHAIN_IN_TUBE_25_0_7874"], "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.004 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "top" : 0.245 * inch, "bottom" : -0.245 * inch }
                }
            }
        },
        SprocketTeeth.T18 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "18t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0559", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.497201 * inch, "height" : 0.131166 * inch, "letters" : [["1", 127.3177 * degree], ["8", 115.7919 * degree], ["T", 106.0754 * degree], ["-", 93.1383 * degree], ["#", 77.3937 * degree], ["2", 64.6439 * degree], ["5", 53.7047 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch },
                    SprocketDesign.CHAIN_IN_TUBE : { "name" : "18t Aluminum Hub Double Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0089", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : -0.1725 * inch, "thickness" : 0.095 * inch }, { "center" : 0.1725 * inch, "thickness" : 0.095 * inch }], "chamfer" : { "axial" : 0.0225 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["CHAIN_IN_TUBE_25_0_7874"], "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.004 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "top" : 0.245 * inch, "bottom" : -0.245 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "18t Aluminum Double Hub Sprocket (#35 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0975", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_75"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.0845 * inch, "inner" : 0.818719 * inch, "height" : 0.131129 * inch, "letters" : [["1", 113.8062 * degree], ["8", 106.2768 * degree], ["T", 99.0218 * degree], ["-", 89.8637 * degree], ["#", 80.7603 * degree], ["3", 73.7739 * degree], ["5", 66.6509 * degree], ["W", -77.5151 * degree], ["C", -91.3817 * degree], ["P", -103.8969 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                },
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "18t Steel Double Hub Sprocket (#35 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0979", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_75"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.0845 * inch, "inner" : 0.818719 * inch, "height" : 0.131129 * inch, "letters" : [["1", 113.8062 * degree], ["8", 106.2768 * degree], ["T", 99.0218 * degree], ["-", 89.8637 * degree], ["#", 80.7603 * degree], ["3", 73.7739 * degree], ["5", 66.6509 * degree], ["W", -77.5151 * degree], ["C", -91.3817 * degree], ["P", -103.8969 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                }
            }
        },
        SprocketTeeth.T20 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "20t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0580", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 20, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.57785 * inch, "height" : 0.13062 * inch, "letters" : [["2", 121.4206 * degree], ["0", 111.9175 * degree], ["T", 103.5408 * degree], ["-", 92.3866 * degree], ["#", 78.7891 * degree], ["2", 67.8472 * degree], ["5", 58.3933 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T22 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "22t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0560", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 22, "clocking" : 8.182 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.657843 * inch, "height" : 0.130844 * inch, "letters" : [["2", 117.9378 * degree], ["2", 109.5867 * degree], ["T", 102.1777 * degree], ["-", 92.3761 * degree], ["#", 80.3293 * degree], ["2", 70.7979 * degree], ["5", 62.4692 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T24 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "24t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0581", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 24, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.738606 * inch, "height" : 0.130783 * inch, "letters" : [["2", 114.6498 * degree], ["4", 107.203 * degree], ["T", 100.6145 * degree], ["-", 91.854 * degree], ["#", 81.1301 * degree], ["2", 72.6226 * degree], ["5", 65.2101 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T26 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "26t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2101", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 26, "clocking" : 6.923 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.855815 * inch, "height" : 0.092854 * inch, "letters" : [["2", 106.0407 * degree], ["6", 101.229 * degree], ["T", 96.4365 * degree], ["-", 90.0913 * degree], ["#", 83.6857 * degree], ["2", 78.6436 * degree], ["5", 73.838 * degree], ["W", -83.5915 * degree], ["C", -91.0516 * degree], ["P", -97.2726 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T28 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "28t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2102", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 28, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 0.935955 * inch, "height" : 0.092558 * inch, "letters" : [["2", 104.6919 * degree], ["8", 100.2988 * degree], ["T", 95.8952 * degree], ["-", 90.0836 * degree], ["#", 84.2265 * degree], ["2", 79.6172 * degree], ["5", 75.2318 * degree], ["W", -84.1319 * degree], ["C", -90.9619 * degree], ["P", -96.6517 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T30 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "30t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2103", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 30, "clocking" : 6 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 1.015978 * inch, "height" : 0.092827 * inch, "letters" : [["3", 103.5679 * degree], ["0", 99.5142 * degree], ["T", 95.432 * degree], ["-", 90.08 * degree], ["#", 84.6775 * degree], ["2", 80.4367 * degree], ["5", 76.3809 * degree], ["W", -84.5922 * degree], ["C", -90.8862 * degree], ["P", -96.1321 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T32 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "32t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2104", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 32, "clocking" : 11.25 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 1.053638 * inch, "height" : 0.135121 * inch, "letters" : [["3", 108.8594 * degree], ["2", 103.1379 * degree], ["T", 97.5298 * degree], ["-", 90.107 * degree], ["#", 82.598 * degree], ["2", 76.7048 * degree], ["5", 71.0681 * degree], ["W", -82.5264 * degree], ["C", -91.2254 * degree], ["P", -98.5024 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T34 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "34t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2105", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 34, "clocking" : 5.294 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 1.133747 * inch, "height" : 0.135658 * inch, "letters" : [["3", 107.5335 * degree], ["4", 102.2891 * degree], ["T", 97.0065 * degree], ["-", 90.1048 * degree], ["#", 83.1214 * degree], ["2", 77.6476 * degree], ["5", 72.3898 * degree], ["W", -83.046 * degree], ["C", -91.1374 * degree], ["P", -97.9082 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        },
        SprocketTeeth.T36 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "36t Aluminum Double Hub Sprocket (#25 Chain, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2106", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 36, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_75"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.425 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.055 * inch, "inner" : 1.213756 * inch, "height" : 0.134621 * inch, "letters" : [["3", 106.3723 * degree], ["6", 101.4343 * degree], ["T", 96.5554 * degree], ["-", 90.098 * degree], ["#", 83.5697 * degree], ["2", 78.4403 * degree], ["5", 73.5374 * degree], ["W", -83.4971 * degree], ["C", -91.0624 * degree], ["P", -97.392 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        }
    },
    SprocketBore.HXL : {
        SprocketTeeth.T18 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "18t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2000", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "text" : { "face" : 0.0785 * inch, "inner" : 0.81907 * inch, "height" : 0.093251 * inch, "letters" : [["1", 107.1515 * degree], ["8", 101.7525 * degree], ["T", 96.7222 * degree], ["-", 90.0954 * degree], ["#", 83.4072 * degree], ["3", 78.1824 * degree], ["5", 73.1299 * degree], ["W", -83.3045 * degree], ["C", -91.0987 * degree], ["P", -97.5956 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T24 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "24t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1990", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 24, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "text" : { "face" : 0.05906 * inch, "inner" : 0.641305 * inch, "height" : 0.097756 * inch, "letters" : [["2", 111.3704 * degree], ["4", 105.0106 * degree], ["T", 98.559 * degree], ["-", 90.1185 * degree], ["#", 81.59 * degree], ["2", 74.8954 * degree], ["5", 68.4912 * degree], ["W", -81.1143 * degree], ["C", -91.4537 * degree], ["P", -100.032 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "24t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2001", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 24, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 1.143917 * inch, "height" : 0.134781 * inch, "letters" : [["2", 107.3378 * degree], ["4", 102.1644 * degree], ["T", 96.9538 * degree], ["-", 90.1001 * degree], ["#", 83.1751 * degree], ["3", 77.7776 * degree], ["5", 72.5405 * degree], ["W", -83.0334 * degree], ["C", -91.1298 * degree], ["P", -97.8758 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T30 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "30t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1991", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 30, "clocking" : 6 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "text" : { "face" : 0.05906 * inch, "inner" : 0.880647 * inch, "height" : 0.092847 * inch, "letters" : [["3", 105.6478 * degree], ["0", 100.9654 * degree], ["T", 96.2654 * degree], ["-", 90.0888 * degree], ["#", 83.8621 * degree], ["2", 78.9614 * degree], ["5", 74.2909 * degree], ["W", -83.7411 * degree], ["C", -91.0183 * degree], ["P", -97.0827 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "30t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2002", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 30, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P100"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [0 * degree, -180 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [-119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [150 * degree, -30 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [-150 * degree, 30 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 1.501362 * inch, "height" : 0.135435 * inch, "letters" : [["3", -166.7407 * degree], ["0", -170.713 * degree], ["T", -174.7103 * degree], ["-", -179.9198 * degree], ["#", 174.78 * degree], ["3", 170.6789 * degree], ["5", 166.6856 * degree], ["W", 5.2838 * degree], ["C", -0.8607 * degree], ["P", -5.9978 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T36 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "36t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1992", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 36, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 1.119247 * inch, "height" : 0.093539 * inch, "letters" : [["3", 102.3311 * degree], ["6", 98.5916 * degree], ["T", 94.9168 * degree], ["-", 90.0711 * degree], ["#", 85.1489 * degree], ["2", 81.3077 * degree], ["5", 77.6369 * degree], ["W", -85.0683 * degree], ["C", -90.7999 * degree], ["P", -95.5782 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "36t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2003", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 36, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 1.859344 * inch, "height" : 0.134563 * inch, "letters" : [["3", 100.7144 * degree], ["6", 97.4794 * degree], ["T", 94.2782 * degree], ["-", 90.0631 * degree], ["#", 85.7811 * degree], ["3", 82.4753 * degree], ["5", 79.2443 * degree], ["W", -85.7293 * degree], ["C", -90.6952 * degree], ["P", -94.8488 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T42 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "42t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1993", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 42, "clocking" : 4.286 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 1.316308 * inch, "height" : 0.133925 * inch, "letters" : [["4", 105.1322 * degree], ["2", 100.5303 * degree], ["T", 96.052 * degree], ["-", 90.0872 * degree], ["#", 84.0675 * degree], ["2", 79.3405 * degree], ["5", 74.8272 * degree], ["W", -83.9815 * degree], ["C", -90.9778 * degree], ["P", -96.8324 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "42t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2004", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 42, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P119"], "angles" : [-58.4818 * degree] }, { "outline" : SPROCKET_POCKETS["P120"], "angles" : [-119.5086 * degree] }, { "outline" : SPROCKET_POCKETS["P40"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P121"], "angles" : [58.4818 * degree] }, { "outline" : SPROCKET_POCKETS["P36"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [-62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [-30 * degree, 150 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [30 * degree, -150 * degree] }, { "outline" : SPROCKET_POCKETS["P38"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P41"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P122"], "angles" : [119.5086 * degree] }, { "outline" : SPROCKET_POCKETS["P39"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P43"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P45"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P44"], "angles" : [-90 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 2.217208 * inch, "height" : 0.134199 * inch, "letters" : [["4", 8.9943 * degree], ["2", 6.2705 * degree], ["T", 3.5903 * degree], ["-", 0.053 * degree], ["#", -3.5418 * degree], ["3", -6.3097 * degree], ["5", -9.0283 * degree], ["W", -176.4157 * degree], ["C", 179.4169 * degree], ["P", 175.9299 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T48 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "48t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1994", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 48, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [180 * degree, 0 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 1.555326 * inch, "height" : 0.13532 * inch, "letters" : [["4", 102.8181 * degree], ["8", 98.9485 * degree], ["T", 95.1065 * degree], ["-", 90.0746 * degree], ["#", 84.9572 * degree], ["2", 80.9639 * degree], ["5", 77.1518 * degree], ["W", -84.8998 * degree], ["C", -90.8283 * degree], ["P", -95.7908 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "48t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2005", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 48, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P51"], "angles" : [-87.3521 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P49"], "angles" : [87.3521 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P123"], "angles" : [27.3974 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P48"], "angles" : [-27.3974 * degree] }, { "outline" : SPROCKET_POCKETS["P124"], "angles" : [149.311 * degree] }, { "outline" : SPROCKET_POCKETS["P46"], "angles" : [-149.311 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 2.575044 * inch, "height" : 0.134066 * inch, "letters" : [["4", 97.7462 * degree], ["8", 95.4157 * degree], ["T", 93.0899 * degree], ["-", 90.0434 * degree], ["#", 86.9468 * degree], ["3", 84.567 * degree], ["5", 82.226 * degree], ["W", -86.913 * degree], ["C", -90.4995 * degree], ["P", -93.5041 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T54 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "54t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1995", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 54, "clocking" : 3.333 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [180 * degree, 0 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 1.794235 * inch, "height" : 0.134631 * inch, "letters" : [["5", 101.0885 * degree], ["4", 97.7756 * degree], ["T", 94.4292 * degree], ["-", 90.0653 * degree], ["#", 85.6271 * degree], ["2", 82.1736 * degree], ["5", 78.8523 * degree], ["W", -85.5714 * degree], ["C", -90.7181 * degree], ["P", -95.025 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "54t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2006", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 54, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P43"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P57"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P44"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P45"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P55"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P38"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P125"], "angles" : [119.5932 * degree] }, { "outline" : SPROCKET_POCKETS["P40"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P41"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [-62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [-30 * degree, 150 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [30 * degree, -150 * degree] }, { "outline" : SPROCKET_POCKETS["P126"], "angles" : [57.4459 * degree] }, { "outline" : SPROCKET_POCKETS["P127"], "angles" : [-119.5932 * degree] }, { "outline" : SPROCKET_POCKETS["P128"], "angles" : [-57.4459 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 2.933019 * inch, "height" : 0.133845 * inch, "letters" : [["5", 6.7895 * degree], ["4", 4.757 * degree], ["T", 2.7142 * degree], ["-", 0.0406 * degree], ["#", -2.6786 * degree], ["3", -4.7782 * degree], ["5", -6.8217 * degree], ["W", -177.2874 * degree], ["C", 179.5599 * degree], ["P", 176.919 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T60 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "60t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1996", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 60, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P103"], "angles" : [-149.2289 * degree] }, { "outline" : SPROCKET_POCKETS["P104"], "angles" : [149.2289 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P105"], "angles" : [-28.0561 * degree] }, { "outline" : SPROCKET_POCKETS["P106"], "angles" : [88.0252 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P107"], "angles" : [28.0561 * degree] }, { "outline" : SPROCKET_POCKETS["P108"], "angles" : [-88.0252 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 2.032937 * inch, "height" : 0.134421 * inch, "letters" : [["6", 99.7945 * degree], ["0", 96.8717 * degree], ["T", 93.9131 * degree], ["-", 90.0577 * degree], ["#", 86.1387 * degree], ["2", 83.0967 * degree], ["5", 80.1658 * degree], ["W", -86.0878 * degree], ["C", -90.6347 * degree], ["P", -94.4377 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "60t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2007", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 60, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P67"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P65"], "angles" : [-86.5926 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P68"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P69"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P64"], "angles" : [86.5926 * degree] }, { "outline" : SPROCKET_POCKETS["P62"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P129"], "angles" : [26.648 * degree] }, { "outline" : SPROCKET_POCKETS["P61"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P60"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P63"], "angles" : [-26.648 * degree] }, { "outline" : SPROCKET_POCKETS["P130"], "angles" : [149.4105 * degree] }, { "outline" : SPROCKET_POCKETS["P59"], "angles" : [-149.4105 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 3.290969 * inch, "height" : 0.134215 * inch, "letters" : [["6", 96.0533 * degree], ["0", 94.2422 * degree], ["T", 92.4193 * degree], ["-", 90.0363 * degree], ["#", 87.6122 * degree], ["3", 85.7428 * degree], ["5", 83.9198 * degree], ["W", -87.582 * degree], ["C", -90.393 * degree], ["P", -92.7628 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T66 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "66t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1997", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 66, "clocking" : 2.727 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P21"], "angles" : [-87.6368 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P20"], "angles" : [87.6368 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P23"], "angles" : [27.6766 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P109"], "angles" : [-27.6766 * degree] }, { "outline" : SPROCKET_POCKETS["P15"], "angles" : [149.2757 * degree] }, { "outline" : SPROCKET_POCKETS["P110"], "angles" : [-149.2757 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 2.270349 * inch, "height" : 0.136324 * inch, "letters" : [["6", 98.7591 * degree], ["6", 96.1262 * degree], ["T", 93.5034 * degree], ["-", 90.0518 * degree], ["#", 86.5431 * degree], ["2", 83.8271 * degree], ["5", 81.1882 * degree], ["W", -86.5519 * degree], ["C", -90.5679 * degree], ["P", -93.9729 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "66t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2008", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 66, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P44"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P45"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P79"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P81"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P78"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P43"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P80"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P73"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P40"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P41"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P74"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P77"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P131"], "angles" : [56.7512 * degree] }, { "outline" : SPROCKET_POCKETS["P38"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P76"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [-62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [-30 * degree, 150 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [30 * degree, -150 * degree] }, { "outline" : SPROCKET_POCKETS["P132"], "angles" : [119.6522 * degree] }, { "outline" : SPROCKET_POCKETS["P133"], "angles" : [-56.7512 * degree] }, { "outline" : SPROCKET_POCKETS["P134"], "angles" : [-119.6522 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 3.648986 * inch, "height" : 0.134035 * inch, "letters" : [["6", 5.4515 * degree], ["6", 3.8109 * degree], ["T", 2.1822 * degree], ["-", 0.0451 * degree], ["#", -2.1561 * degree], ["3", -3.8408 * degree], ["5", -5.4917 * degree], ["W", -177.8223 * degree], ["C", 179.6444 * degree], ["P", 177.5065 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T72 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "72t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1998", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 72, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P32"], "angles" : [87.3083 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P30"], "angles" : [-87.3083 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P111"], "angles" : [-27.3544 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P29"], "angles" : [27.3544 * degree] }, { "outline" : SPROCKET_POCKETS["P112"], "angles" : [-149.3166 * degree] }, { "outline" : SPROCKET_POCKETS["P27"], "angles" : [149.3166 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 2.509413 * inch, "height" : 0.135014 * inch, "letters" : [["7", 97.9559 * degree], ["2", 95.5419 * degree], ["T", 93.1702 * degree], ["-", 90.0446 * degree], ["#", 86.8703 * degree], ["2", 84.4133 * degree], ["5", 82.0253 * degree], ["W", -86.8721 * degree], ["C", -90.5116 * degree], ["P", -93.5941 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "72t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2009", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 72, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P69"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P68"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P82"], "angles" : [-86.065 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P67"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P83"], "angles" : [86.065 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P60"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P61"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P135"], "angles" : [-26.1231 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P62"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P85"], "angles" : [26.1231 * degree] }, { "outline" : SPROCKET_POCKETS["P136"], "angles" : [-149.4842 * degree] }, { "outline" : SPROCKET_POCKETS["P87"], "angles" : [149.4842 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 4.006986 * inch, "height" : 0.133679 * inch, "letters" : [["7", 94.9859 * degree], ["2", 93.4746 * degree], ["T", 91.9879 * degree], ["-", 90.0295 * degree], ["#", 88.0371 * degree], ["3", 86.5029 * degree], ["5", 84.9998 * degree], ["W", -88.0124 * degree], ["C", -90.3222 * degree], ["P", -92.2704 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T84 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "84t Aluminum Plate Sprocket (#25 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1999", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 84, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P113"], "angles" : [-149.3853 * degree] }, { "outline" : SPROCKET_POCKETS["P114"], "angles" : [149.3853 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P115"], "angles" : [-26.8333 * degree] }, { "outline" : SPROCKET_POCKETS["P116"], "angles" : [86.7798 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P117"], "angles" : [26.8333 * degree] }, { "outline" : SPROCKET_POCKETS["P118"], "angles" : [-86.7798 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 2.987193 * inch, "height" : 0.13479 * inch, "letters" : [["8", 96.6725 * degree], ["4", 94.668 * degree], ["T", 92.6622 * degree], ["-", 90.0391 * degree], ["#", 87.3703 * degree], ["2", 85.3027 * degree], ["5", 83.3038 * degree], ["W", -87.3669 * degree], ["C", -90.4311 * degree], ["P", -93.0279 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "84t Aluminum Plate Sprocket (#35 Chain, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2010", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 84, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : hxlBore(undefined), "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P88"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P67"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P89"], "angles" : [-85.6751 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P68"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P90"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P69"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P91"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P92"], "angles" : [85.6751 * degree] }, { "outline" : SPROCKET_POCKETS["P93"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P62"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P137"], "angles" : [-25.733 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P61"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P95"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P60"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P96"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P100"], "angles" : [0 * degree, 180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P101"], "angles" : [60 * degree, -120 * degree] }, { "outline" : SPROCKET_POCKETS["P102"], "angles" : [120 * degree, -60 * degree] }, { "outline" : SPROCKET_POCKETS["P97"], "angles" : [25.733 * degree] }, { "outline" : SPROCKET_POCKETS["P138"], "angles" : [-149.5413 * degree] }, { "outline" : SPROCKET_POCKETS["P99"], "angles" : [149.5413 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 4.723035 * inch, "height" : 0.133731 * inch, "letters" : [["8", 94.22 * degree], ["4", 92.9582 * degree], ["T", 91.6878 * degree], ["-", 90.026 * degree], ["#", 88.3489 * degree], ["3", 87.0339 * degree], ["5", 85.7591 * degree], ["W", -88.3143 * degree], ["C", -90.2744 * degree], ["P", -91.9277 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        }
    },
    SprocketBore.ROUNDED_HEX_1_2 : {
        SprocketTeeth.T9 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "9t Steel Double Hub Sprocket (#35 Chain, 1/2\" Rounded Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0976", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 9, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.169 * inch }], "chamfer" : { "axial" : 0.0469 * inch, "radial" : 0.1876 * inch }, "hub" : SPROCKET_HUBS["HUB_35_0_6875_UNFILLETED"], "groove" : { "top" : 0.2656 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.39375 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "roundedDiameter" : 0.543 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "text" : { "face" : 0.26562 * inch, "inner" : 0.275855 * inch, "height" : 0.042198 * inch, "letters" : [["9", 109.8529 * degree], ["T", 102.9744 * degree], ["#", 77.1874 * degree], ["3", 70.5272 * degree], ["5", 63.7596 * degree], ["W", -78.1723 * degree], ["C", -91.3192 * degree], ["P", -103.1956 * degree]] }, "top" : 0.2656 * inch, "bottom" : -0.2656 * inch }
                }
            }
        },
        SprocketTeeth.T12 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "12t Steel Double Hub Sprocket (#25 Chain, 1/2\" Rounded Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0576", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 12, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_6875_UNFILLETED"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.39375 * inch }, "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.5 * inch, "clearance" : 0.002 * inch, "roundedDiameter" : 0.543 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        }
    },
    SprocketBore.HEX_3_8 : {
        SprocketTeeth.T16 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "16t Aluminum Hub Sprocket (#25 Chain, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "217-5833", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 16, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.0312 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["VEX_HUB_25_1"], "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.375 * inch, "clearance" : 0.001 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "top" : 0.055 * inch, "bottom" : -0.3062 * inch }
                }
            }
        },
        SprocketTeeth.T18 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "18t Aluminum Hub Sprocket (#25 Chain, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "217-5834", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.0312 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["VEX_HUB_25_1"], "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.375 * inch, "clearance" : 0.001 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "top" : 0.055 * inch, "bottom" : -0.3062 * inch }
                }
            }
        },
        SprocketTeeth.T22 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "22t Aluminum Hub Sprocket (#25 Chain, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "217-5835", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 22, "clocking" : 8.182 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.0312 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["VEX_HUB_25_1"], "bore" : { "shape" : { "shape" : BoreShape.HEX, "across" : 0.375 * inch, "clearance" : 0.001 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 30 * degree }, "top" : 0.055 * inch, "bottom" : -0.3062 * inch }
                }
            }
        }
    },
    SprocketBore.KEY_8MM : {
        SprocketTeeth.T10 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.STEEL : {
                    SprocketDesign.HUB : { "name" : "10t Steel Double Hub Sprocket (#25 Chain, 8mm Key Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1419", "material" : STEEL, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 10, "clocking" : 18 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11 * inch }], "chamfer" : { "axial" : 0.03 * inch, "radial" : 0.125 * inch }, "hub" : SPROCKET_HUBS["HUB_25_0_5625_UNFILLETED"], "groove" : { "top" : 0.1875 * inch, "width" : 0.0625 * inch, "depth" : 0.03125 * inch, "reach" : 0.33125 * inch }, "bore" : { "shape" : { "shape" : BoreShape.ROUND, "across" : 0.31496 * inch, "clearance" : 0 * inch, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree, "key" : { "width" : 0.07874 * inch, "reach" : 0.19685 * inch } }, "text" : { "face" : 0.1875 * inch, "inner" : 0.171603 * inch, "height" : 0.069121 * inch, "letters" : [["1", -127.5852 * degree], ["0", -143.6357 * degree], ["T", -159.9125 * degree], ["-", 178.5966 * degree], ["#", 159.1328 * degree], ["2", 144.0187 * degree], ["5", 128.09 * degree], ["W", 28.6047 * degree], ["C", -3.2939 * degree], ["P", -31.6733 * degree]] }, "top" : 0.1875 * inch, "bottom" : -0.1875 * inch }
                }
            }
        }
    },
    SprocketBore.SPLINE_XL : {
        SprocketTeeth.T18 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "18t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0980", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 18, "clocking" : 10 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "text" : { "face" : 0.07874 * inch, "inner" : 0.784139 * inch, "height" : 0.130724 * inch, "letters" : [["1", 114.8363 * degree], ["8", 107.0263 * degree], ["T", 99.4103 * degree], ["-", 89.8582 * degree], ["#", 80.4122 * degree], ["3", 73.1146 * degree], ["5", 65.6738 * degree], ["W", -76.9949 * degree], ["C", -91.4403 * degree], ["P", -104.5095 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T24 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "24t Aluminum Plate Sprocket (#25 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0964", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 24, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "text" : { "face" : 0.05906 * inch, "inner" : 0.636555 * inch, "height" : 0.098191 * inch, "letters" : [["2", 156.9475 * degree], ["4", 150.214 * degree], ["T", 143.3159 * degree], ["#", 36.7724 * degree], ["2", 29.8638 * degree], ["5", 23.1011 * degree], ["W", -77.9995 * degree], ["C", -91.3425 * degree], ["P", -103.4026 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            }
        },
        SprocketTeeth.T30 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "30t Aluminum Plate Sprocket (#25 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0965", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 30, "clocking" : 6 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "text" : { "face" : 0.05906 * inch, "inner" : 0.842012 * inch, "height" : 0.131006 * inch, "letters" : [["3", 112.7783 * degree], ["0", 105.8413 * degree], ["T", 98.792 * degree], ["-", 89.887 * degree], ["#", 81.0243 * degree], ["2", 74.0633 * degree], ["5", 67.3033 * degree], ["W", -77.9133 * degree], ["C", -91.3445 * degree], ["P", -103.5096 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            }
        },
        SprocketTeeth.T42 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "42t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0984", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 42, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P33"], "angles" : [119.5086 * degree] }, { "outline" : SPROCKET_POCKETS["P34"], "angles" : [58.4818 * degree] }, { "outline" : SPROCKET_POCKETS["P35"], "angles" : [-58.4818 * degree] }, { "outline" : SPROCKET_POCKETS["P36"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-29.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [-150.9978 * degree] }, { "outline" : SPROCKET_POCKETS["P37"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [31.0476 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [148.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [-119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P38"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P39"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P40"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P41"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P42"], "angles" : [-119.5086 * degree] }, { "outline" : SPROCKET_POCKETS["P43"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P44"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P45"], "angles" : [150 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 2.21728 * inch, "height" : 0.127439 * inch, "letters" : [["4", 8.651 * degree], ["2", 6.0569 * degree], ["T", 3.3586 * degree], ["-", -0.0497 * degree], ["#", -3.4336 * degree], ["3", -6.0058 * degree], ["5", -8.669 * degree], ["W", -175.379 * degree], ["C", 179.4884 * degree], ["P", 174.7889 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T48 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "48t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0985", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 48, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P46"], "angles" : [-149.311 * degree] }, { "outline" : SPROCKET_POCKETS["P47"], "angles" : [149.311 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P48"], "angles" : [-27.3974 * degree] }, { "outline" : SPROCKET_POCKETS["P49"], "angles" : [87.3521 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P50"], "angles" : [27.3974 * degree] }, { "outline" : SPROCKET_POCKETS["P51"], "angles" : [-87.3521 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 2.57516 * inch, "height" : 0.128841 * inch, "letters" : [["4", 97.4492 * degree], ["8", 95.2095 * degree], ["T", 92.8895 * degree], ["-", 89.9547 * degree], ["#", 87.0407 * degree], ["3", 84.8118 * degree], ["5", 82.5356 * degree], ["W", -86.0144 * degree], ["C", -90.4374 * degree], ["P", -94.4847 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T54 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "54t Aluminum Plate Sprocket (#25 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0969", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 54, "clocking" : 3.333 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 1.799039 * inch, "height" : 0.128033 * inch, "letters" : [["5", 100.6364 * degree], ["4", 97.4577 * degree], ["T", 94.1307 * degree], ["-", 89.9389 * degree], ["#", 85.771 * degree], ["2", 82.5286 * degree], ["5", 79.3108 * degree], ["W", -84.282 * degree], ["C", -90.6296 * degree], ["P", -96.3899 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "54t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0986", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 54, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P52"], "angles" : [57.4459 * degree] }, { "outline" : SPROCKET_POCKETS["P53"], "angles" : [119.5932 * degree] }, { "outline" : SPROCKET_POCKETS["P40"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P54"], "angles" : [-57.4459 * degree] }, { "outline" : SPROCKET_POCKETS["P55"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [-119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-29.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [-150.9978 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P37"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [31.0476 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [148.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-180 * degree, 0 * degree] }, { "outline" : SPROCKET_POCKETS["P41"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P38"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P56"], "angles" : [-119.5932 * degree] }, { "outline" : SPROCKET_POCKETS["P57"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P45"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P43"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P44"], "angles" : [90 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 2.93309 * inch, "height" : 0.1287 * inch, "letters" : [["5", 6.537 * degree], ["4", 4.5751 * degree], ["T", 2.5374 * degree], ["-", -0.036 * degree], ["#", -2.5981 * degree], ["3", -4.5531 * degree], ["5", -6.5496 * degree], ["W", -176.5017 * degree], ["C", 179.6137 * degree], ["P", 176.0589 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T60 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "60t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0987", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 60, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P58"], "angles" : [149.4105 * degree] }, { "outline" : SPROCKET_POCKETS["P59"], "angles" : [-149.4105 * degree] }, { "outline" : SPROCKET_POCKETS["P60"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P61"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P62"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P63"], "angles" : [-26.648 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P64"], "angles" : [86.5926 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P65"], "angles" : [-86.5926 * degree] }, { "outline" : SPROCKET_POCKETS["P66"], "angles" : [26.648 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P67"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P68"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P69"], "angles" : [-120 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 3.291081 * inch, "height" : 0.1286 * inch, "letters" : [["6", 95.8206 * degree], ["0", 94.0806 * degree], ["T", 92.264 * degree], ["-", 89.9679 * degree], ["#", 87.6842 * degree], ["3", 85.9426 * degree], ["5", 84.1623 * degree], ["W", -86.8811 * degree], ["C", -90.3452 * degree], ["P", -93.5142 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T66 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "66t Aluminum Plate Sprocket (#25 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0971", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 66, "clocking" : 2.727 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P15"], "angles" : [149.2757 * degree] }, { "outline" : SPROCKET_POCKETS["P16"], "angles" : [-149.2757 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P18"], "angles" : [-27.6766 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P20"], "angles" : [87.6368 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P21"], "angles" : [-87.6368 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P23"], "angles" : [27.6766 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 2.276758 * inch, "height" : 0.128106 * inch, "letters" : [["6", 98.4048 * degree], ["6", 95.88 * degree], ["T", 93.2707 * degree], ["-", 89.9514 * degree], ["#", 86.6561 * degree], ["2", 84.1026 * degree], ["5", 81.559 * degree], ["W", -85.4977 * degree], ["C", -90.4986 * degree], ["P", -95.0738 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "66t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0988", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 66, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P70"], "angles" : [119.6522 * degree] }, { "outline" : SPROCKET_POCKETS["P71"], "angles" : [56.7512 * degree] }, { "outline" : SPROCKET_POCKETS["P72"], "angles" : [-119.6522 * degree] }, { "outline" : SPROCKET_POCKETS["P41"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P73"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [0 * degree, -180 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [148.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [31.0476 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [62.6502 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [117.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P37"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [-150.9978 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-29.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [-149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-30.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-60.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [-119.0721 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [149.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P74"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P75"], "angles" : [-56.7512 * degree] }, { "outline" : SPROCKET_POCKETS["P76"], "angles" : [-150 * degree] }, { "outline" : SPROCKET_POCKETS["P77"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P40"], "angles" : [-90 * degree] }, { "outline" : SPROCKET_POCKETS["P38"], "angles" : [-30 * degree] }, { "outline" : SPROCKET_POCKETS["P78"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P79"], "angles" : [30 * degree] }, { "outline" : SPROCKET_POCKETS["P45"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P80"], "angles" : [150 * degree] }, { "outline" : SPROCKET_POCKETS["P81"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P44"], "angles" : [90 * degree] }, { "outline" : SPROCKET_POCKETS["P43"], "angles" : [30 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 3.649069 * inch, "height" : 0.128948 * inch, "letters" : [["6", 5.2366 * degree], ["6", 3.6597 * degree], ["T", 2.0388 * degree], ["-", -0.0197 * degree], ["#", -2.0909 * degree], ["3", -3.6605 * degree], ["5", -5.2787 * degree], ["W", -177.1868 * degree], ["C", 179.688 * degree], ["P", 176.8283 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T72 : {
            SprocketChain.ANSI_25 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "72t Aluminum Plate Sprocket (#25 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0972", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_25, "teeth" : 72, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.11811 * inch }], "chamfer" : { "axial" : 0.0279 * inch, "radial" : 0.2646 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P27"], "angles" : [149.3166 * degree] }, { "outline" : SPROCKET_POCKETS["P28"], "angles" : [-149.3166 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P29"], "angles" : [27.3544 * degree] }, { "outline" : SPROCKET_POCKETS["P30"], "angles" : [-87.3083 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P31"], "angles" : [-27.3544 * degree] }, { "outline" : SPROCKET_POCKETS["P32"], "angles" : [87.3083 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }], "text" : { "face" : 0.05906 * inch, "inner" : 2.515257 * inch, "height" : 0.129208 * inch, "letters" : [["7", 97.6487 * degree], ["2", 95.3229 * degree], ["T", 92.9552 * degree], ["-", 89.9585 * degree], ["#", 86.9771 * degree], ["2", 84.6532 * degree], ["5", 82.3664 * degree], ["W", -85.9297 * degree], ["C", -90.4477 * degree], ["P", -94.5892 * degree]] }, "top" : 0.059055 * inch, "bottom" : -0.059055 * inch }
                }
            },
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "72t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0989", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 72, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P69"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P68"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P82"], "angles" : [-86.065 * degree] }, { "outline" : SPROCKET_POCKETS["P67"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P83"], "angles" : [86.065 * degree] }, { "outline" : SPROCKET_POCKETS["P60"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P61"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P84"], "angles" : [-26.1231 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P62"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [90 * degree, -90 * degree] }, { "outline" : SPROCKET_POCKETS["P85"], "angles" : [26.1231 * degree] }, { "outline" : SPROCKET_POCKETS["P86"], "angles" : [-149.4842 * degree] }, { "outline" : SPROCKET_POCKETS["P87"], "angles" : [149.4842 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 4.00707 * inch, "height" : 0.12856 * inch, "letters" : [["7", 94.8045 * degree], ["2", 93.351 * degree], ["T", 91.8602 * degree], ["-", 89.964 * degree], ["#", 88.0972 * degree], ["3", 86.6676 * degree], ["5", 85.194 * degree], ["W", -87.4353 * degree], ["C", -90.283 * degree], ["P", -92.8873 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        },
        SprocketTeeth.T84 : {
            SprocketChain.ANSI_35 : {
                SprocketMaterial.ALUMINUM : {
                    SprocketDesign.HUB : { "name" : "84t Aluminum Plate Sprocket (#35 Chain, SplineXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1377", "material" : ALUMINUM_7075, "appearance" : BLACK, "chainType" : ChainType.ANSI_35, "teeth" : 84, "clocking" : 0 * degree, "plates" : [{ "center" : 0 * inch, "thickness" : 0.15748 * inch }], "chamfer" : { "axial" : 0.0411 * inch, "radial" : 0.1644 * inch }, "bore" : { "shape" : { "shape" : BoreShape.SPLINE, "across" : 1.375 * inch, "clearance" : 0 * inch, "splineType" : SplineType.SPLINE_XL, "fit" : Fit.NONE, "parameters" : [], "chamferParameters" : [] } as Bore, "angle" : 0 * degree }, "pockets" : [{ "outline" : SPROCKET_POCKETS["P68"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P25"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P88"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P67"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P89"], "angles" : [-85.6751 * degree] }, { "outline" : SPROCKET_POCKETS["P26"], "angles" : [120 * degree] }, { "outline" : SPROCKET_POCKETS["P90"], "angles" : [180 * degree] }, { "outline" : SPROCKET_POCKETS["P24"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P69"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P91"], "angles" : [-120 * degree] }, { "outline" : SPROCKET_POCKETS["P92"], "angles" : [85.6751 * degree] }, { "outline" : SPROCKET_POCKETS["P61"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P22"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P93"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P62"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P94"], "angles" : [-25.733 * degree] }, { "outline" : SPROCKET_POCKETS["P17"], "angles" : [60 * degree] }, { "outline" : SPROCKET_POCKETS["P95"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P19"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P60"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P96"], "angles" : [-60 * degree] }, { "outline" : SPROCKET_POCKETS["P14"], "angles" : [-90 * degree, 90 * degree] }, { "outline" : SPROCKET_POCKETS["P13"], "angles" : [58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P12"], "angles" : [-58.9524 * degree] }, { "outline" : SPROCKET_POCKETS["P11"], "angles" : [-27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P10"], "angles" : [27.3498 * degree] }, { "outline" : SPROCKET_POCKETS["P9"], "angles" : [0 * degree] }, { "outline" : SPROCKET_POCKETS["P8"], "angles" : [-59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P6"], "angles" : [119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P1"], "angles" : [-180 * degree] }, { "outline" : SPROCKET_POCKETS["P4"], "angles" : [-119.0022 * degree] }, { "outline" : SPROCKET_POCKETS["P3"], "angles" : [120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P2"], "angles" : [-120.0686 * degree] }, { "outline" : SPROCKET_POCKETS["P5"], "angles" : [-150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P0"], "angles" : [150.9279 * degree] }, { "outline" : SPROCKET_POCKETS["P7"], "angles" : [59.9314 * degree] }, { "outline" : SPROCKET_POCKETS["P97"], "angles" : [25.733 * degree] }, { "outline" : SPROCKET_POCKETS["P98"], "angles" : [-149.5413 * degree] }, { "outline" : SPROCKET_POCKETS["P99"], "angles" : [149.5413 * degree] }], "text" : { "face" : 0.07874 * inch, "inner" : 4.723102 * inch, "height" : 0.128658 * inch, "letters" : [["8", 94.0636 * degree], ["4", 92.8441 * degree], ["T", 91.5768 * degree], ["-", 89.9768 * degree], ["#", 88.3846 * degree], ["3", 87.172 * degree], ["5", 85.9223 * degree], ["W", -87.8373 * degree], ["C", -90.2429 * degree], ["P", -92.4423 * degree]] }, "top" : 0.07874 * inch, "bottom" : -0.07874 * inch }
                }
            }
        }
    }
};
