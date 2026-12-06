<script setup lang="ts">
import { EllipsisVertical, type LucideIcon } from '@lucide/vue'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'

/** A "⋮" button with a menu of actions. Danger actions come last, after a separator. */
export interface Action {
  label: string
  icon: LucideIcon
  danger?: boolean
  select: () => void
}

const props = defineProps<{
  actions: readonly Action[]
  /** The button's accessible name, e.g. "Actions for Ice axe". */
  label: string
}>()

const safe = () => props.actions.filter((action) => !action.danger)
const dangerous = () => props.actions.filter((action) => action.danger)
</script>

<template>
  <DropdownMenuRoot :modal="false">
    <DropdownMenuTrigger
      class="rounded-md p-1.5 text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-accent data-[state=open]:bg-raised"
      :aria-label="label"
      :title="label"
    >
      <EllipsisVertical class="size-4" aria-hidden="true" />
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent align="end" :side-offset="4" class="z-50 min-w-40 rounded-lg border bg-surface p-1 shadow-lg">
        <DropdownMenuItem
          v-for="action in safe()"
          :key="action.label"
          class="flex cursor-default items-center gap-2 rounded px-2 py-1.5 outline-none select-none data-highlighted:bg-raised"
          @select="action.select"
        >
          <component :is="action.icon" class="size-4 text-muted" aria-hidden="true" />
          {{ action.label }}
        </DropdownMenuItem>
        <DropdownMenuSeparator v-if="safe().length && dangerous().length" class="my-1 h-px bg-line" />
        <DropdownMenuItem
          v-for="action in dangerous()"
          :key="action.label"
          class="flex cursor-default items-center gap-2 rounded px-2 py-1.5 text-danger outline-none select-none data-highlighted:bg-danger-bg data-highlighted:text-danger-fg"
          @select="action.select"
        >
          <component :is="action.icon" class="size-4" aria-hidden="true" />
          {{ action.label }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
