"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const expander_1 = require("./expander");
const input = `
ml-4 bg-blue-500 text-white
hover:(bg-red-400 text-green-100 scale-110)
disabled:(opacity-50 bg-amber-200 cursor-not-allowed)
active:(bg-yellow-400 scale-95)
transition-all
`;
console.log("INPUT:\n" + input);
console.log("\nOUTPUT:\n" + (0, expander_1.expandInAttributeValue)(input));
