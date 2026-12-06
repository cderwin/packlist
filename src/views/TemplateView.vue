<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Copy, Mountain, Pencil, Trash2 } from '@lucide/vue'
import ActionMenu from '@/components/ActionMenu.vue'
import AppButton from '@/components/AppButton.vue'
import { confirm } from '@/components/confirm'
import PageHeader from '@/components/PageHeader.vue'
import { deleteTemplate, duplicateTemplate, updateTemplate } from '@/library/lists'
import { library } from '@/library/store'
import ListEditor from '@/lists/components/ListEditor.vue'
import TotalsPanel from '@/lists/components/TotalsPanel.vue'
import TemplateDetailsDialog from '@/templates/components/TemplateDetailsDialog.vue'

const props = defineProps<{ id: string }>()
const router = useRouter()

const template = computed(() => library.templates.find((t) => t.id === props.id))
const editing = ref(false)

function duplicate() {
  const copy = duplicateTemplate(library, props.id)
  if (copy) void router.push({ name: 'template', params: { id: copy.id } })
}

async function remove() {
  if (!template.value) return
  const confirmed = await confirm({
    title: `Delete ${template.value.name}?`,
    message: 'Trips started from it keep their lists. Its items stay in your inventory.',
    confirmLabel: 'Delete',
  })
  if (!confirmed) return
  deleteTemplate(library, props.id)
  void router.push({ name: 'templates' })
}

const actions = [
  { label: 'Edit details', icon: Pencil, select: () => (editing.value = true) },
  { label: 'Duplicate', icon: Copy, select: duplicate },
  { label: 'Delete', icon: Trash2, danger: true, select: () => void remove() },
]
</script>

<template>
  <template v-if="template">
    <PageHeader :title="template.name" :description="template.description || undefined">
      <template #actions>
        <AppButton :icon="Mountain" :to="{ name: 'trip-new', query: { template: template.id } }">Start a trip</AppButton>
        <ActionMenu :actions="actions" :label="`Actions for ${template.name}`" />
      </template>
    </PageHeader>
    <div class="grid items-start gap-6 lg:grid-cols-[1fr_16rem]">
      <ListEditor :list="template" />
      <TotalsPanel class="lg:sticky lg:top-18" :list="template" />
    </div>
    <TemplateDetailsDialog
      v-model:open="editing"
      title="Edit template"
      submit-label="Save"
      :initial="{ name: template.name, description: template.description }"
      @submit="updateTemplate(library, template.id, $event)"
    />
  </template>
  <template v-else>
    <PageHeader title="Template not found" description="It may have been deleted." />
    <AppButton :to="{ name: 'templates' }">Back to templates</AppButton>
  </template>
</template>
