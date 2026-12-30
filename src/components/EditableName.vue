<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

/**
 * A name edited where it stands: a double click (or Enter, when focused) turns it into a text field that looks the
 * same. Pass the text's classes. Enter or leaving it saves, Escape puts it back; an empty name isn't saved. In a row
 * that opens details on a double click (see details.ts), Shift+Enter is the keyboard's way there.
 */
const props = defineProps<{ name: string }>()
const emit = defineEmits<{ rename: [name: string]; details: [] }>()

const editing = ref(false)
const text = useTemplateRef<HTMLElement>('text')
const input = useTemplateRef<HTMLInputElement>('input')
let byKeyboard = false

async function edit(keyboard: boolean) {
  byKeyboard = keyboard
  editing.value = true
  await nextTick()
  input.value?.focus()
  input.value?.setSelectionRange(props.name.length, props.name.length)
}

// Leaving the field also comes here, including when closing it removes it.
async function finish(save: boolean) {
  if (!editing.value) return
  const name = input.value?.value.trim() ?? ''
  editing.value = false
  if (save && name !== '' && name !== props.name) emit('rename', name)
  await nextTick()
  if (byKeyboard) text.value?.focus()
}

function enter(event: KeyboardEvent) {
  if (!event.isComposing) void finish(true)
}
</script>

<template>
  <input
    v-if="editing"
    ref="input"
    :value="name"
    class="-my-1 field-sizing-content max-w-full min-w-4 py-1 focus:outline-none"
    :aria-label="`Name of ${name}`"
    autocomplete="off"
    spellcheck="false"
    @blur="finish(true)"
    @keydown.enter.prevent="enter"
    @keydown.esc.stop="finish(false)"
    @dblclick.stop
  />
  <span
    v-else
    ref="text"
    role="button"
    tabindex="0"
    class="-my-1 min-w-0 cursor-text touch-manipulation rounded py-1 wrap-break-word focus-visible:outline-2 focus-visible:outline-accent"
    title="Double-click to rename"
    @dblclick.stop="edit(false)"
    @keydown.enter.exact.prevent="edit(true)"
    @keydown.shift.enter.prevent="emit('details')"
    >{{ name }}</span
  >
</template>
