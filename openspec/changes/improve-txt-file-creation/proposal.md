# Proposal

## Why

The current creation commands start at `Unknown.<extension>`, stop when that path is occupied,
and open a new tab. Issue #17 describes the extra clicks this requires for TXT. This change
extends the keyboard flow of a new Markdown note to every data-file format the plugin supports.
[GitHub issue #17](https://github.com/ZukTol/obsidian-data-files-editor/issues/17)

## What Changes

- Use the same creation workflow for `.txt`, `.json`, `.jsonl`, `.xml`, `.xsd`, `.yaml`, and `.yml`.
  Add XSD and YML menu commands under the existing XML and YAML creation settings.
- Create an empty `Untitled.<extension>` in the existing destination. If the path is occupied,
  use the first available numbered name, starting at `Untitled 1.<extension>`.
- Open the file in the current navigable tab when available and make the destination tab active.
- In the plugin editor, select the proposed basename for immediate typing. Enter confirms the
  name with its original extension and moves focus into the editor.
- Keep each creation setting independent of the corresponding loading setting. If Obsidian
  routes the file to another view, creation and opening still work through the host.

## Capabilities

The change updates the existing file-creation contract.

### New Capabilities

The existing data-file editing capability covers this workflow.

### Modified Capabilities

- `data-file-editing` gains shared naming, tab activation, and keyboard focus behavior across its
  supported formats, including creation commands for XSD and YML.

## Impact

The context-menu flow in `src/main.ts`, creation settings labels, and the shared editor view in
`src/views/base-view.ts` are affected, along with tests and README usage instructions. The
change uses the existing settings keys and targets the declared minimum Obsidian version of
`0.16.0` and existing desktop and mobile support.

Out of scope are changes to Markdown creation, a general-purpose rename UI, and changes to file
encodings, editor persistence, or format-specific editing and validation.
