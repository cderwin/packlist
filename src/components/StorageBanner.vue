<script setup lang="ts">
import { TriangleAlert, X } from '@lucide/vue'
import { dismissStorageError, storageError } from '@/library/store'
</script>

<template>
  <div v-if="storageError" class="border-b bg-danger-bg text-danger-fg" role="alert">
    <div class="mx-auto flex max-w-5xl items-start gap-2 px-4 py-2">
      <TriangleAlert class="mt-0.5 size-4 flex-none" aria-hidden="true" />
      <p class="flex-1">{{ storageError }}</p>
      <button type="button" class="rounded p-0.5 hover:bg-danger/20" aria-label="Dismiss" @click="dismissStorageError">
        <X class="size-4" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
