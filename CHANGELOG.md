# Changelog

## Unreleased

- Fix missing language features, and `Could not find source file: 'inmemory://model/1'` errors, for editors created with `value` and `language` instead of a model (#56)

## v0.5.1

- Let the command palette and other quick inputs extend beyond small editors, and keep them inside the window. Set the editor option `allowOverflow: false` for the previous behavior. If a small editor's parent has `overflow: hidden`, the parent clips the list and may scroll the input box out of view: set `fixedOverflowWidgets: true` or `allowOverflow: false` there
- Fix the position of overflowing overlay widgets on scrolled pages when `fixedOverflowWidgets` is enabled
- Fix `uri.with is not a function` errors, such as in diff editors, for models created without a URI
- Set the `typescript` peer dependency to `^6.0.0`. TypeScript 7's main module has no language service, so loading modern-monaco from esm.sh failed to start the TypeScript worker
- Support decorations with a `lineHeight` in diff editors, and keep both sides aligned
- Fix the original text not wrapping after a diff editor goes from the inline view back to side by side
- Fix a sliver of the original text showing in the inline view of diff editors without margins
- Show the command palette and other quick inputs above the rest of the page
- Fix menu shortcuts and case conversion in browsers set to Turkish (#69)

## v0.5.0

- Support loading themes at runtime via `loadTheme(theme)` (#67)
- Allow sharing a Shiki `Highlighter` between Monaco and external highlighting via `InitOptions.highlighter`, add `ShikiInitOptions.engine`, and publish TypeScript types for `modern-monaco/shiki` (`types/shiki.d.ts`) (#71)
- Load Oniguruma from binary `dist/onig.wasm` (exported as `modern-monaco/onig.wasm`) instead of base64-inlined JS (#70)
- Upgrade `monaco-editor-core` to 0.57.0 (#68)
- Fix TypeScript LSP `openModel()` switching the editor's active model when resolving imports (#65)
- Fix TypeScript LSP failing to resolve types for modules behind an HTTP redirect (#64)

## v0.4.2

- Fix `normalizeColor` (#61)
- Upgrade `@shikijs/core` and `@shikijs/engine-oniguruma` to 4.1.0

## v0.4.1

- Upgrade `typescript` to 6.0.3 and set peer dependency to `>= 6.0.0`
- Upgrade `@shikijs/core` and `@shikijs/engine-oniguruma` to 4.0.2
- Upgrade `tm-grammars` to 1.31.15 and `tm-themes` to 1.12.2
- Update `language-configurations.json`

## v0.4.0

- Introduce `diagnosticsOptions` option for lsp (#59)
  ```js
  lazy({
    lsp: {
      css: {
        diagnosticsOptions: {
          // filter out unknown property errors
          filter: (diagnostic) => diagnostic.code !== "unknownProperty"
        }
      },
      json: {
        diagnosticsOptions: {
          // disable syntax and semantic validation
          validate: false
        }
      },
      typescript: {
        diagnosticsOptions: {
          // ignore type not found errors (code 2307)
          codesToIgnore: [2307],
        }
      }
    }
  })
  ```
- Add `importMapCodeLens` option for html and json lsp that allows you to disable the import map code lens (default is enabled) (#58)
- Upgrade `@esm.sh/import-map` to 0.4.0
- Upgrade `shiki` to 4.0.0
- Upgrade `tm-grammars` to 1.31.2
- Upgrade `tm-themes` to 1.12.1
- Upgrade `vscode-css-languageservice` to 6.3.10
- Upgrade `vscode-html-languageservice` to 5.6.2
- Upgrade `vscode-json-languageservice` to 5.7.2

## v0.3.8

- Patch `monaco-editor-core` to allow paste via contextmenu action (#54)
- Upgrade `shiki` to 3.22.0
- Upgrade `tm-grammars` to 1.30.8
- Upgrade `tm-themes` to 1.11.1

### v0.3.7

- Add support for multiple themes (#53)
- Deprecate `theme` option in favor of `defaultTheme` and `themes` (#53)
- Update `shiki` to 3.21.0
- Update `tm-grammars` to 1.28.0
- Update `tm-themes` to 1.10.15
- Update `vscode-css-languageservice` to 6.3.9
- Update `vscode-html-languageservice` to 5.6.1
- Update `vscode-json-languageservice` to 5.7.1

## v0.3.6

- Update `sideEffects: ["dist/index.mjs"]` in package.json (#48)
- Update import statements to use `webpackIgnore` annotation (#47)

## v0.3.5

- Add `dataProviders` option to `LSPConfig.css`
- Add `hideEndTagSuggestions` option to `LSPConfig.html`
- Update options of `LSPConfig.json`
  ```ts
  export interface JSONLanguageConfig {
    /** By default, the validator will return syntax and semantic errors. Set to false to disable the validator. */
    validate?: boolean;
    /** Defines whether comments are allowed or not. Default is disallowed. */
    allowComments?: boolean;
    /** A list of known schemas and/or associations of schemas to file names. */
    schemas?: JSONSchemaSource[];
    /** The severity of reported comments. Default is "error". */
    comments?: SeverityLevel;
    /** The severity of reported trailing commas. Default is "error". */
    trailingCommas?: SeverityLevel;
    /** The severity of problems from schema validation. Default is "warning". */
    schemaValidation?: SeverityLevel;
    /** The severity of problems that occurred when resolving and loading schemas. Default is "warning". */
    schemaRequest?: SeverityLevel;
  }
  ```

## v0.3.4

- Use bun as the scripts runner
- Validate and normalize `theme` option
- Fix normalizeColor function (close #45)

## v0.3.3

- Fix `theme` option for `init` funtion
- Fix creating nested directories using default FS (#43 by @xkcm)

## v0.3.2

- Upgrade shiki to 3.17.0
- Fix typescript import from CDN

## v0.3.1

- lsp: Fix "Cannot destructure property 'editor' of 'monaco' as it is undefined."

## v0.3.0

- Fix CDN loading
- Upgrade monaco-editor-core to 0.55.1
- Fix custom theme names and custom theme objects (#42 by @hybridherbst)

## v0.2.2

- Fix missing colon in protocol check (#30 by @ayu-exorcist)
- Loading monaco-editor-core and builtin lsp from esm.sh CDN (#28)

## v0.2.1

- Fix package exports.

## v0.2.0

- lsp: Fix path/url complete (#16)
- shiki: load plaintext TMGrammer (#19 by @undefined-moe)
- workspace: allow file quick view without writing to fs (#20 by @undefined-moe)
- chore: fix production usage with bundlers (fix #14, fix #15) (#22 by @undefined-moe)
- chore: Upgrade monaco-editor-core to 0.53.0 (#25)

## v0.1.9

- Fix builtin syntaxes loading
- Fix tm-grammars registry
- Upgrade shiki to 3.12.2

## v0.1.8

- Prevent duplicate custom element registration and model creation for better HMR DX (#9 by @rhzone)

## v0.1.7

- Fix shiki theme loader

## v0.1.6

- Fix node.js panic with invalid theme-id

## v0.1.5

- Fix SSR code sync on client side
- Fix SSR with `fontFamily` option
- Use `file://` protocol for unnamed model
- Add SSR demo link by @pi0: https://modern-monaco-demo.vercel.app/

## v0.1.4

- Fix `RenderOptions` types

## v0.1.3

- types(**BREAKING**): rename customFs to customFS
- types: remove server option of WorkspaceInit

## v0.1.2

- Fix workspace file initiating for custom file system
- Upgrade shiki to 3.11.0

## v0.1.1

- feat: Add customFs option for Workspace (#5 by @yzuyr)
  ```ts
  import { lazy, type FileSystem, Workspace } from "modern-monaco";

  class CustomFileSystem implements FileSystem {
    // Custom FileSystem implementation
  }

  const workspace = new Workspace({
    customFS: new CustomFileSystem(),
  });
  ```
- feat: Add standalone state db

## v0.1.0

first release
