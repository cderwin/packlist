<script setup lang="ts">
import { X } from '@lucide/vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'

/** A modal dialog: a sheet from the bottom on phones, centered on larger screens. Actions go in the footer slot. */
const open = defineModel<boolean>('open', { required: true })

defineProps<{
  title: string
  description?: string | undefined
  /** Wider on larger screens, for lists (pickers). */
  wide?: boolean
}>()
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-page/70 backdrop-blur-sm" />
      <DialogContent
        class="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-xl border bg-surface shadow-xl sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl"
        :class="wide ? 'sm:max-w-2xl' : 'sm:max-w-md'"
        v-bind="description ? {} : { 'aria-describedby': undefined }"
      >
        <div class="flex items-start gap-2 px-4 pt-4">
          <div class="min-w-0 flex-1">
            <DialogTitle class="text-lg font-semibold tracking-tight">{{ title }}</DialogTitle>
            <DialogDescription v-if="description" class="mt-0.5 text-muted">{{ description }}</DialogDescription>
          </div>
          <DialogClose class="-m-1 rounded-md p-1.5 text-muted hover:bg-raised hover:text-ink" aria-label="Close">
            <X class="size-4" aria-hidden="true" />
          </DialogClose>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-4">
          <slot />
        </div>
        <div
          v-if="$slots.footer"
          class="flex flex-wrap items-center justify-end gap-2 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3"
        >
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
