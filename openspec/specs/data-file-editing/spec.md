# Data File Editing

## Purpose

Data Files Editor lets users open, edit, and create supported text-based files in an Obsidian vault.
This baseline describes the behavior of the existing plugin.

## Requirements

The requirements cover file registration, creation, editing, and persistence.

### Requirement: Settings defaults and persistence

The plugin SHALL persist changes to its load, creation, autosave, and line-wrapping settings and
enable each missing setting by default. Changes to load and creation settings SHALL
take effect on the next plugin load.

#### Scenario: Start with saved settings from an earlier version

- **WHEN** the plugin loads with some settings missing from its saved data
- **THEN** it uses the saved values that are present and enables the missing settings

#### Scenario: Change a load or creation setting

- **WHEN** the user changes a load or creation setting
- **THEN** the plugin saves the change and applies it to registration on the next plugin load

### Requirement: File extension routing

The plugin SHALL associate enabled extensions with its editors on startup. `.txt`, `.xml`, and
`.xsd` use the plain-text editor, `.json` uses the JSON editor, `.jsonl` uses the JSON Lines editor,
and `.yaml` and `.yml` use the YAML editor. The XML setting controls `.xml` and `.xsd` together,
and the YAML setting controls `.yaml` and `.yml` together.

#### Scenario: Open a file with loading enabled

- **WHEN** the user opens a vault file whose extension is enabled for loading
- **THEN** the plugin opens the file in the editor associated with that extension

#### Scenario: Enable XML and JSON loading with TXT loading disabled

- **WHEN** the plugin loads with XML and JSON loading enabled and TXT loading disabled
- **THEN** it registers `.xml` and `.xsd` for the plain-text editor and `.json` for the JSON editor
- **AND** it leaves `.txt` unregistered by the plugin

#### Scenario: Enable TXT loading with XML and JSON loading disabled

- **WHEN** the plugin loads with TXT loading enabled and XML and JSON loading disabled
- **THEN** it registers `.txt` for the plain-text editor
- **AND** it leaves `.xml`, `.xsd`, and `.json` unregistered by the plugin

#### Scenario: Obsidian already knows an extension without an editor

- **WHEN** the plugin loads with an extension enabled that Obsidian already lists without assigning
  an editor to it, such as `.json` in Obsidian 1.15
- **THEN** it associates the extension with the plugin's editor
- **AND** it restores Obsidian's original entry for the extension when the plugin unloads

#### Scenario: Another editor already handles an extension

- **WHEN** the plugin loads with an extension enabled that another editor already handles
- **THEN** it leaves that association unchanged, logs a warning, and registers its remaining
  extensions

#### Scenario: A format fails to register

- **WHEN** registering one format fails while the plugin loads
- **THEN** it logs the error, still registers the remaining enabled formats, and still adds its
  settings tab

### Requirement: File creation commands

The plugin SHALL offer `Create .<extension> file` commands in the file context menu for enabled
creation settings. The available commands cover `.txt`, `.json`, `.jsonl`, `.xml`, and `.yaml`.
Each creation setting SHALL operate independently of the corresponding load setting.

#### Scenario: Enable creation with loading disabled

- **WHEN** the plugin loads with JSON creation enabled and JSON loading disabled
- **THEN** the file context menu includes `Create .json file`

#### Scenario: Disable creation with loading enabled

- **WHEN** the plugin loads with YAML creation disabled and YAML loading enabled
- **THEN** the file context menu omits `Create .yaml file` and the plugin still opens `.yaml` and
  `.yml` files in the YAML editor

### Requirement: File creation destination and outcome

For each enabled creation command (`.txt`, `.json`, `.jsonl`, `.xml`, or `.yaml`), the plugin SHALL
create an empty file inside a selected folder or alongside a selected file. It SHALL use
`Untitled.<extension>` when available, then the first available `Untitled <number>.<extension>`,
starting at 1. It SHALL preserve files and folders occupying candidate paths and show a notice
if creation or opening fails.

#### Scenario: Create from a folder menu

- **WHEN** the user selects `Create .yaml file` from the context menu for `config`
- **AND** `config/Untitled.yaml` is available
- **THEN** it creates an empty `config/Untitled.yaml`

#### Scenario: Create from a file menu

- **WHEN** the user selects `Create .json file` from the context menu for `config/settings.md`
- **AND** `config/Untitled.json` is available
- **THEN** it creates an empty `config/Untitled.json`

#### Scenario: Target path already exists

- **WHEN** the user creates an XML file in `config` while a file occupies `config/Untitled.xml`
  and a folder occupies `config/Untitled 1.xml`
- **THEN** the plugin creates an empty `config/Untitled 2.xml` and preserves both entries

#### Scenario: Choose a default name for a different extension

- **WHEN** the user creates a YAML file in a folder that contains `Untitled.txt`
- **AND** `Untitled.yaml` is available
- **THEN** the plugin creates an empty `Untitled.yaml` alongside `Untitled.txt`

#### Scenario: Create twice in quick succession

- **WHEN** the user requests two new JSON Lines files in the same folder with both default
  candidates available
- **THEN** the plugin creates distinct empty files named `Untitled.jsonl` and `Untitled 1.jsonl`

#### Scenario: Opening the new file fails

- **WHEN** Obsidian fails to open a file after the plugin successfully creates it
- **THEN** the plugin shows a notice and the new file remains in the vault

### Requirement: Tab selection for a newly created data file

The plugin SHALL open a newly created data file in the current tab when Obsidian can navigate it.
Otherwise it SHALL use the tab Obsidian provides for normal file navigation. The destination tab
SHALL become active when opening succeeds.

#### Scenario: Reuse the current tab

- **WHEN** the user creates a JSON file while a navigable tab is current
- **THEN** the JSON file opens in that tab and it stays active

#### Scenario: Open with no navigable tab

- **WHEN** the user creates a data file and no tab can be reused for file navigation
- **THEN** Obsidian opens the file in a new active tab and leaves pinned tabs intact

#### Scenario: Create when another view handles the extension

- **WHEN** the user creates a data file and Obsidian routes it to a view outside the plugin,
  such as when loading for that extension is disabled
- **THEN** the plugin creates the file and asks Obsidian to open it using its normal file routing
- **AND** the plugin skips its inline name field

### Requirement: Keyboard naming for a newly created data file

When a newly created data file opens in a plugin editor, the plugin SHALL select the basename
in a focused inline field. Enter SHALL confirm the name with the original extension and in the
same folder, then focus the editor. If confirmation fails, the plugin SHALL preserve the files,
provide feedback, and let the user correct the name. Escape in the unsubmitted field SHALL keep
the current filename and focus the editor.

#### Scenario: Name the file and begin typing its contents

- **WHEN** a new YAML file opens in the plugin editor and the user types `App config` and presses
  Enter
- **THEN** the text replaces the selected default basename and the file is named `App config.yaml`
- **AND** the next text the user types appears in the editor at the start of the empty file

#### Scenario: Keep the suggested name

- **WHEN** the name field opens and the user presses Enter before changing the basename
- **THEN** the file keeps the suggested name and the editor receives focus

#### Scenario: Enter an invalid or occupied name

- **WHEN** the user presses Enter with an empty basename, a path separator, or a name already
  used by a different file or folder in the destination
- **THEN** the new file retains its original name and any existing entry stays intact
- **AND** the plugin reports the problem and leaves the name field ready for correction

#### Scenario: Cancel naming with Escape

- **WHEN** the user presses Escape while editing the basename
- **THEN** the name field closes, the file keeps its current name, and the editor receives focus

#### Scenario: Leave the tab while a rename is pending

- **WHEN** the user navigates away before a submitted rename finishes
- **THEN** completion of the rename leaves focus with the user's current view

#### Scenario: Open an existing data file

- **WHEN** the user opens a data file outside the creation command
- **THEN** the editor opens without the creation name field

### Requirement: Format-specific editing

The plugin SHALL present editable text for every supported format. It SHALL provide syntax
highlighting and a four-space indentation unit for JSON, JSON Lines, and YAML. The YAML editor
SHALL use the active theme's code colors when available.

#### Scenario: Open structured data

- **WHEN** the user edits a JSON, JSON Lines, or YAML file in its plugin editor
- **THEN** the editor applies the format's syntax highlighting and uses four spaces per indent level

#### Scenario: Open an XML or XSD file

- **WHEN** the user opens an XML or XSD file with XML loading enabled
- **THEN** the plugin presents the file as editable plain text without XML syntax highlighting

### Requirement: File content and history

The plugin SHALL load the file's text into the editor and supply the current editor text to Obsidian
for saving. When a view opens a different file, the plugin SHALL reset its selection and undo and
redo history. An update to the current file without clearing the view SHALL retain undo history.

#### Scenario: Reuse a view for another file

- **WHEN** Obsidian opens a different file in an editor with a selection and undo or redo history
- **THEN** the editor shows the new file with the cursor at the start and resets undo and redo

#### Scenario: Refresh the current file

- **WHEN** Obsidian supplies updated text for the current file without clearing the view
- **THEN** the editor shows the updated text and retains its undo history

### Requirement: Caret placement below the document

Each supported data file editor SHALL fill the available editor pane height. A primary click in
the blank editor area below the document SHALL focus that editor and place a single caret at the
end of the document. The click SHALL preserve document text and undo and redo history and SHALL
affect only focus and selection.

#### Scenario: Click below a short document

- **WHEN** the user clicks in the blank editor area below a short document with no final newline
- **THEN** the editor receives focus and places a single caret after the last character
- **AND** typing immediately afterward appends at that position

#### Scenario: Click below a document ending in a newline

- **WHEN** the user clicks below the final empty line of a document that ends in a newline
- **THEN** the caret is placed at the start of that final empty line

#### Scenario: Click below the first line of an empty file

- **WHEN** the user clicks the blank area below the first line in an empty file
- **THEN** the editor receives focus and places the caret at the start of the file
- **AND** the first character typed appears at that position

#### Scenario: Click below a document with editing history

- **WHEN** the user has an active selection and undo or redo history and clicks below the document
- **THEN** the selection collapses to a single caret at the end of the document
- **AND** the file text and undo and redo history are preserved
- **AND** the click requests no autosave

### Requirement: Autosave setting

The plugin SHALL request Obsidian's debounced save when editor text changes with autosave enabled.
With autosave disabled, it SHALL suppress those requests and continue to handle saves initiated by
Obsidian's file lifecycle.

#### Scenario: Edit with autosave enabled

- **WHEN** an editor document changes while autosave is enabled
- **THEN** the plugin requests a debounced save from Obsidian

#### Scenario: Disable autosave while a file is open

- **WHEN** the user disables autosave and then edits an already open file
- **THEN** the edit does not request a debounced save

### Requirement: Line wrapping

The plugin SHALL use the current line-wrapping setting for newly opened editors. When the user
changes the setting and closes the settings tab, the plugin SHALL update wrapping in its open
editors without changing their text, selections, or undo and redo history, or requesting a save.

#### Scenario: Toggle wrapping with unsaved edits

- **WHEN** the user changes `Wrap long lines` and closes settings while a plugin editor has unsaved
  text, a selection, and undo and redo history
- **THEN** the editor uses the new wrapping setting and preserves the text, selection, and history
- **AND** the wrapping update does not request a save

### Requirement: JSON Lines validation rules

The JSON Lines editor SHALL accept an empty document or one JSON value per line. It SHALL accept LF
and CRLF line endings and an optional newline after the last record. It SHALL report an error with
the line number for each blank, whitespace-only, or malformed record line.

#### Scenario: Validate multiple JSON value types

- **WHEN** the editor validates lines containing `{"id":1}`, `null`, and `[2]` as separate records
  followed by a final newline
- **THEN** validation returns no errors

#### Scenario: Validate blank and malformed records

- **WHEN** an empty line and a malformed JSON value appear among otherwise valid records
- **THEN** validation reports a separate error at each affected line

### Requirement: JSON Lines diagnostics and saving

The JSON Lines editor SHALL show line diagnostics during editing when its validation worker is
available and validate again as needed on save. It SHALL fall back to synchronous validation on
save if the worker is unavailable. If the document changes during save validation, the editor
SHALL discard the result. It SHALL delegate a save to Obsidian when validation reports no errors
for the current text. If validation reports errors, it SHALL block the save and report the file
name and error count.

#### Scenario: Show validation errors in the editor

- **WHEN** the validation worker detects invalid records in the current document
- **THEN** the editor shows diagnostics on the affected lines and in the lint gutter

#### Scenario: Attempt to save invalid text

- **WHEN** a save validates the current text and finds errors
- **THEN** the editor displays the diagnostics, reports the file name and error count, and skips
  writing the invalid text
- **AND** further ordinary save attempts suppress repeat notices until a save validates successfully

#### Scenario: Attempt to save and clear invalid text

- **WHEN** Obsidian requests a save with `clear` set and the current text has validation errors
- **THEN** the plugin shows the notice again and rejects the save request

#### Scenario: Save with the validation worker unavailable

- **WHEN** Obsidian requests a save and the validation worker is unavailable
- **THEN** the plugin checks the current text using synchronous validation and delegates the save
  only if validation succeeds

#### Scenario: Edit while a save is being validated

- **WHEN** the document changes before validation for a pending save completes
- **THEN** the plugin discards that result and skips the pending save

## Obsidian API references

The host defines extension registration, file-menu callbacks, vault file creation, and opening a
new workspace tab.
[Extension registration](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/TypeScript%20API/Plugin/registerExtensions.md)
[Context menus](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Plugins/User%20interface/Context%20menus.md)
[Vault.create](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/TypeScript%20API/Vault/create.md)
[Workspace.getLeaf](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/TypeScript%20API/Workspace/getLeaf_1.md)

Obsidian's text file view defines the save lifecycle, debounced save requests, and the editor reset
signal when switching files.
[TextFileView](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/TypeScript%20API/TextFileView.md)
[TextFileView.setViewData](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/TypeScript%20API/TextFileView/setViewData.md)
