/**
 * The other vendors' sprockets' weights as they publish them, by part number. WCP's are in its catalog
 * (sprocketTables.ts). The rest of AndyMark's sprockets, and The Thrifty Bot's, publish none.
 */

/** In pounds, from the Weight line of each one's AndyMark product page. */
export const ANDYMARK_POUNDS: Record<string, number> = {
    "am-0505": 0.011,
    "am-3630": 0.06
};

/** In grams, from REV's ION #25 Sprockets and ION #35 Sprockets pages. */
export const REV_GRAMS: Record<string, number> = {
    "REV-21-2014": 12,
    "REV-21-2012": 15,
    "REV-21-2016": 21,
    "REV-21-2017": 15,
    "REV-21-2018": 27,
    "REV-21-2015": 17,
    "REV-21-2019": 27,
    "REV-21-1964": 50,
    "REV-21-1972": 64,
    "REV-21-3370": 72,
    "REV-21-3374": 95,
    "REV-21-3378": 113,
    "REV-21-3382": 127,
    "REV-21-3386": 145,
    "REV-21-3706": 19.22,
    "REV-21-3707": 26.13,
    "REV-21-3708": 31.28,
    "REV-21-3709": 36.91,
    "REV-21-3710": 22.3,
    "REV-21-3711": 28.22,
    "REV-21-3712": 34.88,
    "REV-21-3713": 50.43,
    "REV-21-3714": 17.87,
    "REV-21-3715": 23.87,
    "REV-21-3716": 30.53,
    "REV-21-3717": 46.09,
    "REV-21-3718": 82,
    "REV-21-3719": 99,
    "REV-21-3720": 116,
    "REV-21-3721": 135,
    "REV-21-3722": 139,
    "REV-21-3723": 152,
    "REV-21-3724": 165,
    "REV-21-3725": 179,
    "REV-21-3726": 192,
    "REV-21-3727": 206,
    "REV-21-3728": 219,
    "REV-21-3729": 233,
    "REV-21-3730": 247,
    "REV-21-3731": 259
};
