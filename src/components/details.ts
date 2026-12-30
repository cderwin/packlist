/** Opening a row's details by double-clicking anywhere on it but its name (which that renames: see EditableName). */

// Double clicks on these are their own: tapping a stepper quickly, selecting a word in a field.
const CONTROLS = 'button, a, input, textarea, [role="group"]'

/** Handle a row's `dblclick`: opens its details, unless the click was on one of its controls. */
export function openDetails(event: MouseEvent, open: () => void): void {
  if ((event.target as Element).closest(CONTROLS)) return
  // Otherwise the word under the pointer stays selected.
  window.getSelection()?.removeAllRanges()
  open()
}
