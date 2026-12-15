# Spec Delta

## MODIFIED Requirements

### Requirement: File creation commands

The plugin SHALL offer a `Create .<extension> file` command in the file context menu for each
enabled extension among `.txt`, `.json`, `.jsonl`, `.xml`, `.xsd`, `.yaml`, and `.yml`. The XML
creation setting SHALL control XML and XSD together, and the YAML creation setting SHALL
control YAML and YML together. Creation settings SHALL operate independently of load settings.

#### Scenario: Enable creation with loading disabled

- **WHEN** the plugin loads with JSON creation enabled and JSON loading disabled
- **THEN** the file context menu includes `Create .json file`

#### Scenario: Disable creation with loading enabled

- **WHEN** the plugin loads with YAML creation disabled and YAML loading enabled
- **THEN** the file context menu omits both `Create .yaml file` and `Create .yml file`
- **AND** the plugin still opens `.yaml` and `.yml` files in the YAML editor

#### Scenario: Enable creation for a pair of extensions

- **WHEN** the plugin loads with XML and YAML creation enabled
- **THEN** the file context menu offers creation commands for `.xml`, `.xsd`, `.yaml`, and `.yml`

#### Scenario: Disable XML creation with XML loading enabled

- **WHEN** the plugin loads with XML creation disabled and XML loading enabled
- **THEN** the file context menu omits both `Create .xml file` and `Create .xsd file`
- **AND** the plugin still opens `.xml` and `.xsd` files in the plain-text editor

### Requirement: File creation destination and outcome

The plugin SHALL create an empty file inside a selected folder or alongside a selected file.
It SHALL use `Untitled.<extension>` when available, then the first available
`Untitled <number>.<extension>`, starting at 1. It SHALL preserve files and folders already
occupying a candidate path and show a notice if creation or opening fails.

#### Scenario: Create from a folder menu

- **WHEN** the user selects `Create .yaml file` from the context menu for `config`
- **AND** `config/Untitled.yaml` is available
- **THEN** it creates an empty `config/Untitled.yaml`

#### Scenario: Create from a file menu

- **WHEN** the user selects `Create .json file` from the context menu for `config/settings.md`
- **AND** `config/Untitled.json` is available
- **THEN** it creates an empty `config/Untitled.json`

#### Scenario: Target path already exists

- **WHEN** the user creates an XSD file in `config` while a file occupies `config/Untitled.xsd`
  and a folder occupies `config/Untitled 1.xsd`
- **THEN** the plugin creates an empty `config/Untitled 2.xsd` and preserves both entries

#### Scenario: Choose a default name for a different extension

- **WHEN** the user creates a YML file in a folder that contains `Untitled.yaml`
- **AND** `Untitled.yml` is available
- **THEN** the plugin creates an empty `Untitled.yml` alongside `Untitled.yaml`

#### Scenario: Create twice in quick succession

- **WHEN** the user requests two new JSON Lines files in the same folder with both default
  candidates available
- **THEN** the plugin creates distinct empty files named `Untitled.jsonl` and `Untitled 1.jsonl`

#### Scenario: Opening the new file fails

- **WHEN** Obsidian fails to open a file after the plugin successfully creates it
- **THEN** the plugin shows a notice and the new file remains in the vault

## ADDED Requirements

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

- **WHEN** a new YML file opens in the plugin editor and the user types `App config` and presses
  Enter
- **THEN** the text replaces the selected default basename and the file is named `App config.yml`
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
