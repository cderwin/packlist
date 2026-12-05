<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import { library } from '@/library/store'
import { NEW_CATEGORY, UNCATEGORIZED } from '../categoryChoice'

/**
 * Choosing a category, or making one: "New category…" at the bottom of the list shows a field for its name. Two
 * controls without a wrapper, so the parent lays them out. Resolve the choice with resolveCategoryChoice.
 */
// Two root elements: a class given to the picker goes on both controls.
defineOptions({ inheritAttrs: false })
const choice = defineModel<string>({ required: true })
const newName = defineModel<string>('newName', { required: true })
defineProps<{ label: string }>()

const nameInput = useTemplateRef<HTMLInputElement>('name')
watch(choice, async (value) => {
  if (value !== NEW_CATEGORY) return
  await nextTick()
  nameInput.value?.focus()
})
</script>

<template>
  <select v-model="choice" class="field" :class="$attrs.class" :aria-label="label">
    <option :value="UNCATEGORIZED">Uncategorized</option>
    <option v-for="category in library.categories" :key="category.id" :value="category.id">{{ category.name }}</option>
    <option :value="NEW_CATEGORY">New category…</option>
  </select>
  <input
    v-if="choice === NEW_CATEGORY"
    ref="name"
    v-model="newName"
    class="field"
    :class="$attrs.class"
    autocomplete="off"
    placeholder="New category name"
    aria-label="New category name"
  />
</template>
