<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

/** A small − n + control for a quantity of zero or more. */
const quantity = defineModel<number>({ required: true })
defineProps<{ label: string }>()
</script>

<template>
  <div class="inline-flex items-center rounded-md border" role="group" :aria-label="label">
    <button
      type="button"
      class="rounded-l-md p-1 text-muted hover:bg-raised hover:text-ink disabled:opacity-40"
      :disabled="quantity <= 0"
      aria-label="Fewer"
      @click="quantity = Math.max(0, quantity - 1)"
    >
      <Minus class="size-3.5" aria-hidden="true" />
    </button>
    <span class="min-w-6 text-center text-xs font-medium tabular-nums" aria-live="polite">{{ quantity }}</span>
    <button
      type="button"
      class="rounded-r-md p-1 text-muted hover:bg-raised hover:text-ink"
      aria-label="More"
      @click="quantity += 1"
    >
      <Plus class="size-3.5" aria-hidden="true" />
    </button>
  </div>
</template>
