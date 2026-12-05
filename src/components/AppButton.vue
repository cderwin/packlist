<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import type { LucideIcon } from '@lucide/vue'

/**
 * The app's button. With `to` it's a router link that looks like one. An icon-only button (`icon` and no default
 * slot) needs `label`, which becomes its accessible name and tooltip.
 */
const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md'
    icon?: LucideIcon
    label?: string
    to?: RouteLocationRaw
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'secondary', size: 'md', type: 'button' },
)

const slots = defineSlots<{ default?: () => unknown }>()

const classes = computed(() => [
  'inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50',
  slots.default ? (props.size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5') : props.size === 'sm' ? 'p-1' : 'p-2',
  {
    primary: 'bg-accent text-on-accent hover:bg-accent/85',
    secondary: 'border bg-surface hover:bg-raised',
    ghost: 'text-muted hover:bg-raised hover:text-ink',
    danger: 'border border-danger/50 text-danger hover:bg-danger-bg hover:text-danger-fg',
  }[props.variant],
])
</script>

<template>
  <RouterLink v-if="to" :to="to" :class="classes" :aria-label="label" :title="label">
    <component :is="icon" v-if="icon" class="size-4 flex-none" aria-hidden="true" />
    <slot />
  </RouterLink>
  <button v-else :type="type" :class="classes" :disabled="disabled" :aria-label="label" :title="label">
    <component :is="icon" v-if="icon" class="size-4 flex-none" aria-hidden="true" />
    <slot />
  </button>
</template>
