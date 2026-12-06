<script setup lang="ts">
defineProps<{
  title: string
  description?: string | undefined
}>()
</script>

<template>
  <div class="mb-6 flex flex-wrap items-end gap-3">
    <div class="min-w-0 flex-1">
      <h1 class="text-2xl font-semibold tracking-tight">{{ title }}</h1>
      <p v-if="description" class="mt-1 text-muted">{{ description }}</p>
    </div>
    <!-- Page actions (New trip, Add item, ...), right-aligned. -->
    <slot name="actions" />
  </div>
</template>
