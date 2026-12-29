<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import {
  addCategory,
  moveCategory,
  renameCategory,
  type Categorized,
  type CategorySet,
} from '@/library/categories'
import type { Category } from '@/library/schema'
import { confirmRemoveCategory } from '../removeCategory'

/** Adding, renaming, ordering and removing a set of categories. */

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{
  set: CategorySet
  /** What the categories sort: whatever is in a removed one becomes uncategorized. */
  members: readonly Categorized[]
  description: string
}>()

const newName = ref('')

function add() {
  if (newName.value.trim() === '') return
  addCategory(props.set, newName.value)
  newName.value = ''
}

function rename(category: Category, event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value.trim() === '') input.value = category.name
  else renameCategory(props.set, category.id, input.value)
}

const count = (category: Category) => props.members.filter((member) => member.categoryId === category.id).length
</script>

<template>
  <AppDialog v-model:open="open" title="Categories" :description="description">
    <ul class="space-y-2">
      <li v-for="(category, index) in set.categories" :key="category.id" class="flex items-center gap-1">
        <input
          :value="category.name"
          class="field flex-1"
          :aria-label="`Name of ${category.name}`"
          @change="rename(category, $event)"
        />
        <span class="text-xs text-muted tabular-nums">{{ count(category) }} item{{ count(category) === 1 ? '' : 's' }}</span>
        <AppButton
          variant="ghost"
          :icon="ArrowUp"
          :label="`Move ${category.name} up`"
          :disabled="index === 0"
          @click="moveCategory(set, category.id, -1)"
        />
        <AppButton
          variant="ghost"
          :icon="ArrowDown"
          :label="`Move ${category.name} down`"
          :disabled="index === set.categories.length - 1"
          @click="moveCategory(set, category.id, 1)"
        />
        <AppButton variant="ghost" :icon="Trash2" :label="`Remove ${category.name}`" @click="confirmRemoveCategory(set, members, category)" />
      </li>
    </ul>
    <p v-if="set.categories.length === 0" class="text-muted">No categories yet.</p>
    <form class="mt-4 flex gap-2" @submit.prevent="add">
      <input v-model="newName" class="field flex-1" placeholder="New category" aria-label="New category" />
      <AppButton type="submit" :icon="Plus" :disabled="newName.trim() === ''">Add</AppButton>
    </form>
    <template #footer>
      <AppButton variant="primary" @click="open = false">Done</AppButton>
    </template>
  </AppDialog>
</template>
