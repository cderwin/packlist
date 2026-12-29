<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeftRight, Trash2 } from '@lucide/vue'
import ActionMenu from '@/components/ActionMenu.vue'
import AppButton from '@/components/AppButton.vue'
import { openDetails } from '@/components/details'
import DragHandle from '@/components/DragHandle.vue'
import EditableName from '@/components/EditableName.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import AppSelect from '@/components/select/AppSelect.vue'
import type { Category, Item, TemplateEntry } from '@/library/schema'
import { formatGrams } from '@/settings/weightUnit'

/** An entry on a list being edited: its name, quantity, category and bag, removing it, and swapping it. */
const props = defineProps<{
  entry: TemplateEntry
  item: Item
  /** The list's own categories. */
  categories: readonly Category[]
  /** The list's bags, as options. */
  bags: readonly { id: string; name: string }[]
}>()

const emit = defineEmits<{
  quantity: [quantity: number]
  category: [categoryId: string | null]
  /** Put it in a new category with this name. */
  createCategory: [name: string]
  bag: [bagId: string | null]
  swap: []
  rename: [name: string]
  /** Open the item's details. */
  edit: []
  remove: []
}>()

const categoryOptions = computed(() => [
  { value: '', label: 'Uncategorized' },
  ...props.categories.map((category) => ({ value: category.id, label: category.name })),
])
const bagOptions = computed(() => [{ value: '', label: 'No bag' }, ...props.bags.map((bag) => ({ value: bag.id, label: bag.name }))])
const weight = computed(() => (props.item.weightG === null ? null : props.item.weightG * props.entry.quantity))
const actions = [{ label: 'Swap item', icon: ArrowLeftRight, select: () => emit('swap') }]
</script>

<template>
  <li class="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 pr-3 pl-1" :data-drag-id="entry.itemId" @dblclick="openDetails($event, () => emit('edit'))">
    <DragHandle class="-mr-2" />
    <div class="min-w-0 flex-1 basis-40">
      <div class="flex flex-wrap items-center gap-x-2">
        <EditableName
          :name="item.name"
          :label="`Name of ${item.name}`"
          :class="entry.quantity === 0 && 'text-muted line-through'"
          @rename="emit('rename', $event)"
          @details="emit('edit')"
        />
        <span v-if="item.archived" class="rounded bg-warning-bg px-1.5 py-0.5 text-xs text-warning-fg">Archived</span>
      </div>
      <div v-if="item.notes" class="truncate text-xs text-muted">{{ item.notes }}</div>
    </div>
    <div class="ml-auto flex flex-wrap items-center justify-end gap-2">
      <AppSelect
        class="w-32"
        size="sm"
        :model-value="entry.categoryId ?? ''"
        :options="categoryOptions"
        :config="{ match: 'fuzzy' }"
        :label="`Category for ${item.name}`"
        :create-label="(name) => `Create “${name}”`"
        @update:model-value="emit('category', $event || null)"
        @create="emit('createCategory', $event)"
      />
      <AppSelect
        v-if="bags.length > 0"
        class="w-32"
        size="sm"
        :model-value="entry.bagId ?? ''"
        :options="bagOptions"
        :config="{ match: 'substring' }"
        :label="`Bag for ${item.name}`"
        @update:model-value="emit('bag', $event || null)"
      />
      <QuantityStepper
        :model-value="entry.quantity"
        :label="`Quantity of ${item.name}`"
        @update:model-value="emit('quantity', $event)"
      />
      <span class="w-16 text-right text-muted tabular-nums">{{ formatGrams(weight) }}</span>
      <!-- Off this list only: the item stays in the inventory. -->
      <AppButton variant="ghost" size="sm" :icon="Trash2" :label="`Remove ${item.name} from the list`" @click="emit('remove')" />
      <ActionMenu :actions="actions" :label="`Actions for ${item.name}`" />
    </div>
  </li>
</template>
