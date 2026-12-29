<script setup lang="ts">
import { computed } from 'vue'
import AppSelect from '@/components/select/AppSelect.vue'
import type { Category } from '@/library/schema'
import { NEW_CATEGORY, UNCATEGORIZED } from '../categoryChoice'

/**
 * Choosing a category, or making one: typing a name that isn't a category offers to create it. The choice holds the
 * new name until it's used (resolveCategoryChoice), so cancelling leaves no category behind.
 */
const choice = defineModel<string>({ required: true })
const newName = defineModel<string>('newName', { required: true })
const props = withDefaults(
  defineProps<{
    categories: readonly Category[]
    label: string
    size?: 'sm' | 'md'
    /** Remember recent picks under this name (see SuggestConfig.recent). */
    recent?: string
  }>(),
  { size: 'md' },
)

const options = computed(() => [
  { value: UNCATEGORIZED, label: 'Uncategorized' },
  ...props.categories.map((category) => ({ value: category.id, label: category.name })),
  ...(choice.value === NEW_CATEGORY ? [{ value: NEW_CATEGORY, label: newName.value, hint: 'new' }] : []),
])

function create(name: string) {
  newName.value = name
  choice.value = NEW_CATEGORY
}
</script>

<template>
  <AppSelect
    v-model="choice"
    :options="options"
    :label="label"
    :size="size"
    :config="{ match: 'fuzzy', ...(recent ? { recent } : {}) }"
    :create-label="(name) => `Create “${name}”`"
    @create="create"
  />
</template>
