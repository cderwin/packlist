<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { ClipboardList, FileText, Plus } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
import { createTemplate } from '@/library/lists'
import { library } from '@/library/store'
import { listTotals } from '@/library/weights'
import { formatGrams } from '@/settings/weightUnit'
import TemplateDetailsDialog from '@/templates/components/TemplateDetailsDialog.vue'

const router = useRouter()
const creating = ref(false)

const templates = computed(() =>
  [...library.templates]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((template) => ({ template, totalG: listTotals(library, template).totalG })),
)

function create(details: { name: string; description: string }) {
  const template = createTemplate(library, details)
  void router.push({ name: 'template', params: { id: template.id } })
}
</script>

<template>
  <PageHeader title="Templates" description="Reusable lists to start trips from.">
    <template #actions>
      <AppButton :icon="FileText" :to="{ name: 'import' }">Import</AppButton>
      <AppButton variant="primary" :icon="Plus" @click="creating = true">New template</AppButton>
    </template>
  </PageHeader>

  <EmptyState
    v-if="templates.length === 0"
    :icon="ClipboardList"
    title="No templates yet"
    description="A template is the list you start from for a kind of trip: a ski tour, a glacier trip, an overnight. Trips can combine several."
  >
    <div class="mt-4 flex flex-wrap justify-center gap-2">
      <AppButton :icon="FileText" :to="{ name: 'import' }">Import a list</AppButton>
      <AppButton variant="primary" :icon="Plus" @click="creating = true">New template</AppButton>
    </div>
  </EmptyState>

  <ul v-else class="grid gap-3 sm:grid-cols-2">
    <li v-for="{ template, totalG } in templates" :key="template.id">
      <RouterLink
        :to="{ name: 'template', params: { id: template.id } }"
        class="block h-full rounded-lg border bg-surface p-4 hover:border-accent/60 hover:bg-raised"
      >
        <div class="font-medium">{{ template.name }}</div>
        <p v-if="template.description" class="mt-0.5 line-clamp-2 text-muted">{{ template.description }}</p>
        <p class="mt-2 text-xs text-muted tabular-nums">
          {{ template.entries.length }} item{{ template.entries.length === 1 ? '' : 's' }} · {{ formatGrams(totalG) }}
        </p>
      </RouterLink>
    </li>
  </ul>

  <TemplateDetailsDialog v-model:open="creating" title="New template" submit-label="Create" @submit="create" />
</template>
