FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * The color a string names: a hex code (see `hexColor`), or red, green, and blue from 0 to 255 with an optional
 * opacity from 0 to 1, apart by commas or spaces, and in `rgb(...)` or `rgba(...)` or not (`77, 77, 77`, `77 77 77`,
 * `rgb(77, 77, 77)`, `rgba(77, 77, 77, 0.5)`); undefined if it names none.
 */
export function parseColor(text is string)
{
    const hex = hexColor(text);
    if (hex != undefined)
    {
        return hex;
    }
    for (var pattern in ["\\s*[rR][gG][bB][aA]?\\s*\\((.*)\\)\\s*", "(.*)"])
    {
        const found = match(text, pattern);
        if (!found.hasMatch)
        {
            continue;
        }
        const channel = "\\s*(\\d{1,3})\\s*";
        const opaque = match(found.captures[1], channel ~ "[,\\s]" ~ channel ~ "[,\\s]" ~ channel);
        const seeThrough = match(found.captures[1], channel ~ "[,\\s]" ~ channel ~ "[,\\s]" ~ channel ~
                    "[,\\s]\\s*(\\d*\\.?\\d+)\\s*");
        const channels = opaque.hasMatch ? opaque : seeThrough;
        if (!channels.hasMatch)
        {
            return undefined;
        }
        var values = [];
        for (var value in subArray(channels.captures, 1, 4))
        {
            const channelValue = stringToNumber(value);
            if (channelValue > 255)
            {
                return undefined;
            }
            values = append(values, channelValue);
        }
        const alpha = opaque.hasMatch ? 1 : stringToNumber(channels.captures[4]);
        if (alpha > 1)
        {
            return undefined;
        }
        return translucent(rgbColor(values[0], values[1], values[2]), alpha);
    }
    return undefined;
}

/**
 * A color made see-through: `alpha` from 0, clear, to 1, opaque.
 */
export function translucent(opaque is Color, alpha is number) returns Color
{
    return color(opaque.red, opaque.green, opaque.blue, alpha);
}

/**
 * A color from red, green, and blue channels, each from 0 to 255.
 */
export function rgbColor(red is number, green is number, blue is number) returns Color
{
    return color(red / 255, green / 255, blue / 255);
}

const HEX_DIGITS = {
        "0" : 0, "1" : 1, "2" : 2, "3" : 3, "4" : 4, "5" : 5, "6" : 6, "7" : 7, "8" : 8, "9" : 9,
        "a" : 10, "b" : 11, "c" : 12, "d" : 13, "e" : 14, "f" : 15,
        "A" : 10, "B" : 11, "C" : 12, "D" : 13, "E" : 14, "F" : 15
    };

/**
 * The color a hex code names, as CSS reads one: 6 digits (`#4D4D4D`) or 3 (`#FFF`, each digit doubled), then optionally
 * the opacity's 2 digits (`#4D4D4D80`) or 1 (`#FFF8`), with or without the `#`, and spaces around it ignored;
 * undefined if it names none.
 */
export function hexColor(code is string)
{
    const found = match(code, "\\s*#?([0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})\\s*");
    if (!found.hasMatch)
    {
        return undefined;
    }
    var digits = splitIntoCharacters(found.captures[1]);
    if (size(digits) <= 4)
    {
        var doubled = [];
        for (var digit in digits)
        {
            doubled = concatenateArrays([doubled, [digit, digit]]);
        }
        digits = doubled;
    }
    var channels = [];
    for (var i = 0; i < size(digits); i += 2)
    {
        channels = append(channels, HEX_DIGITS[digits[i]] * 16 + HEX_DIGITS[digits[i + 1]]);
    }
    const opaque = rgbColor(channels[0], channels[1], channels[2]);
    return size(channels) == 4 ? translucent(opaque, channels[3] / 255) : opaque;
}
