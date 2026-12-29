<script setup lang="ts">
/**
 * A name edited where it stands: it looks like plain text (pass the text's classes), and clicking it puts the cursor
 * in it. Enter or leaving it saves, Escape puts it back; an empty name isn't saved. In a row that opens details on a
 * double click (see details.ts), Shift+Enter is the keyboard's way there.
 */
const props = defineProps<{
  name: string
  /** For screen readers, e.g. "Name of Ice axe". */
  label: string
}>()
const emit = defineEmits<{ rename: [name: string]; details: [] }>()

/** Longer than this after the name was clicked into, a double click selects a word rather than opening details. */
const DOUBLE_CLICK_MS = 500
let focusedAt = 0

function save(event: Event) {
  const input = event.target as HTMLInputElement
  const name = input.value.trim()
  if (name === '' || name === props.name) input.value = props.name
  else emit('rename', name)
}

function enter(event: KeyboardEvent) {
  if (event.isComposing) return
  ;(event.target as HTMLInputElement).blur()
  if (event.shiftKey) emit('details')
}

function cancel(event: KeyboardEvent) {
  const input = event.target as HTMLInputElement
  input.value = props.name
  input.blur()
}

function doubleClick(event: MouseEvent) {
  if (event.timeStamp - focusedAt > DOUBLE_CLICK_MS) event.stopPropagation()
}
</script>

<template>
  <input
    :value="name"
    data-editable-name
    class="-my-1 field-sizing-content max-w-full min-w-4 cursor-text py-1 text-ellipsis focus:outline-none"
    :aria-label="label"
    autocomplete="off"
    spellcheck="false"
    @focus="focusedAt = $event.timeStamp"
    @change="save"
    @keydown.enter.prevent="enter"
    @keydown.esc.stop="cancel"
    @dblclick="doubleClick"
  />
</template>
