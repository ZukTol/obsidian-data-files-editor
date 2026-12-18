# Tasks

Use the [spec delta](specs/data-file-editing/spec.md) for acceptance criteria and the
[design](design.md) for the Obsidian API choices.

## 1. Register commands and create files

Keep the existing file-menu destinations and independent creation and loading settings.

- [x] 1.1 Verify that the menu offers exactly the five existing commands when all creation
  settings are enabled. Test creation and loading independently, including opening existing
  `.xsd` and `.yml` files with XML and YAML loading enabled. Clarify the formats available for
  creation and editing in the README.
- [x] 1.2 Implement shared name allocation and empty-file creation. Test the menu callback for
  folder and sibling destinations, all five creation commands, occupied paths, numbering
  per extension, rapid requests, a collision during creation, and an unrelated creation failure.
  Document default names in the README.
- [x] 1.3 Open the created file through the navigable leaf and request activation. Verify the
  requested leaf and activation in a test, including host routing with loading disabled. Test
  that a failed open reports an error and preserves the file. Document tab reuse in the README.

## 2. Name the file and focus the editor

Apply this flow when a creation command opens the new file in a plugin editor.

- [x] 2.1 Add the one-time basename field and keyboard handling in the shared editor view.
  Test the handoff for TXT, JSON, JSON Lines, XML, and YAML files, and verify that it skips
  existing files and views outside the plugin. Check initial selection, Enter with the suggested
  name, and Escape in the test vault. Document the flow in the README.
- [x] 2.2 Add validated rename and the focus handoff. Test that a valid name keeps the folder and
  exact extension, that blank or path-like names and occupied destinations preserve files,
  and that a rejected rename allows correction. Verify in the test vault that typing after a
  successful rename edits the file and that a completed rename leaves focus alone after
  navigation. Document how to correct a rejected name in the README.

## 3. Verify the full workflow

Record automated results and Obsidian test-vault coverage separately.

- [x] 3.1 Run `npm run check` and reload the built plugin in the test vault. Create, name, edit,
  and reopen a file for each of the five creation commands. Check that valid JSON Lines data saves
  after renaming and that invalid data still triggers the existing save validation.
- [x] 3.2 Verify occupied defaults, a pinned-tab fallback, and creation with loading disabled
  in the test vault. Record API introduction versions, the Obsidian version tested, and any
  minimum-version, pop-out, or mobile coverage still pending. If the implementation requires
  a higher minimum, document the API and version in the design and update `manifest.json`.
  Verify the matching entry in `versions.json` when assigning the release version.
