# Design

## Context

See the [proposal](proposal.md) for the user workflow and the
[spec delta](specs/data-file-editing/spec.md) for acceptance criteria. The shared file-menu handler
in `src/main.ts` resolves the destination for every creation command. TXT, JSON, JSON Lines, and
YAML editors share `BaseView`, which owns CodeMirror and delegates persistence to `TextFileView`.
`TxtView` also serves XML and XSD, and `YamlView` serves YAML and YML.

The manifest declares Obsidian `0.16.0` as the minimum and supports mobile. The installed
`obsidian` declarations are version `1.4.11`. API references below point to the local
documentation snapshot at commit `663ebfc61060c22e85e0af12e681f63aa74b99bd`.

## Goals / Non-Goals

- Keep creation and tab selection in the menu flow. Give the opened plugin view ownership of its
  naming session and editor focus through `BaseView`.
- Keep extension routing, saved settings keys, and editor save semantics. Use the public view
  API for the naming field.

## Decisions

### Use existing creation settings for all supported extensions

Register XSD alongside XML when `doCreateXml` is enabled, and YML alongside YAML when
`doCreateYaml` is enabled. Update the setting labels to show both extensions. These pairs
already share load settings and editors. Separate creation toggles would add persisted options
and another set of startup gates.

### Allocate default names in the shared creation path

Reuse the existing context-menu destination and normalized path helper. Generate candidates for
the selected extension, check vault entries and adapter existence, and create the first free
candidate with `Vault.create(path, "")`. The vault lookup is case-sensitive. The adapter check
can identify unindexed entries and collisions on case-insensitive file systems. Serialize
allocation and creation within the plugin so rapid menu clicks produce distinct files. If
creation fails and the candidate has become occupied, check the next candidate. Surface other
errors through the current notice path.
[Vault.getAbstractFileByPath](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/Vault/getAbstractFileByPath.md)
[DataAdapter.exists](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/DataAdapter/exists.md)
[Vault.create](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/Vault/create.md)

### Open through Obsidian's normal tab selection

Select the leaf with `workspace.getLeaf(false)` and await `leaf.openFile(file, { active: true })`.
Obsidian selects a navigable leaf and creates one if none is available. Opening the file through
the host lets it choose the registered editor. Calling the options overload of
`setActiveLeaf` to focus the tab would introduce an API documented since `0.16.3`.
[Workspace.getLeaf](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/Workspace/getLeaf_1.md)
[WorkspaceLeaf.openFile](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/WorkspaceLeaf/openFile.md)
[OpenViewState.active](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/OpenViewState/active.md)
[Workspace.setActiveLeaf](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/Workspace/setActiveLeaf.md)

### Hand off naming to the opened plugin view

After opening, start a one-time naming session only when the leaf contains a `BaseView` showing
the file returned by the creation command. Render a labelled input in that view's `contentEl`,
above the editor, with the selected extension shown as a fixed suffix. Select the entire
basename. A modal would add a separate surface and its own focus restoration. The public view
API provides a content container and rename lifecycle. The checked references and declarations
expose no native title-focus entry point.
[ItemView.contentEl](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/ItemView/contentEl.md)
[FileView](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/FileView.md)

On submission, validate the basename before constructing a path, keep the existing parent and
extension, and check that the destination is free. When the name changes, await
`app.fileManager.renameFile` so Obsidian updates the file path and handles links according to
the user's preferences. A direct vault rename leaves link handling to the caller. Let normal
`FileView` and `TextFileView` lifecycle callbacks run. On success, unchanged-name confirmation,
or cancellation before submission, remove the input and call CodeMirror's `EditorView.focus()`
for the same live view. Keep text, undo history, and format-specific save hooks in the existing
editor lifecycle, including the JSON Lines validation path.
[FileManager.renameFile](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/FileManager/renameFile.md)
[Vault.rename](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/Vault/rename.md)
[TextFileView](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Reference/TypeScript%20API/TextFileView.md)

## Risks / Trade-offs

- A pending rename can finish after navigation or input focus has moved. Allow one submission at a
  time, clear the session on file unload or view close, and check file identity and focus ownership
  before restoring focus. Use the view's owner document for focus checks in pop-out windows.
  [Support pop-out windows](https://github.com/obsidianmd/obsidian-developer-docs/blob/663ebfc61060c22e85e0af12e681f63aa74b99bd/en/Plugins/Guides/Support%20pop-out%20windows.md)
- Current declarations do not establish activation or keyboard timing on Obsidian `0.16.0` or
  mobile. Verify keyboard handoff in the desktop test vault and record older-version and mobile
  coverage separately.

## Migration Plan

Reload the plugin after building to exercise the new flow. On reload, saved XML and YAML
creation preferences also determine whether the XSD and YML commands appear. Existing files and
saved settings need no migration. Reverting the plugin build restores the earlier menu and
creation flow and preserves files created or renamed by users.
