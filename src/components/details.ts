/** Opening a row's details by double-clicking anywhere on it. */

// Double clicks on these are their own: tapping a stepper quickly, selecting a word in a field.
const CONTROLS = 'button, a, input, textarea, [role="group"]'

/**
 * Handle a row's `dblclick`: opens its details, unless the click was on one of its controls. An EditableName doesn't
 * count as one: the first click starts editing the name, and the second opens the details instead.
 */
export function openDetails(event: MouseEvent, open: () => void): void {
  const target = event.target as Element
  if (target.closest(CONTROLS) && !target.matches('[data-editable-name]')) return
  // Otherwise the word under the pointer stays selected, or the name takes the focus back when the dialog closes.
  window.getSelection()?.removeAllRanges()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  open()
}
