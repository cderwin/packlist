<script setup lang="ts">
import type { LucideIcon } from '@lucide/vue'

defineProps<{
  icon: LucideIcon
  title: string
  description?: string | undefined
}>()
</script>

<template>
  <div class="flex flex-col items-center rounded-lg border border-dashed px-6 py-12 text-center">
    <component :is="icon" class="mb-3 size-8 text-muted" aria-hidden="true" />
    <p class="font-medium">{{ title }}</p>
    <p v-if="description" class="mt-1 max-w-sm text-muted">{{ description }}</p>
    <slot />
  </div>
</template>
