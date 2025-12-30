"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expandGroupedVariants = expandGroupedVariants;
exports.hasGroupedVariants = hasGroupedVariants;
exports.expandInAttributeValue = expandInAttributeValue;
function expandGroupedVariants(input) {
    // Matches variant chains like "hover:(...)" or "sm:hover:(...)"
    // Group 1: variant chain including trailing ':'
    // Group 2: inner classes - complete classes only, NO trailing space, properly closed
    // Pattern: variant:( class1 class2 ) - must NOT end with space
    const regex = /(?<![\w-])((?:[\w-]+:)+)\(([a-zA-Z0-9-]+(?:\s+[a-zA-Z0-9-]+)*)\)(?!\s*\w)/g;
    return input.replace(regex, (_, chain, inner) => {
        // Trim and split the inner content by whitespace
        const classes = inner
            .split(/\s+/)
            .map((c) => c.trim())
            .filter(Boolean);
        // Only expand if there are actual classes
        if (classes.length === 0) {
            return _;
        }
        const expanded = classes.map((c) => `${chain}${c}`).join(" ");
        return expanded;
    });
}
function hasGroupedVariants(input) {
    // Only detect properly closed groups with complete class tokens and no trailing space
    const regex = /(?<![\w-])((?:[\w-]+:)+)\(([a-zA-Z0-9-]+(?:\s+[a-zA-Z0-9-]+)*)\)(?!\s*\w)/;
    return regex.test(input);
}
function expandInAttributeValue(value) {
    // Make expansion idempotent by only acting on parentheses syntax
    return expandGroupedVariants(value);
}
