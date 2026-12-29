<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import PageHeader from '@/components/PageHeader.vue'
import { createTrip, mergeTemplates } from '@/library/lists'
import { library } from '@/library/store'
import { listTotals } from '@/library/weights'
import { formatGrams } from '@/settings/weightUnit'

/** Starting a trip: its details, and the templates (any number) its list starts from. */
const route = useRoute()
const router = useRouter()

const preselected = [route.query.template].flat().filter((id): id is string => typeof id === 'string')
const form = reactive({
  name: '',
  startDate: '',
  endDate: '',
  templateIds: library.templates.filter((t) => preselected.includes(t.id)).map((t) => t.id),
})
const submitted = ref(false)

const templates = computed(() => [...library.templates].sort((a, b) => a.name.localeCompare(b.name)))
// In the order they were ticked: the first one's category and bag assignments win when templates overlap.
const chosen = computed(() =>
  form.templateIds.map((id) => library.templates.find((t) => t.id === id)).filter((t) => t !== undefined),
)
const preview = computed(() => {
  const merged = mergeTemplates(library, chosen.value)
  return { items: merged.entries.length, bags: merged.bags.length, totalG: listTotals(library, merged).totalG }
})
const errors = computed(() => ({
  name: form.name.trim() === '' ? 'Give it a name' : null,
  endDate: form.startDate && form.endDate && form.endDate < form.startDate ? 'Ends before it starts' : null,
}))

function create() {
  submitted.value = true
  if (errors.value.name || errors.value.endDate) return
  const trip = createTrip(library, {
    name: form.name,
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    templateIds: form.templateIds,
  })
  void router.push({ name: 'trip', params: { id: trip.id } })
}
</script>

<template>
  <PageHeader title="New trip" />
  <form class="max-w-2xl space-y-6" novalidate @submit.prevent="create">
    <section class="space-y-4 rounded-lg border bg-surface p-4">
      <label class="block space-y-1">
        <span class="font-medium">Name</span>
        <input v-model="form.name" class="field" autocomplete="off" placeholder="e.g. Baker, Easton Glacier" />
        <span v-if="submitted && errors.name" class="text-danger">{{ errors.name }}</span>
      </label>
      <div class="grid grid-cols-2 gap-4">
        <label class="block space-y-1">
          <span class="font-medium">Starts</span>
          <input v-model="form.startDate" type="date" class="field" />
        </label>
        <label class="block space-y-1">
          <span class="font-medium">Ends</span>
          <input v-model="form.endDate" type="date" class="field" :min="form.startDate || undefined" />
        </label>
      </div>
      <p v-if="errors.endDate" class="text-danger">{{ errors.endDate }}</p>
    </section>

    <section class="space-y-2">
      <h2 class="eyebrow">Start from</h2>
      <p class="text-muted">
        Pick any number of templates; each item comes once, at the largest quantity. The trip is a copy: changing it
        won’t change them.
      </p>
      <ul v-if="templates.length > 0" class="divide-y rounded-lg border bg-surface">
        <li v-for="template in templates" :key="template.id">
          <label class="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-raised">
            <input v-model="form.templateIds" type="checkbox" :value="template.id" />
            <span class="min-w-0 flex-1">
              <span class="block">{{ template.name }}</span>
              <span v-if="template.description" class="block truncate text-xs text-muted">{{ template.description }}</span>
            </span>
            <span class="text-xs text-muted tabular-nums">{{ template.entries.length }} items</span>
          </label>
        </li>
      </ul>
      <p v-else class="rounded-lg border border-dashed px-3 py-4 text-muted">
        No templates yet: the trip will start empty, and you can add items to it.
      </p>
      <p class="text-muted tabular-nums" data-testid="new-trip-preview">
        {{ preview.items }} item{{ preview.items === 1 ? '' : 's' }}, {{ preview.bags }} bag{{ preview.bags === 1 ? '' : 's' }},
        {{ formatGrams(preview.totalG) }}
      </p>
    </section>

    <div class="flex justify-end gap-2">
      <AppButton :to="{ name: 'trips' }">Cancel</AppButton>
      <AppButton variant="primary" type="submit" :icon="Plus">Create trip</AppButton>
    </div>
  </form>
</template>
