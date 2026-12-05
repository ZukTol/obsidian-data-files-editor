# Tasks

## 1. Shared editor layout

Implement and verify the blank-area click in the shared editor.

- [ ] 1.1 Apply pane-height sizing in `styles.css`, adding a class to `BaseView` only if needed to
  scope the host container. In the Obsidian test vault, compare a short `.txt` file with the same
  text in a Markdown note in editing mode. Verify caret placement and immediate typing for a
  short file, an empty file, and a file ending with a newline. Start with an active selection and
  undo or redo history to verify the click only moves the caret and leaves the file text intact.
  If the implementation adds selection logic, cover its state changes and autosave behavior in
  `tests/base-view.test.ts` and run `npm test`. Record the results in the implementation summary.

## 2. Integration verification

Check the shared behavior across file formats and pane sizes.

- [ ] 2.1 Spot-check a short JSON, JSON Lines, YAML, and XML file in the test vault with their
  respective editors enabled. Verify in a split pane that resizing keeps the blank area clickable,
  and that a long file can scroll to its last line with wrapping on and off. With wrapping off,
  verify horizontal scrolling for an overlong line. Check touch behavior and the minimum
  supported Obsidian version where available. Record the app version, outcomes, and coverage limits.
- [ ] 2.2 Run `npm run check` and record the lint, test, and production build results separately
  from the Obsidian test-vault checks in the implementation summary.
