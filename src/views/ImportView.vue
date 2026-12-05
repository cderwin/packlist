<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { FileText, Import } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import PageHeader from '@/components/PageHeader.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import OutlineTree from '@/import/components/OutlineTree.vue'
import { applyImport, guessRoles, importSummary, parseOutline, planImport, type GroupRole } from '@/library/markdown'
import { library } from '@/library/store'

/** Importing a packing list written as a Markdown outline (e.g. an Obsidian note) as a template or a trip. */

const router = useRouter()
const fileInput = useTemplateRef<HTMLInputElement>('file')

const text = ref('')
const fileName = ref<string | null>(null)
const nodes = computed(() => parseOutline(text.value))
const roles = ref(new Map<string, GroupRole>())
// A new outline starts from guessed roles; the preview lets them be changed.
watch(nodes, (outline) => (roles.value = guessRoles(outline)), { immediate: true })
const rows = computed(() => planImport(nodes.value, roles.value))
const summary = computed(() => importSummary(library, rows.value))

const as = ref<'template' | 'trip'>('template')
const name = ref('')
const keepPacked = ref(true)
const defaultName = computed(() => fileName.value?.replace(/\.(md|markdown|txt)$/i, '') ?? 'Imported list')

async function openFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  text.value = await file.text()
  fileName.value = file.name
  if (fileInput.value) fileInput.value.value = ''
}

function setRole(id: string, role: GroupRole) {
  roles.value = new Map(roles.value).set(id, role)
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

function importList() {
  const list = applyImport(library, rows.value, {
    as: as.value,
    name: name.value.trim() || defaultName.value,
    keepPacked: keepPacked.value,
  })
  // The trip page comes in the next change; until then a trip import lands on the trip list.
  void router.push(as.value === 'template' ? { name: 'template', params: { id: list.id } } : { name: 'trips' })
}
</script>

<template>
  <PageHeader
    title="Import a list"
    description="Paste a packing list written as nested bullets (from Obsidian, a notes app, …) to make a template or trip from it."
  />
  <div class="grid gap-6 lg:grid-cols-2">
    <section class="space-y-2">
      <div class="flex items-center gap-2">
        <h2 class="eyebrow">Your list</h2>
        <AppButton class="ml-auto" size="sm" :icon="FileText" @click="fileInput?.click()">Open a file…</AppButton>
        <input ref="file" type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" class="hidden" @change="openFile" />
      </div>
      <textarea
        v-model="text"
        class="field min-h-72 tabular-nums lg:min-h-[28rem]"
        aria-label="Your list"
        :placeholder="'Ski gear:\n- pack\n    - essentials\n        - headlamp*\n        - 2x batteries\n- boot bag\n    - beacon*'"
        spellcheck="false"
      />
      <p class="text-muted">
        Indented bullets nest. Mark something packed with a trailing <span class="font-medium text-ink">*</span> or a
        <span class="font-medium text-ink">[x]</span> checkbox; give a quantity with
        <span class="font-medium text-ink">2x</span>.
      </p>
    </section>

    <section class="space-y-2">
      <h2 class="eyebrow">Preview</h2>
      <div v-if="rows.length === 0" class="rounded-lg border border-dashed px-4 py-10 text-center text-muted">
        Nothing to import yet.
      </div>
      <template v-else>
        <p class="text-muted">
          Choose what each group is: a <span class="text-ink">bag</span> its items go in, a
          <span class="text-ink">category</span> they belong to, or just a <span class="text-ink">heading</span>.
        </p>
        <div class="max-h-[28rem] overflow-y-auto rounded-lg border bg-surface p-3">
          <OutlineTree :nodes="nodes" :roles="roles" @role="setRole" />
        </div>
        <p class="text-muted" data-testid="import-summary">
          {{ plural(summary.items, 'item') }} ({{ summary.newItems }} new to your inventory),
          {{ plural(summary.categories, 'category', 'categories') }} ({{ summary.newCategories }} new),
          {{ plural(summary.bags, 'bag') }}<template v-if="summary.catalogBags"> ({{ summary.catalogBags }} from your bags)</template>.
          Items already in your inventory (same name) are reused.
        </p>
      </template>
    </section>
  </div>

  <section v-if="rows.length > 0" class="mt-6 space-y-4 rounded-lg border bg-surface p-4">
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div class="flex items-center gap-3">
        <span id="import-as">Import as</span>
        <SegmentedControl
          v-model="as"
          labelledby="import-as"
          :options="[
            { value: 'template', label: 'Template' },
            { value: 'trip', label: 'Trip' },
          ]"
        />
      </div>
      <label class="flex min-w-56 flex-1 items-center gap-3">
        <span>Name</span>
        <input v-model="name" class="field" :placeholder="defaultName" />
      </label>
    </div>
    <label v-if="as === 'trip' && summary.packed > 0" class="flex items-center gap-2">
      <input v-model="keepPacked" type="checkbox" />
      Start with the {{ summary.packed }} items marked packed already packed
    </label>
    <p v-if="as === 'template' && summary.packed > 0" class="text-muted">Templates don’t track packing, so the packed marks are left out.</p>
    <div class="flex justify-end">
      <AppButton variant="primary" :icon="Import" @click="importList">Import {{ as }}</AppButton>
    </div>
  </section>
</template>
