FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * `definition` with each of `parameters`, a level of `entries` each, set to the option it stands for (see
 * `resolveOption`), and what they make (`made`); or the first parameter nothing is made in (`unmade`).
 */
export function resolveChoices(entries is map, definition is map, parameters is array) returns map
{
    return resolveChoices(entries, definition, parameters, function(level is map, value)
        {
            return resolveOption(level, value);
        });
}

/**
 * `resolveChoices`, with `resolver(entries, value)` picking the option of each level an input stands for.
 */
export function resolveChoices(entries is map, definition is map, parameters is array, resolver is function) returns map
{
    var level = entries;
    for (var parameter in parameters)
    {
        const option = resolver(level, definition[parameter]);
        if (option == undefined)
        {
            return { "unmade" : parameter };
        }
        definition[parameter] = option;
        level = level[option];
    }
    return { "definition" : definition, "made" : level };
}

/**
 * The option of `entries` an input holding `value` stands for: `value` where it's made, or else the one option made.
 * A part set's configuration hides an input where only one of its options is made, and a hidden input keeps whatever
 * it was last set to.
 */
export function resolveOption(entries is map, value)
{
    if (entries[value] != undefined)
    {
        return value;
    }
    return size(entries) == 1 ? keys(entries)[0] : undefined;
}
