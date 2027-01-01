import type { InputBoxOptions, QuickPickItem, QuickPickOptions } from "monaco-editor-core";
import { editor, languages, Uri } from "monaco-editor-core";
import { IQuickInputService } from "monaco-editor-core/esm/vs/platform/quickinput/common/quickInput";
import { StandaloneServices } from "monaco-editor-core/esm/vs/editor/standalone/browser/standaloneServices";
import languageConfigurations from "../language-configurations.json" with { type: "json" };

const defaultEditorOptions: editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  minimap: { enabled: false },
  stickyScroll: { enabled: false },
  scrollBeyondLastLine: false,
};

const { create, createModel, getModel } = editor;

// override monoaco editor APIs.
Object.assign(editor, {
  create: (
    container: HTMLElement,
    options?: editor.IStandaloneEditorConstructionOptions,
  ): editor.IStandaloneCodeEditor => {
    if (options?.model !== undefined) {
      return create(container, { ...defaultEditorOptions, ...options });
    }
    // Monaco would create a model without a file extension in its URI, which the TypeScript worker can't load.
    const model = editor.createModel(options?.value ?? "", options?.language || "plaintext");
    const codeEditor = create(container, { ...defaultEditorOptions, ...options, model });
    // let the editor dispose the model, as it does with the models it creates itself
    Reflect.set(codeEditor, "_ownsModel", true);
    return codeEditor;
  },
  createModel: (
    value: string,
    language?: string,
    uri?: string | URL | Uri,
  ) => {
    uri = normalizeUri(uri);
    if (!language && uri) {
      // @ts-expect-error `getLanguageIdFromUri` is injected by modern-monaco
      language = MonacoEnvironment.getLanguageIdFromUri?.(uri);
    }
    if (!uri) {
      // @ts-expect-error `getExtnameFromLanguageId` is injected by modern-monaco
      const extname = MonacoEnvironment.getExtnameFromLanguageId?.(language) ?? "txt";
      const uuid = Math.round((Date.now() + Math.random()) * 1000).toString(36);
      uri = Uri.file(`/.inmemory/${uuid}.${extname}`);
    }
    return createModel(value, language, uri);
  },
  getModel: (uri: string | URL | Uri) => {
    return getModel(normalizeUri(uri)!);
  },
});

export enum InputBoxValidationSeverity {
  Info = 1,
  Warning = 2,
  Error = 3,
}

export enum QuickPickItemKind {
  Separator = -1,
  Default = 0,
}

// showInputBox has same signature as vscode.window.showInputBox
// @see https://code.visualstudio.com/api/references/vscode-api#window.showInputBox
export function showInputBox(options: InputBoxOptions = {}) {
  const { placeHolder, title, value, password, ignoreFocusOut, validateInput, prompt } = options;
  const quickInputService = StandaloneServices.get(IQuickInputService);
  const box = quickInputService.createInputBox();
  const validateValue = validateInput
    ? (value: string) => {
      const p = validateInput(value);
      if (p instanceof Promise) {
        box.busy = true;
        return p.then((v) => {
          box.busy = false;
          return v;
        });
      }
      return p;
    }
    : undefined;
  if (title) {
    box.title = title;
  }
  if (value) {
    box.value = value;
  }
  if (placeHolder) {
    box.placeholder = placeHolder;
  }
  if (prompt) {
    box.prompt = prompt;
  }
  if (password) {
    box.password = true;
  }
  if (ignoreFocusOut) {
    box.ignoreFocusOut = true;
  }
  if (validateInput) {
    box.onDidChangeValue(async (value: string) => {
      const validation = value ? await validateValue!(value) : "";
      if (validation) {
        if (typeof validation === "string") {
          box.validationMessage = validation;
          box.severity = 3;
        } else {
          box.validationMessage = validation.message;
          box.severity = validation.severity;
        }
      } else {
        box.validationMessage = "";
        box.severity = 0;
      }
    });
  }
  box.show();
  return new Promise<string>((resolve) => {
    box.onDidAccept(async () => {
      if (!validateInput || !(await validateValue!(box.value))) {
        resolve(box.value);
        box.dispose();
      }
    });
  });
}

// showQuickPick has same signature as vscode.window.showQuickPick
// @see https://code.visualstudio.com/api/references/vscode-api#window.showQuickPick
export function showQuickPick(items: any[], options: QuickPickOptions = {}) {
  const { placeHolder, title, ignoreFocusOut, matchOnDescription, matchOnDetail, canPickMany, onDidSelectItem, prompt } = options;
  const quickInputService = StandaloneServices.get(IQuickInputService);
  const pick = quickInputService.createQuickPick();
  if (title) {
    pick.title = title;
  }
  if (placeHolder) {
    pick.placeholder = placeHolder;
  }
  if (prompt) {
    pick.prompt = prompt;
  }
  if (ignoreFocusOut) {
    pick.ignoreFocusOut = true;
  }
  if (matchOnDescription) {
    pick.matchOnDescription = true;
  }
  if (matchOnDetail) {
    pick.matchOnDetail = true;
  }
  if (canPickMany) {
    pick.canSelectMany = true;
  }
  if (items instanceof Promise) {
    pick.busy = true;
    items.then((items) => {
      pick.items = items.map(convertPickItem);
      pick.busy = false;
    });
  } else if (Array.isArray(items)) {
    pick.items = items.map(convertPickItem);
  }
  if (onDidSelectItem) {
    pick.onDidChangeActive((v) => {
      v.forEach((item) => {
        onDidSelectItem(convertPickItem(item?.plainMode ? item.label : item));
      });
    });
  }
  pick.show();
  return new Promise<any>((resolve) => {
    pick.onDidAccept(() => {
      if (canPickMany) {
        resolve(pick.selectedItems.map(item => item.plainMode ? item.label : item));
      } else {
        let selectedItem = pick.selectedItems[0];
        resolve(selectedItem?.plainMode ? selectedItem.label : selectedItem);
      }
      pick.dispose();
    });
  });
}

export const languageConfigurationAliases: Record<string, string> = {
  "jsx": "javascript",
  "tsx": "typescript",
};

export function convertVscodeLanguageConfiguration(config: any): languages.LanguageConfiguration {
  const { indentationRules, folding, wordPattern, onEnterRules, surroundingPairs, autoClosingPairs } = config;
  if (folding?.markers) {
    toRegexp(folding.markers, "start", "end");
  }
  if (wordPattern) {
    toRegexp(config, "wordPattern");
  }
  if (indentationRules) {
    toRegexp(
      indentationRules,
      "increaseIndentPattern",
      "decreaseIndentPattern",
      "indentNextLinePattern",
      "unIndentedLinePattern",
    );
  }
  if (onEnterRules) {
    for (const rule of onEnterRules) {
      toRegexp(rule, "beforeText", "afterText", "previousLineText");
      if (typeof rule.action?.indent === "string") {
        rule.action.indentAction = ["none", "indent", "indentOutdent", "outdent"].indexOf(rule.action.indent);
        delete rule.action.indent;
      }
    }
  }
  if (autoClosingPairs) {
    // convert ['"', '"'] -> { open: '"', close: '"' }
    config.autoClosingPairs = autoClosingPairs.map((v) => Array.isArray(v) ? ({ open: v[0], close: v[1] }) : v);
  }
  if (surroundingPairs) {
    // convert ['"', '"'] -> { open: '"', close: '"' }
    config.surroundingPairs = surroundingPairs.map((v) => Array.isArray(v) ? ({ open: v[0], close: v[1] }) : v);
  }
  return config;
}

function toRegexp(obj: any, ...keys: string[]) {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string") {
      obj[key] = new RegExp(value);
    } else if (typeof value === "object" && value !== null && !(value instanceof RegExp) && typeof value.pattern === "string") {
      obj[key] = new RegExp(value.pattern, value.flags);
    }
  }
}

function normalizeUri(uri?: string | URL | Uri) {
  if (typeof uri === "string" || uri instanceof URL) {
    const url = new URL(uri, "file:///");
    uri = Uri.from({
      scheme: url.protocol.slice(0, -1),
      authority: url.host,
      path: decodeURIComponent(url.pathname),
      query: url.search.slice(1),
      fragment: url.hash.slice(1),
    });
  }
  return uri;
}

function convertPickItem(item: string | QuickPickItem) {
  if (typeof item === "string") {
    return { type: "item", label: item, plainMode: true };
  }
  if (item.kind === QuickPickItemKind.Separator) {
    return { type: "separator", ...item };
  }
  return item;
}

export function createEditorWorkerMain(): Worker {
  const workerUrl: URL = new URL("./editor-worker-main.mjs", import.meta.url);
  // create a blob url for cross-origin workers if the url is not same-origin
  if (workerUrl.origin !== location.origin) {
    return new Worker(
      URL.createObjectURL(new Blob([`import "${workerUrl.href}"`], { type: "application/javascript" })),
      { type: "module", name: "editor-worker-main" },
    );
  }
  return new Worker(workerUrl, { type: "module", name: "editor-worker-main" });
}

export * from "monaco-editor-core";
export { languageConfigurations };
