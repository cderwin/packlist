<script setup lang="ts">
import PageHeader from '@/components/PageHeader.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import { WEIGHT_UNITS } from '@/library/weights'
import DataSettings from '@/settings/DataSettings.vue'
import { weightUnit } from '@/settings/weightUnit'
import { useTheme, type Theme } from '@/theme/useTheme'

const { theme, setTheme } = useTheme()
const themes: { value: Theme; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]
const units = WEIGHT_UNITS.map((unit) => ({ value: unit, label: unit }))
</script>

<template>
  <PageHeader title="Settings" />
  <div class="space-y-4">
    <section class="rounded-lg border bg-surface p-4">
      <h2 class="eyebrow mb-3">Appearance</h2>
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-4">
          <span id="theme-label">Theme</span>
          <SegmentedControl :model-value="theme" :options="themes" labelledby="theme-label" @update:model-value="setTheme" />
        </div>
        <div class="flex items-center justify-between gap-4">
          <span id="unit-label">Weights in</span>
          <SegmentedControl v-model="weightUnit" :options="units" labelledby="unit-label" />
        </div>
      </div>
    </section>
    <DataSettings />
  </div>
</template>
