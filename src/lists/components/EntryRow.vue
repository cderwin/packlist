<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeftRight, Pencil, Trash2 } from '@lucide/vue'
import ActionMenu from '@/components/ActionMenu.vue'
import AppButton from '@/components/AppButton.vue'
import DragHandle from '@/components/DragHandle.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import AppSelect from '@/components/select/AppSelect.vue'
import type { Item, TemplateEntry } from '@/library/schema'
import { formatGrams } from '@/settings/weightUnit'

/** An entry on a list being edited: quantity, bag, removing it, and actions (swap, edit the item). */
const props = defineProps<{
  entry: TemplateEntry
  item: Item
  /** The list's bags, as options. */
  bags: readonly { id: string; name: string }[]
  /** A secondary line, e.g. the category when grouped by bag. */
  detail?: string | undefined
}>()

const emit = defineEmits<{
  quantity: [quantity: number]
  bag: [bagId: string | null]
  swap: []
  edit: []
  remove: []
}>()

const bagOptions = computed(() => [{ value: '', label: 'No bag' }, ...props.bags.map((bag) => ({ value: bag.id, label: bag.name }))])
const weight = computed(() => (props.item.weightG === null ? null : props.item.weightG * props.entry.quantity))
const actions = [
  { label: 'Swap for…', icon: ArrowLeftRight, select: () => emit('swap') },
  { label: 'Edit item', icon: Pencil, select: () => emit('edit') },
]
</script>

<template>
  <li class="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 pr-3 pl-1" :data-drag-id="entry.itemId">
    <DragHandle class="-mr-2" />
    <div class="min-w-0 flex-1 basis-40">
      <div class="flex flex-wrap items-center gap-x-2">
        <span :class="entry.quantity === 0 && 'text-muted line-through'">{{ item.name }}</span>
        <span v-if="item.archived" class="rounded bg-warning-bg px-1.5 py-0.5 text-xs text-warning-fg">Archived</span>
      </div>
      <div v-if="detail || item.notes" class="truncate text-xs text-muted">{{ detail ?? item.notes }}</div>
    </div>
    <div class="ml-auto flex items-center gap-2">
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
