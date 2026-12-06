<script setup lang="ts" generic="T extends string">
/** A row of mutually exclusive options (a radio group), e.g. the theme or the weight unit. */
defineProps<{
  options: readonly { value: T; label: string }[]
  /** The id of the element that labels the group. */
  labelledby: string
}>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="inline-flex rounded-md border p-0.5" role="radiogroup" :aria-labelledby="labelledby">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="model === option.value"
      class="rounded px-3 py-1 text-xs font-medium"
      :class="model === option.value ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'"
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
