<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import { confirm } from '@/components/confirm'
import { addCategory, moveCategory, removeCategory, renameCategory } from '@/library/items'
import type { Category } from '@/library/schema'
import { library } from '@/library/store'

/** Adding, renaming, ordering and removing categories. */

const open = defineModel<boolean>('open', { required: true })
const newName = ref('')

function add() {
  if (newName.value.trim() === '') return
  addCategory(library, newName.value)
  newName.value = ''
}

function rename(category: Category, event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value.trim() === '') input.value = category.name
  else renameCategory(library, category.id, input.value)
}

async function remove(category: Category) {
  const count = library.items.filter((item) => item.categoryId === category.id).length
  if (count > 0) {
    const confirmed = await confirm({
      title: `Remove ${category.name}?`,
      message: `Its ${count} item${count === 1 ? '' : 's'} will become uncategorized.`,
      confirmLabel: 'Remove',
    })
    if (!confirmed) return
  }
  removeCategory(library, category.id)
}
</script>

<template>
  <AppDialog v-model:open="open" title="Categories" description="Lists group items by category, in this order.">
    <ul class="space-y-2">
      <li v-for="(category, index) in library.categories" :key="category.id" class="flex items-center gap-1">
        <input
          :value="category.name"
          class="field flex-1"
          :aria-label="`Name of ${category.name}`"
          @change="rename(category, $event)"
        />
        <AppButton
          variant="ghost"
          :icon="ArrowUp"
          :label="`Move ${category.name} up`"
          :disabled="index === 0"
          @click="moveCategory(library, category.id, -1)"
        />
        <AppButton
          variant="ghost"
          :icon="ArrowDown"
          :label="`Move ${category.name} down`"
          :disabled="index === library.categories.length - 1"
          @click="moveCategory(library, category.id, 1)"
        />
        <AppButton variant="ghost" :icon="Trash2" :label="`Remove ${category.name}`" @click="remove(category)" />
      </li>
    </ul>
    <p v-if="library.categories.length === 0" class="text-muted">No categories yet.</p>
    <form class="mt-4 flex gap-2" @submit.prevent="add">
      <input v-model="newName" class="field flex-1" placeholder="New category" aria-label="New category" />
      <AppButton type="submit" :icon="Plus" :disabled="newName.trim() === ''">Add</AppButton>
    </form>
    <template #footer>
      <AppButton variant="primary" @click="open = false">Done</AppButton>
    </template>
  </AppDialog>
</template>
