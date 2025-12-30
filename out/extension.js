"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const expander_1 = require("./expander");
function getConfig() {
    const cfg = vscode.workspace.getConfiguration("tailwindGroupedVariants");
    return {
        enabled: cfg.get("enabled", true),
        expandOnType: cfg.get("expandOnType", true),
        expandOnSave: cfg.get("expandOnSave", false),
        attributes: cfg.get("attributes", ["class", "className"]),
    };
}
function buildAttributeRegex(attrs) {
    const attr = attrs
        .map((a) => a.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"))
        .join("|");
    // Build character class dynamically to include ", ', and backtick without embedding a raw backtick
    const backtick = String.fromCharCode(96);
    const quoteClass = "[\"\\'" + backtick + "]";
    const pattern = "(?:\\b(?:" + attr + "))\\s*=\\s*(" + quoteClass + ")([\\s\\S]*?)(\\1)";
    return new RegExp(pattern, "g");
}
function provideEditsForDocument(document, cfg) {
    const text = document.getText();
    const edits = [];
    const regex = buildAttributeRegex(cfg.attributes);
    for (const match of text.matchAll(regex)) {
        const fullMatch = match[0];
        const quote = match[1];
        const value = match[2];
        const startIndex = (match.index ?? 0) + fullMatch.indexOf(quote + value + quote) + 1; // position after opening quote
        const endIndex = startIndex + value.length;
        if (!(0, expander_1.hasGroupedVariants)(value)) {
            continue;
        }
        const expanded = (0, expander_1.expandInAttributeValue)(value);
        if (expanded === value)
            continue;
        const startPos = document.positionAt(startIndex);
        const endPos = document.positionAt(endIndex);
        edits.push(vscode.TextEdit.replace(new vscode.Range(startPos, endPos), expanded));
    }
    return edits;
}
function provideEditsForRange(document, range, cfg) {
    const text = document.getText(range);
    const edits = [];
    const regex = buildAttributeRegex(cfg.attributes);
    for (const match of text.matchAll(regex)) {
        const fullMatch = match[0];
        const quote = match[1];
        const value = match[2];
        const matchStart = match.index ?? 0;
        const startIndex = matchStart + fullMatch.indexOf(quote + value + quote) + 1; // after opening quote
        const endIndex = startIndex + value.length;
        if (!(0, expander_1.hasGroupedVariants)(value))
            continue;
        const expanded = (0, expander_1.expandInAttributeValue)(value);
        if (expanded === value)
            continue;
        const startPos = range.start.translate(0, 0).translate(0, 0);
        const editStart = document.positionAt(document.offsetAt(range.start) + startIndex);
        const editEnd = document.positionAt(document.offsetAt(range.start) + endIndex);
        edits.push(vscode.TextEdit.replace(new vscode.Range(editStart, editEnd), expanded));
    }
    return edits;
}
function activate(context) {
    const cfg = getConfig();
    // Command to expand whole file
    const expandFileCmd = vscode.commands.registerCommand("tailwindGroupedVariants.expandFile", async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
        const doc = editor.document;
        const edits = provideEditsForDocument(doc, getConfig());
        if (edits.length === 0) {
            vscode.window.setStatusBarMessage("Tailwind Grouped Variants: No groups found", 2000);
            return;
        }
        const wsEdit = new vscode.WorkspaceEdit();
        wsEdit.set(doc.uri, edits);
        await vscode.workspace.applyEdit(wsEdit);
        vscode.window.setStatusBarMessage(`Tailwind Grouped Variants: Expanded ${edits.length} group(s)`, 2000);
    });
    context.subscriptions.push(expandFileCmd);
    // Format-on-save provider
    if (cfg.enabled) {
        const languages = [
            "javascript",
            "typescript",
            "javascriptreact",
            "typescriptreact",
            "html",
            "vue",
            "svelte",
        ];
        const formatter = vscode.languages.registerDocumentFormattingEditProvider(languages, {
            provideDocumentFormattingEdits(document) {
                const c = getConfig();
                if (!c.expandOnSave)
                    return [];
                return provideEditsForDocument(document, c);
            },
        });
        context.subscriptions.push(formatter);
        // Only expand when cursor moves OUTSIDE brackets - no on-type triggers at all
        if (cfg.expandOnType) {
            let lastPosition;
            let wasInsideBrackets = false;
            let selectionDebounce;
            const onSelectionChange = vscode.window.onDidChangeTextEditorSelection((event) => {
                try {
                    const c = getConfig();
                    if (!c.enabled || !c.expandOnType)
                        return;
                    const editor = event.textEditor;
                    if (!editor)
                        return;
                    const doc = editor.document;
                    const currentPosition = editor.selection.active;
                    // Check if cursor is currently inside any grouped variant brackets
                    let isInsideBrackets = false;
                    try {
                        const lineText = doc.lineAt(currentPosition.line).text;
                        // Look for any pattern like variant:( ... with cursor inside
                        const bracketPattern = /((?:[\w-]+:)+)\(/g;
                        let match;
                        while ((match = bracketPattern.exec(lineText)) !== null) {
                            const openParenPos = match.index + match[1].length;
                            // Find the corresponding closing paren
                            let closeParenPos = -1;
                            let depth = 1;
                            for (let i = openParenPos + 1; i < lineText.length; i++) {
                                if (lineText[i] === '(')
                                    depth++;
                                if (lineText[i] === ')') {
                                    depth--;
                                    if (depth === 0) {
                                        closeParenPos = i;
                                        break;
                                    }
                                }
                            }
                            // Check if cursor is between open and close paren
                            if (closeParenPos !== -1 &&
                                currentPosition.character > openParenPos &&
                                currentPosition.character <= closeParenPos) {
                                isInsideBrackets = true;
                                break;
                            }
                        }
                    }
                    catch (e) {
                        // Ignore line read errors
                    }
                    // Trigger expansion only when cursor LEAVES the brackets
                    if (wasInsideBrackets && !isInsideBrackets) {
                        if (selectionDebounce)
                            clearTimeout(selectionDebounce);
                        selectionDebounce = setTimeout(async () => {
                            try {
                                const edits = provideEditsForDocument(doc, c);
                                if (edits.length === 0)
                                    return;
                                const wsEdit = new vscode.WorkspaceEdit();
                                wsEdit.set(doc.uri, edits);
                                await vscode.workspace.applyEdit(wsEdit);
                            }
                            catch (innerE) {
                                console.error("Tailwind Grouped Variants inner error:", innerE);
                            }
                        }, 100);
                    }
                    lastPosition = currentPosition;
                    wasInsideBrackets = isInsideBrackets;
                }
                catch (e) {
                    console.error("Tailwind Grouped Variants selection error:", e);
                }
            });
            context.subscriptions.push(onSelectionChange);
        }
        // Expand on save regardless of format-on-save
        const onWillSave = vscode.workspace.onWillSaveTextDocument((event) => {
            const c = getConfig();
            if (!c.expandOnSave)
                return;
            const edits = provideEditsForDocument(event.document, c);
            if (edits.length === 0)
                return;
            event.waitUntil(Promise.resolve(edits));
        });
        context.subscriptions.push(onWillSave);
    }
}
function deactivate() { }
