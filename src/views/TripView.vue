<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { BatteryCharging, ClipboardList, Copy, Pencil, Trash2 } from '@lucide/vue'
import ActionMenu from '@/components/ActionMenu.vue'
import AppButton from '@/components/AppButton.vue'
import { confirm } from '@/components/confirm'
import PageHeader from '@/components/PageHeader.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import { library } from '@/library/store'
import { copyTrip, deleteTrip, formatTripDates, templateFromTrip, updateTrip, type TripDetails } from '@/library/trips'
import ListEditor from '@/lists/components/ListEditor.vue'
import TotalsPanel from '@/lists/components/TotalsPanel.vue'
import TemplateDetailsDialog from '@/templates/components/TemplateDetailsDialog.vue'
import ChargeableDialog from '@/trips/components/ChargeableDialog.vue'
import PackList from '@/trips/components/PackList.vue'
import TripDetailsDialog from '@/trips/components/TripDetailsDialog.vue'

const props = defineProps<{ id: string }>()
const router = useRouter()

const trip = computed(() => library.trips.find((t) => t.id === props.id))
const dates = computed(() => (trip.value ? formatTripDates(trip.value) : null))
const sources = computed(() =>
  (trip.value?.templateIds ?? [])
    .map((id) => library.templates.find((t) => t.id === id))
    .filter((template) => template !== undefined),
)

// Packing is what a trip page is for, unless there's nothing to pack yet.
const initialMode = () => (trip.value && trip.value.entries.length > 0 ? 'pack' : 'edit')
const mode = ref<'pack' | 'edit'>(initialMode())
// Going to another trip (a copy just made) reuses this page, so it starts over.
watch(
  () => props.id,
  () => (mode.value = initialMode()),
)
const MODES = [
  { value: 'pack' as const, label: 'Pack' },
  { value: 'edit' as const, label: 'Edit list' },
]

const editing = ref(false)
const chargeableOpen = ref(false)
const savingTemplate = ref(false)
const copying = ref(false)

function copyToNewTrip(details: TripDetails) {
  const copy = copyTrip(library, props.id, details)
  if (copy) void router.push({ name: 'trip', params: { id: copy.id } })
}

function saveAsTemplate(details: { name: string; description: string }) {
  const template = templateFromTrip(library, props.id, details.name)
  if (!template) return
  template.description = details.description
  void router.push({ name: 'template', params: { id: template.id } })
}

async function remove() {
  if (!trip.value) return
  const confirmed = await confirm({
    title: `Delete ${trip.value.name}?`,
    message: 'Its list goes with it. Your inventory and templates stay as they are.',
    confirmLabel: 'Delete',
  })
  if (!confirmed) return
  deleteTrip(library, props.id)
  void router.push({ name: 'trips' })
}

const actions = [
  { label: 'Edit details', icon: Pencil, select: () => (editing.value = true) },
  { label: 'Copy to new trip', icon: Copy, select: () => (copying.value = true) },
  { label: 'Save as template', icon: ClipboardList, select: () => (savingTemplate.value = true) },
  { label: 'Delete', icon: Trash2, danger: true, select: () => void remove() },
]
</script>

<template>
  <template v-if="trip">
    <PageHeader :title="trip.name" :description="dates ?? undefined">
      <template #actions>
        <!-- Just the icon on phones, where the header is short of room. -->
        <AppButton class="max-sm:hidden" :icon="BatteryCharging" @click="chargeableOpen = true">Chargeable items</AppButton>
        <AppButton class="sm:hidden" :icon="BatteryCharging" label="Chargeable items" @click="chargeableOpen = true" />
        <SegmentedControl v-model="mode" :options="MODES" labelledby="trip-mode" />
        <span id="trip-mode" class="sr-only">Mode</span>
        <ActionMenu :actions="actions" :label="`Actions for ${trip.name}`" />
      </template>
    </PageHeader>
    <p v-if="trip.notes" class="-mt-3 mb-6 whitespace-pre-line text-muted">{{ trip.notes }}</p>
    <div :key="trip.id" class="grid items-start gap-6 lg:grid-cols-[1fr_16rem]">
      <PackList v-if="mode === 'pack'" :trip="trip" />
      <ListEditor v-else :list="trip" />
      <div class="space-y-3 lg:sticky lg:top-18">
        <TotalsPanel :list="trip" />
        <p v-if="sources.length > 0" class="px-1 text-xs text-muted">
          Started from
          <template v-for="(template, index) in sources" :key="template.id">
            <RouterLink :to="{ name: 'template', params: { id: template.id } }" class="text-link hover:underline">{{
              template.name
            }}</RouterLink
            >{{ index < sources.length - 1 ? ', ' : '.' }}
          </template>
        </p>
      </div>
    </div>
    <ChargeableDialog v-model:open="chargeableOpen" :trip="trip" />
    <TripDetailsDialog
      v-model:open="editing"
      :initial="{ name: trip.name, startDate: trip.startDate, endDate: trip.endDate, notes: trip.notes }"
      @submit="updateTrip(library, trip.id, $event)"
    />
    <TripDetailsDialog
      v-model:open="copying"
      title="Copy to new trip"
      submit-label="Create trip"
      :initial="{ name: '', startDate: null, endDate: null, notes: '' }"
      @submit="copyToNewTrip"
    />
    <TemplateDetailsDialog
      v-model:open="savingTemplate"
      title="Save as template"
      submit-label="Save template"
      :initial="{ name: trip.name, description: '' }"
      @submit="saveAsTemplate"
    />
  </template>
  <template v-else>
    <PageHeader title="Trip not found" description="It may have been deleted." />
    <AppButton :to="{ name: 'trips' }">Back to trips</AppButton>
  </template>
</template>
