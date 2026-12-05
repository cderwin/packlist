<script setup lang="ts">
import { GripVertical } from '@lucide/vue'

/** The grip a row is dragged by (see v-sortable). Not a control for keyboards or screen
 * readers: they move things with the bag and category fields instead. */
</script>

<template>
  <span
    data-drag-handle
    class="flex flex-none cursor-grab touch-none items-center self-stretch px-1 text-muted active:cursor-grabbing"
    title="Drag to move"
    aria-hidden="true"
  >
    <GripVertical class="size-4" />
  </span>
</template>
