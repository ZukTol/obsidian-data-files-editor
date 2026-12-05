# Spec Delta

## ADDED Requirements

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
