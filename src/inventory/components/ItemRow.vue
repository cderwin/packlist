<script setup lang="ts">
import { computed } from 'vue'
import { Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import DragHandle from '@/components/DragHandle.vue'
import { itemUsage } from '@/library/items'
import type { Item } from '@/library/schema'
import { library } from '@/library/store'
import { formatGrams } from '@/settings/weightUnit'

/** An inventory item as a row of a list; selecting it opens it, and its trash button deletes (or archives) it. */
const props = defineProps<{ item: Item }>()
defineEmits<{ open: []; remove: [] }>()

// An archived item lists still use has already gone as far as it can.
const removable = computed(() => {
  if (!props.item.archived) return true
  const usage = itemUsage(library, props.item.id)
  return usage.templates.length + usage.trips.length === 0
})
</script>

<template>
  <li class="flex items-center" :data-drag-id="item.id">
    <DragHandle class="pl-2" />
    <button
      type="button"
      class="flex min-w-0 flex-1 items-center gap-3 self-stretch py-2.5 pr-3 pl-1 text-left hover:bg-raised focus-visible:bg-raised focus-visible:outline-none"
      @click="$emit('open')"
    >
      <span class="min-w-0 flex-1">
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span :class="item.archived && 'text-muted line-through'">{{ item.name }}</span>
          <span v-if="item.worn" class="rounded bg-raised px-1.5 py-0.5 text-xs text-muted">Worn</span>
          <span v-if="item.consumable" class="rounded bg-raised px-1.5 py-0.5 text-xs text-muted">Consumable</span>
          <span v-if="item.chargeable" class="rounded bg-raised px-1.5 py-0.5 text-xs text-muted">Chargeable</span>
          <span v-if="item.archived" class="rounded bg-warning-bg px-1.5 py-0.5 text-xs text-warning-fg">Archived</span>
        </span>
        <span v-if="item.notes" class="block truncate text-xs text-muted">{{ item.notes }}</span>
      </span>
      <span class="text-muted tabular-nums">{{ formatGrams(item.weightG) }}</span>
    </button>
    <div class="flex w-10 flex-none justify-center">
      <AppButton
        v-if="removable"
        variant="ghost"
        size="sm"
        :icon="Trash2"
        :label="`Delete ${item.name}`"
        @click="$emit('remove')"
      />
    </div>
  </li>
</template>
