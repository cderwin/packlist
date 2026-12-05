<script setup lang="ts">
import PageHeader from '@/components/PageHeader.vue'
import { useTheme, type Theme } from '@/theme/useTheme'

const { theme, setTheme } = useTheme()
const themes: { value: Theme; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]
</script>

<template>
  <PageHeader title="Settings" />
  <section class="rounded-lg border bg-surface p-4">
    <h2 class="eyebrow mb-3">Appearance</h2>
    <div class="flex items-center justify-between gap-4">
      <span id="theme-label">Theme</span>
      <div class="inline-flex rounded-md border p-0.5" role="radiogroup" aria-labelledby="theme-label">
        <button
          v-for="option in themes"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="theme === option.value"
          class="rounded px-3 py-1 text-xs font-medium"
          :class="theme === option.value ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'"
          @click="setTheme(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </div>
  </section>
</template>
