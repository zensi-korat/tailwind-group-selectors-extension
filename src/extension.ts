import * as vscode from "vscode";
import { expandInAttributeValue, hasGroupedVariants } from "./expander";

function getConfig() {
  const cfg = vscode.workspace.getConfiguration("tailwindGroupedVariants");
  return {
    enabled: cfg.get<boolean>("enabled", true),
    expandOnType: cfg.get<boolean>("expandOnType", true),
    expandOnSave: cfg.get<boolean>("expandOnSave", false),
    attributes: cfg.get<string[]>("attributes", ["class", "className"]),
  };
}

function buildAttributeRegex(attrs: string[]): RegExp {
  const attr = attrs
    .map((a) => a.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"))
    .join("|");
  // Build character class dynamically to include ", ', and backtick without embedding a raw backtick
  const backtick = String.fromCharCode(96);
  const quoteClass = "[\"\\'" + backtick + "]";
  const pattern =
    "(?:\\b(?:" + attr + "))\\s*=\\s*(" + quoteClass + ")([\\s\\S]*?)(\\1)";
  return new RegExp(pattern, "g");
}

function provideEditsForDocument(
  document: vscode.TextDocument,
  cfg: ReturnType<typeof getConfig>
): vscode.TextEdit[] {
  const text = document.getText();
  const edits: vscode.TextEdit[] = [];
  const regex = buildAttributeRegex(cfg.attributes);
  for (const match of text.matchAll(regex)) {
    const fullMatch = match[0];
    const quote = match[1];
    const value = match[2];
    const startIndex =
      (match.index ?? 0) + fullMatch.indexOf(quote + value + quote) + 1; // position after opening quote
    const endIndex = startIndex + value.length;

    if (!hasGroupedVariants(value)) {
      continue;
    }

    const expanded = expandInAttributeValue(value);
    if (expanded === value) continue;
    const startPos = document.positionAt(startIndex);
    const endPos = document.positionAt(endIndex);
    edits.push(
      vscode.TextEdit.replace(new vscode.Range(startPos, endPos), expanded)
    );
  }
  return edits;
}

function provideEditsForRange(
  document: vscode.TextDocument,
  range: vscode.Range,
  cfg: ReturnType<typeof getConfig>
): vscode.TextEdit[] {
  const text = document.getText(range);
  const edits: vscode.TextEdit[] = [];
  const regex = buildAttributeRegex(cfg.attributes);
  for (const match of text.matchAll(regex)) {
    const fullMatch = match[0];
    const quote = match[1];
    const value = match[2];
    const matchStart = match.index ?? 0;
    const startIndex =
      matchStart + fullMatch.indexOf(quote + value + quote) + 1; // after opening quote
    const endIndex = startIndex + value.length;

    if (!hasGroupedVariants(value)) continue;

    const expanded = expandInAttributeValue(value);
    if (expanded === value) continue;
    const startPos = range.start.translate(0, 0).translate(0, 0);
    const editStart = document.positionAt(
      document.offsetAt(range.start) + startIndex
    );
    const editEnd = document.positionAt(
      document.offsetAt(range.start) + endIndex
    );
    edits.push(
      vscode.TextEdit.replace(new vscode.Range(editStart, editEnd), expanded)
    );
  }
  return edits;
}

export function activate(context: vscode.ExtensionContext) {
  const cfg = getConfig();

  // Command to expand whole file
  const expandFileCmd = vscode.commands.registerCommand(
    "tailwindGroupedVariants.expandFile",
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      const doc = editor.document;
      const edits = provideEditsForDocument(doc, getConfig());
      if (edits.length === 0) {
        vscode.window.setStatusBarMessage(
          "Tailwind Grouped Variants: No groups found",
          2000
        );
        return;
      }
      const wsEdit = new vscode.WorkspaceEdit();
      wsEdit.set(doc.uri, edits);
      await vscode.workspace.applyEdit(wsEdit);
      vscode.window.setStatusBarMessage(
        `Tailwind Grouped Variants: Expanded ${edits.length} group(s)`,
        2000
      );
    }
  );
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

    const formatter = vscode.languages.registerDocumentFormattingEditProvider(
      languages,
      {
        provideDocumentFormattingEdits(document) {
          const c = getConfig();
          if (!c.expandOnSave) return [];
          return provideEditsForDocument(document, c);
        },
      }
    );
    context.subscriptions.push(formatter);

    // Only expand when cursor moves OUTSIDE brackets - no on-type triggers at all
    if (cfg.expandOnType) {
      let lastPosition: vscode.Position | undefined;
      let wasInsideBrackets: boolean = false;
      let selectionDebounce: NodeJS.Timeout | undefined;

      const onSelectionChange = vscode.window.onDidChangeTextEditorSelection(
        (event) => {
          try {
            const c = getConfig();
            if (!c.enabled || !c.expandOnType) return;
            const editor = event.textEditor;
            if (!editor) return;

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
                  if (lineText[i] === "(") depth++;
                  if (lineText[i] === ")") {
                    depth--;
                    if (depth === 0) {
                      closeParenPos = i;
                      break;
                    }
                  }
                }

                // Check if cursor is between open and close paren
                if (
                  closeParenPos !== -1 &&
                  currentPosition.character > openParenPos &&
                  currentPosition.character <= closeParenPos
                ) {
                  isInsideBrackets = true;
                  break;
                }
              }
            } catch (e) {
              // Ignore line read errors
            }

            // Trigger expansion only when cursor LEAVES the brackets
            if (wasInsideBrackets && !isInsideBrackets) {
              if (selectionDebounce) clearTimeout(selectionDebounce);

              selectionDebounce = setTimeout(async () => {
                try {
                  const edits = provideEditsForDocument(doc, c);
                  if (edits.length === 0) return;

                  const wsEdit = new vscode.WorkspaceEdit();
                  wsEdit.set(doc.uri, edits);
                  await vscode.workspace.applyEdit(wsEdit);
                } catch (innerE) {
                  console.error(
                    "Tailwind Grouped Variants inner error:",
                    innerE
                  );
                }
              }, 100);
            }

            lastPosition = currentPosition;
            wasInsideBrackets = isInsideBrackets;
          } catch (e) {
            console.error("Tailwind Grouped Variants selection error:", e);
          }
        }
      );
      context.subscriptions.push(onSelectionChange);
    }

    // Expand on save regardless of format-on-save
    const onWillSave = vscode.workspace.onWillSaveTextDocument((event) => {
      const c = getConfig();
      if (!c.expandOnSave) return;
      const edits = provideEditsForDocument(event.document, c);
      if (edits.length === 0) return;
      event.waitUntil(Promise.resolve(edits));
    });
    context.subscriptions.push(onWillSave);
  }
}

export function deactivate() {}
