<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeftRight, Trash2 } from '@lucide/vue'
import ActionMenu from '@/components/ActionMenu.vue'
import AppButton from '@/components/AppButton.vue'
import { openDetails } from '@/components/details'
import DragHandle from '@/components/DragHandle.vue'
import EditableName from '@/components/EditableName.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import type { Item, TemplateEntry } from '@/library/schema'
import { formatGrams } from '@/settings/weightUnit'

/**
 * An entry on a list being edited: its name and quantity, removing it, and swapping it. Its category and bag change
 * by dragging it, or in its details.
 */
const props = defineProps<{
  entry: TemplateEntry
  item: Item
  /** Where else it sits: its bag when grouped by category, its category when grouped by bag. */
  place?: string | undefined
}>()

const emit = defineEmits<{
  quantity: [quantity: number]
  swap: []
  rename: [name: string]
  /** Open the item's details. */
  edit: []
  remove: []
}>()

const detail = computed(() => [props.place, props.item.notes].filter(Boolean).join(' · '))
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
          :class="entry.quantity === 0 && 'text-muted line-through'"
          @rename="emit('rename', $event)"
          @details="emit('edit')"
        />
        <span v-if="item.archived" class="rounded bg-warning-bg px-1.5 py-0.5 text-xs text-warning-fg">Archived</span>
      </div>
      <div v-if="detail" class="truncate text-xs text-muted">{{ detail }}</div>
    </div>
    <div class="ml-auto flex items-center gap-2">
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
