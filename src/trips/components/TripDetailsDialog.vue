<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import type { TripDetails } from '@/library/trips'

/** A trip's name, dates and notes. */
const open = defineModel<boolean>('open', { required: true })
const props = withDefaults(defineProps<{ initial: TripDetails; title?: string; submitLabel?: string }>(), {
  title: 'Trip details',
  submitLabel: 'Save',
})
const emit = defineEmits<{ submit: [details: TripDetails] }>()

const form = reactive({ name: '', startDate: '', endDate: '', notes: '' })
const submitted = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) return
  submitted.value = false
  const { name, startDate, endDate, notes } = props.initial
  Object.assign(form, { name, startDate: startDate ?? '', endDate: endDate ?? '', notes })
})

const errors = computed(() => ({
  name: form.name.trim() === '' ? 'Give it a name' : null,
  endDate: form.startDate && form.endDate && form.endDate < form.startDate ? 'Ends before it starts' : null,
}))

function submit() {
  submitted.value = true
  if (errors.value.name || errors.value.endDate) return
  emit('submit', {
    name: form.name.trim(),
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    notes: form.notes.trim(),
  })
  open.value = false
}
</script>

<template>
  <AppDialog v-model:open="open" :title="title">
    <form id="trip-details" class="space-y-4" novalidate @submit.prevent="submit">
      <label class="block space-y-1">
        <span class="font-medium">Name</span>
        <input v-model="form.name" class="field" autocomplete="off" />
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
      <label class="block space-y-1">
        <span class="font-medium">Notes</span>
        <textarea v-model="form.notes" class="field" rows="3" placeholder="Route, conditions, who’s bringing the rope…" />
      </label>
    </form>
    <template #footer>
      <AppButton @click="open = false">Cancel</AppButton>
      <AppButton variant="primary" type="submit" form="trip-details">{{ submitLabel }}</AppButton>
    </template>
  </AppDialog>
</template>
