<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { Download, FileText, Upload } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import { confirm } from '@/components/confirm'
import { library, replaceLibrary } from '@/library/store'
import { exportFileName, LibraryFormatError, parseLibrary, serializeLibrary } from '@/library/storage'
import type { Library } from '@/library/schema'

/** Exporting the library to a JSON file, and replacing it with one: the backup for local-only storage. */

const fileInput = useTemplateRef<HTMLInputElement>('file')
const message = ref<{ tone: 'good' | 'danger'; text: string } | null>(null)

function describe(lib: Pick<Library, 'items' | 'templates' | 'trips'>): string {
  const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`
  return [count(lib.items.length, 'item'), count(lib.templates.length, 'template'), count(lib.trips.length, 'trip')].join(', ')
}

const summary = computed(() => describe(library))

function exportLibrary() {
  const blob = new Blob([serializeLibrary(library)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = exportFileName()
  link.click()
  URL.revokeObjectURL(url)
}

async function importLibrary(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  message.value = null
  try {
    const next = parseLibrary(await file.text())
    const confirmed = await confirm({
      title: 'Replace everything?',
      message: `Your ${summary.value} will be replaced with the ${describe(next)} in ${file.name}. Export first if you want to keep a copy.`,
      confirmLabel: 'Replace',
    })
    if (!confirmed) return
    replaceLibrary(next)
    message.value = { tone: 'good', text: `Imported ${describe(next)}.` }
  } catch (error) {
    if (!(error instanceof LibraryFormatError)) throw error
    message.value = { tone: 'danger', text: error.message }
  } finally {
    if (fileInput.value) fileInput.value.value = '' // so choosing the same file again still imports it
  }
}
</script>

<template>
  <section class="rounded-lg border bg-surface p-4">
    <h2 class="eyebrow mb-1">Data</h2>
    <p class="mb-3 text-muted">
      Everything is kept in this browser ({{ summary }}). Export a copy to back it up or move it to another device.
    </p>
    <div class="flex flex-wrap gap-2">
      <AppButton :icon="Download" @click="exportLibrary">Export</AppButton>
      <AppButton :icon="Upload" @click="fileInput?.click()">Import…</AppButton>
      <AppButton :icon="FileText" :to="{ name: 'import' }">Import a Markdown list</AppButton>
      <input ref="file" type="file" accept="application/json,.json" class="hidden" @change="importLibrary" />
    </div>
    <p
      v-if="message"
      class="mt-3 rounded-md px-3 py-2"
      :class="message.tone === 'good' ? 'bg-good-bg text-good-fg' : 'bg-danger-bg text-danger-fg'"
      role="status"
    >
      {{ message.text }}
    </p>
  </section>
</template>
