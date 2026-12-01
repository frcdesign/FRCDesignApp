FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Checks for FeatureScript tests (`*_test.fs`, run by pytest with the evaluator in fs_eval): each throws a message
 * saying what was wrong when its check fails.
 */

/**
 * Throws `message` unless `condition` is true.
 */
export function expectTrue(condition is boolean, message is string)
{
    if (!condition)
    {
        throw message;
    }
}

/**
 * Throws unless `actual` equals `expected` (as `==` compares them).
 */
export function expectEqual(actual, expected)
{
    if (actual != expected)
    {
        throw "Expected " ~ toString(expected) ~ ", but got " ~ toString(actual);
    }
}

/**
 * Throws unless `actual` equals `expected` as std's `tolerantEquals` compares them, with its tolerances: numbers,
 * lengths, angles, vectors, coordinate systems, planes, lines, transforms.
 */
export function expectTolerantEquals(actual, expected)
{
    if (!tolerantEquals(actual, expected))
    {
        throw "Expected " ~ toString(expected) ~ ", but got " ~ toString(actual);
    }
}

/**
 * How closely what we build has to match a vendor's or FRCDesign's model, where a test reads its measurements: a tenth
 * of a thou, more than accurate enough for robot parts.
 */
export const MODEL_ACCURACY = 0.0001 * inch;

/**
 * Throws unless `actual`, a length or a point, is within `MODEL_ACCURACY` of `measured`, what a model measures it as.
 */
export function expectMatchesModel(actual, measured)
{
    const off = actual is Vector ? norm(actual - measured) : abs(actual - measured);
    if (off > MODEL_ACCURACY)
    {
        throw "Expected " ~ toString(measured) ~ " (a model's), but got " ~ toString(actual);
    }
}

/**
 * Throws unless calling `f` throws. Returns what it threw's message: a `regenError`'s custom message, or what was
 * thrown, as a string.
 */
export function expectThrows(f is function) returns string
{
    try
    {
        f();
    }
    catch (error)
    {
        if (error is map)
        {
            return error.customMessage ?? toString(error.message);
        }
        return toString(error);
    }
    throw "Expected it to throw, but it didn't";
}

/**
 * Throws unless `text` contains `part`.
 */
export function expectContains(text is string, part is string)
{
    if (indexOf(text, part) == -1)
    {
        throw "Expected \"" ~ text ~ "\" to contain \"" ~ part ~ "\"";
    }
}
