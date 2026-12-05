<script setup lang="ts">
import { computed } from 'vue'
import { Moon, Sun } from '@lucide/vue'
import { useTheme } from '@/theme/useTheme'

const { theme, toggle } = useTheme()
const label = computed(() => (theme.value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'))
</script>

<template>
  <button
    type="button"
    class="rounded-md p-2 text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
    :aria-label="label"
    :title="label"
    @click="toggle"
  >
    <Sun v-if="theme === 'dark'" class="size-4" aria-hidden="true" />
    <Moon v-else class="size-4" aria-hidden="true" />
  </button>
</template>
