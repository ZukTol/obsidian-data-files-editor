# Proposal

## Why

Issue #4 reports that clicking the blank area below a data file does not place the caret. Users
should be able to click there and start typing, as they can in Obsidian's Markdown editor.
[GitHub issue #4](https://github.com/ZukTol/obsidian-data-files-editor/issues/4)

## What Changes

The editor surface fills the available pane height, including the blank area under a short file.

- A click below the last line focuses the editor and puts the caret at the end of the document.
- A click in an empty file puts the caret at its sole insertion point.
- The click itself changes only focus and selection. Typing afterward is a normal edit.

## Capabilities

The change extends the existing editor interaction contract.

### New Capabilities

### Modified Capabilities

- `data-file-editing` gains a requirement for caret placement in the blank editor area across all
  supported data file formats.

## Impact

The scope is limited to the shared data file editor layout and pointer behavior. The proposal
targets the existing Obsidian support range, which starts at 0.16.0 and includes mobile.
