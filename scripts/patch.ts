// [patch-1] replace the default command history storage (which is in-memory) of Monaco Editor with a browser localStorage-based one
const commandHistoryStorageJs = `{
  get: (key, _scope, defaultValue) => localStorage.getItem('monaco:' + key) ?? defaultValue,
  getNumber: (key, _scope, defaultValue) => Number(localStorage.getItem('monaco:' + key) ?? defaultValue) || defaultValue,
  store: (key, value) => localStorage.setItem('monaco:' + key, String(value)),
  onWillSaveState: (callback) => {
    window.addEventListener('beforeunload', () => {
      callback({ reason: WillSaveStateReason.SHUTDOWN });
    });
  },
};
`;
{
  const path = "node_modules/monaco-editor-core/esm/vs/platform/quickinput/browser/commandsQuickAccess.js";
  const js = await Bun.file(path).text();
  const arr = js.split("this.storageService = storageService;");
  if (arr.length === 2) {
    await Bun.write(path, arr[0] + "// Added by modern-monaco\nthis.storageService = " + commandHistoryStorageJs + arr[1]);
    console.log("[patch-1]", path.slice("node_modules/".length));
  }
}

// [patch-2] add keybindings for the quick pick navigation on macOS
const registerQuickPickCommandAndKeybindingRulesJS = `
// Added by modern-monaco
if (isMacintosh) {
  registerQuickPickCommandAndKeybindingRule({ id: 'quickInput.Next', primary: 256 /* KeyMod.WinCtrl */ + 44 /* KeyCode.N */, handler: focusHandler(QuickPickFocus.Next) });
  registerQuickPickCommandAndKeybindingRule({ id: 'quickInput.Previous', primary: 256 /* KeyMod.WinCtrl */ + 46 /* KeyCode.P */, handler: focusHandler(QuickPickFocus.Previous) });
}
`;
{
  const path = "node_modules/monaco-editor-core/esm/vs/platform/quickinput/browser/quickInputActions.js";
  const js = await Bun.file(path).text();
  if (!js.includes(registerQuickPickCommandAndKeybindingRulesJS)) {
    await Bun.write(path, js + registerQuickPickCommandAndKeybindingRulesJS);
    console.log("[patch-2]", path.slice("node_modules/".length));
  }
}

// [patch-3] fix type definitions for createModel and getModel to accept `string | URL | Uri` type for the `uri` parameter
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/editor.api.d.ts";
  const diffs = [
    [
      "export function createModel(value: string, language?: string, uri?: Uri): ITextModel;",
      "export function createModel(value: string, language?: string, uri?: string | URL | Uri): ITextModel;",
    ],
    [
      "export function getModel(uri: Uri): ITextModel | null;",
      "export function getModel(uri: string | URL | Uri): ITextModel | null;",
    ],
  ];
  const addon = "\nexport * from './vscode';\n";
  let dts = await Bun.file(path).text();
  let patched = false;
  for (const [search, replace] of diffs) {
    if (!dts.includes(replace)) {
      dts = dts.replace(search, replace);
      patched = true;
    }
  }
  if (!dts.includes(addon)) {
    const pathOrgi = "types/vscode.d.ts";
    const pathDest = "node_modules/monaco-editor-core/esm/vs/editor/vscode.d.ts";
    await Bun.write(pathDest, (await Bun.file(pathOrgi).text()).replace("./monaco.d.ts", "./editor.api.d.ts"));
    dts += addon;
    patched = true;
  }
  if (patched) {
    await Bun.write(path, dts);
    console.log("[patch-3]", path.slice("node_modules/".length));
  }
}

// [patch-4] fix the issue of `maxDigitWidth` not being set correctly in SSR mode
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/common/config/editorOptions.js";
  const js = await Bun.file(path).text();
  const search = "maxDigitWidth: env.fontInfo.maxDigitWidth,";
  const replace = "maxDigitWidth: globalThis.__monaco_maxDigitWidth || env.fontInfo.maxDigitWidth,";
  if (!js.includes(replace)) {
    await Bun.write(path, js.replace(search, replace));
    console.log("[patch-4]", path.slice("node_modules/".length));
  }
}

// [patch-5] fix folding icon size
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/contrib/folding/browser/folding.css";
  const css = await Bun.file(path).text();
  const search = "font-size: 140%;";
  const replace = "font-size: 100%;";
  if (css.includes(search)) {
    await Bun.write(path, css.replace(search, replace));
    console.log("[patch-5]", path.slice("node_modules/".length));
  }
}

// [patch-6] let quick inputs (e.g. the command palette) overflow small editors, and keep them inside the window
const quickInputAreaJs = `// Added by modern-monaco
// The area that quick inputs are laid out in, relative to the editor: at least 600x600 (or the window size) if the editor allows overflow.
const quickInputArea = (editor) => {
  let { width, height } = editor.getLayoutInfo(), top = 0, left = 0;
  const domNode = editor.getDomNode(); // null when the editor has no model
  if (domNode && editor.getRawOptions().allowOverflow !== false) {
    const rect = domNode.getBoundingClientRect(), { innerWidth, innerHeight } = domNode.ownerDocument.defaultView;
    const editorWidth = width;
    width = Math.max(width, Math.min(600, innerWidth));
    height = Math.max(height, Math.min(600, innerHeight));
    // the list takes up to 40% of the height, plus about 60px for the input box
    top = Math.min(0, Math.max(-rect.top, innerHeight - rect.top - height * 0.4 - 60));
    if (width > editorWidth) left = Math.min(0, Math.max(-rect.left, innerWidth - rect.left - width));
  }
  return { top, left, width, height };
};
`;
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/standalone/browser/quickInput/standaloneQuickInputService.js";
  const js = await Bun.file(path).text();
  if (!js.includes(quickInputAreaJs)) {
    const replaces = [
      ["editor.getLayoutInfo()", "quickInputArea(editor)"],
      ["editor.onDidLayoutChange", "Event.map(editor.onDidLayoutChange, () => quickInputArea(editor))"],
      ["let EditorScopedQuickInputService =", quickInputAreaJs + "let EditorScopedQuickInputService ="],
      [
        "const widget = contribution.widget;",
        "const widget = contribution.widget;\nthis._register(this._onShow.event(() => { this.controller.layout(quickInputArea(editor), 0); editor.layoutOverlayWidget(widget); }));",
      ],
      ["this.codeEditor = codeEditor;", "this.codeEditor = codeEditor;\nthis.allowEditorOverflow = true;"],
      // the same layer as `.quick-input-widget`, which can't rise above its container
      ["this.domNode = document.createElement('div');", "this.domNode = document.createElement('div');\nthis.domNode.style.zIndex = '2550';"],
      ["return { preference: { top: 0, left: 0 } };", "const { top, left } = quickInputArea(this.codeEditor);\nreturn { preference: { top, left } };"],
    ];
    await Bun.write(path, replaces.reduce((js, [search, replace]) => js.replaceAll(search, replace), js));
    console.log("[patch-6]", path.slice("node_modules/".length));
  }
}

// [patch-7] fix the position of overflowing overlay widgets on scrolled pages when `fixedOverflowWidgets` is enabled
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/browser/viewParts/overlayWidgets/overlayWidgets.js";
  const js = await Bun.file(path).text();
  const search = "dom.getDomNodePagePosition(this._viewDomNode.domNode)";
  const replace = "this._viewDomNode.domNode.getBoundingClientRect()";
  if (js.includes(search)) {
    await Bun.write(path, js.replace(search, replace));
    console.log("[patch-7]", path.slice("node_modules/".length));
  }
}

// [patch-8] support decorations with a `lineHeight` in diff editors
{
  const dir = "node_modules/monaco-editor-core/esm/vs/editor/browser/widget/diffEditor/components/";
  const patches: [string, [string, string][]][] = [
    ["diffEditorEditors.js", [["clonedOptions.allowVariableLineHeights = false;", ""]]],
    ["diffEditorViewZones/diffEditorViewZones.js", [
      // measure each line, instead of only counting how many times it wraps
      ["if (hasWrapping) {", "const viewModel = editor._getViewModel();\n    if (hasWrapping || viewModel._getCustomLineHeights().length) {"],
      [
        "if (lineCount > 1) {",
        `const firstLine = coordinatesConverter.convertModelPositionToViewPosition(new Position(i, 1)).lineNumber;
            let height = 0;
            for (let j = 0; j < lineCount; j++) height += viewModel.viewLayout.getLineHeightForLineNumber(firstLine + j);
            if (lineCount > 0 && height !== editorLineHeight) {`,
      ],
      ["heightInPx: editorLineHeight * (lineCount - 1)", "heightInPx: height - editorLineHeight"],
      // in the inline view, removed lines take as much room as they do in the hidden original editor
      [
        "heightInPx: result.heightInLines * modLineHeight,",
        "heightInPx: result.heightInLines * modLineHeight + a.originalHeightInPx - a.originalRange.length * modLineHeight,",
      ],
      [
        "const originalModelTokenizationCompleted =",
        `this._register(this._editors.original.onDidChangeLineHeight(() => updateImmediately.schedule()));
        this._register(this._editors.modified.onDidChangeLineHeight(() => updateImmediately.schedule()));
        const originalModelTokenizationCompleted =`,
      ],
    ]],
  ];
  for (const [file, replaces] of patches) {
    const js = await Bun.file(dir + file).text();
    if (js.includes(replaces[0][0])) {
      await Bun.write(dir + file, replaces.reduce((js, [search, replace]) => js.replace(search, replace), js));
      console.log("[patch-8]", (dir + file).slice("node_modules/".length));
    }
  }
}

// [patch-9] wrap the original text again when a diff editor goes from the inline view back to side by side
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/browser/widget/diffEditor/components/diffEditorEditors.js";
  const js = await Bun.file(path).text();
  const search = "result.unicodeHighlight = this._options.editorOptions.get().unicodeHighlight || {};";
  const replace = search + "\nresult.wordWrapOverride2 = this._options.editorOptions.get().wordWrapOverride2;";
  if (!js.includes(replace)) {
    await Bun.write(path, js.replace(search, replace));
    console.log("[patch-9]", path.slice("node_modules/".length));
  }
}

// [patch-10] hide the original text in the inline view of diff editors, where it shows beside the modified text if there are no margins
{
  const path = "node_modules/monaco-editor-core/esm/vs/editor/browser/widget/diffEditor/style.css";
  const css = await Bun.file(path).text();
  const rule = "\n.monaco-diff-editor:not(.side-by-side) .editor.original .lines-content {\n\tvisibility: hidden;\n}\n";
  if (!css.includes(rule)) {
    await Bun.write(path, css + rule);
    console.log("[patch-10]", path.slice("node_modules/".length));
  }
}

// [patch-11] use locale-independent case conversion for menu mnemonics and text transformations
{
  const paths = [
    "node_modules/monaco-editor-core/esm/vs/base/browser/ui/menu/menu.js",
    "node_modules/monaco-editor-core/esm/vs/editor/contrib/linesOperations/browser/linesOperations.js",
    "node_modules/monaco-editor-core/esm/vs/editor/contrib/snippet/browser/snippetParser.js",
  ];
  for (const path of paths) {
    const js = await Bun.file(path).text();
    if (js.includes(".toLocaleLowerCase()") || js.includes(".toLocaleUpperCase()")) {
      const replaced = js
        .replaceAll(".toLocaleLowerCase()", ".toLowerCase()")
        .replaceAll(".toLocaleUpperCase()", ".toUpperCase()");
      await Bun.write(path, replaced);
      console.log("[patch-11]", path.slice("node_modules/".length));
    }
  }
}
