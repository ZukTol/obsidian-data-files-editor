# Verification

Checked the shared creation workflow on Windows on 2026-12-17.

## Automated checks

`npm run check` passed ESLint, all six test suites, TypeScript, and the production build.
Menu callback tests cover registration, destinations, numbering, rapid requests, collisions,
failures, routing, keyboard naming, and focus after navigation.

## Obsidian test vault

Reloaded the production plugin in Obsidian desktop 1.15.1. Used the Obsidian CLI to exercise
the file explorer menu, keyboard events, and text insertion in the running application.

- TXT, JSON, JSON Lines, XML, and YAML reused the active tab. Each opened empty with the
  basename selected. Typing a name and pressing Enter focused CodeMirror. Typed content
  saved and survived reopening without the name field.
- Invalid JSON Lines produced a validation notice and left the previous valid records on disk.
- Enter kept the suggested name. Escape discarded a draft. A duplicate name allowed correction.
  A case-only rename succeeded. Switching tabs during a delayed rename preserved focus.
- An existing file and folder forced `Untitled 2.xml`. Pinning every document tab opened a
  new active tab and preserved the pinned tabs. Existing XSD and YML opened in TXT and YAML.
- With JSON loading disabled, creation still called `openFile` with `active: true`. Obsidian
  left the destination tab empty. The file existed and the plugin showed no name field.
  Restored the settings and tabs and removed the test files.

## API compatibility

The [design](design.md) links to the public API references. The table also uses the local
history of the official [Obsidian declarations](https://github.com/obsidianmd/obsidian-api/blob/6b2138aa28fb6d6f58f78e6fabec02186fdc0f82/obsidian.d.ts)
for members with no introduction version on their reference page.

| API | Documented version or earliest declaration found |
| --- | --- |
| `Vault.create`, `Vault.adapter`, `WorkspaceLeaf.openFile` | 0.9.7 |
| `DataAdapter.exists` | 0.9.7, sensitivity optional since 0.9.20 |
| `normalizePath` | 0.9.11 |
| `Workspace.getActiveViewOfType` | 0.9.16 |
| `TextFileView.onUnloadFile` | 0.10.12 |
| `ItemView.contentEl`, `FileManager.renameFile` | 0.11.0 declarations |
| `Vault.getAbstractFileByPath` | 0.11.11 |
| `OpenViewState.active` | 0.14.5 |
| `Workspace.getLeaf(false)` with the tab overload | 0.16.0 |

The project type-checked against both the installed 1.4.11 declarations and the 0.16.0
declarations substituted in memory. No newer activation API was needed. Plugin 1.5.0 still
maps to 0.16.0 in `versions.json`. No release version was assigned. Runtime behavior on
0.16.0, mobile devices, and pop-out windows remains unverified.
