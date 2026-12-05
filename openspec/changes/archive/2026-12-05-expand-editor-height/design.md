# Design

## Context

See [the proposal](proposal.md) for the reported behavior. `BaseView` mounts CodeMirror in the
`.datafile-source-view` wrapper inside its own `contentEl`. TXT, JSON, JSON Lines, and YAML all use
that mount, with XML and XSD routed to TXT. The plugin stylesheet currently styles gutters and YAML
tokens. It supplies no height rule for the wrapper or CodeMirror root.

Obsidian's `TextFileView` owns the save lifecycle and documents `requestSave()` for content changes.
`BaseView` already requests that debounced save when CodeMirror marks a document update as changed.
Both the class and `requestSave()` date to 0.10.12 and appear in the installed `obsidian` 1.4.11 API
declarations. The manifest sets a minimum of 0.16.0 and supports mobile.
[TextFileView API](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/TypeScript%20API/TextFileView.md)
[Manifest reference](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/Manifest.md)

## Goals / Non-Goals

The design confines sizing to the shared data-file view and delegates pointer selection to the
existing editor. Obsidian's workspace layout and Markdown editor are outside the change area.

## Decisions

- Size the wrapper and CodeMirror root to the available height of this view's content container.
  Use shrinkable flex sizing where needed so CodeMirror's scroller can scroll long documents.
  Scope rules to the plugin's own wrapper and, if its parent needs a rule, a class on this view's
  `contentEl`. The height should follow the pane when it resizes, including in split panes.
- Use CodeMirror's built-in selection. In the installed `@codemirror/view` 6.43.9, `.cm-content` has
  a minimum height of 100% and the pointer coordinate mapper returns the document length below the
  document. Filling the editor surface gives that logic the blank area to work with. A click handler
  on the outer wrapper would also have to distinguish gutter, scrollbar, and selection gestures.
- Keep caret placement in the selection path and use the existing `docChanged` autosave check.
  The next typed character follows the same history, autosave, and format-specific flow as other
  edits. This approach needs no new Obsidian or CodeMirror API.

## Risks / Trade-offs

- A height rule can introduce nested scrolling or clip long lines. Check short and long files
  in a split pane, resizing it with wrapping both enabled and disabled. Verify that the last line
  and the horizontal scrollbar are reachable when applicable.
- Obsidian supplies the CodeMirror runtime because the build externalizes `@codemirror/view`.
  The installed package establishes the expected behavior for development. Verify the actual
  layout and caret behavior in the test vault, comparing a Markdown note in editing mode and a
  plain-text file with the same contents. Record the app version and any untested platform or
  minimum-version coverage.
