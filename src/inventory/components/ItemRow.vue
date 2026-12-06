<script setup lang="ts">
import DragHandle from '@/components/DragHandle.vue'
import type { Item } from '@/library/schema'
import { formatGrams } from '@/settings/weightUnit'

/** An inventory item as a row of a list; selecting it opens it. */
defineProps<{ item: Item }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <li class="flex" :data-drag-id="item.id">
    <DragHandle class="pl-2" />
    <button
      type="button"
      class="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-1 text-left hover:bg-raised focus-visible:bg-raised focus-visible:outline-none"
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
  </li>
</template>
