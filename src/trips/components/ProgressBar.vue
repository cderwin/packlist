<script setup lang="ts">
/** How much of a trip is packed, as a bar. */
const props = defineProps<{ packed: number; total: number }>()
const share = () => (props.total === 0 ? 0 : props.packed / props.total)
</script>

<template>
  <div
    class="h-1.5 overflow-hidden rounded-full bg-raised"
    role="progressbar"
    :aria-valuenow="packed"
    :aria-valuemax="total"
    :aria-label="`${packed} of ${total} packed`"
  >
    <div
      class="h-full rounded-full transition-[width]"
      :class="packed === total && total > 0 ? 'bg-good' : 'bg-accent'"
      :style="{ width: `${(share() * 100).toFixed(1)}%` }"
    />
  </div>
</template>
