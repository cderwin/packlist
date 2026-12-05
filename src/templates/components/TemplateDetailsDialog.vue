<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'

/** A template's name and description, for a new template or an existing one. */
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{
  title: string
  submitLabel: string
  initial?: { name: string; description: string }
}>()
const emit = defineEmits<{ submit: [details: { name: string; description: string }] }>()

const form = reactive({ name: '', description: '' })
const submitted = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) return
  submitted.value = false
  Object.assign(form, props.initial ?? { name: '', description: '' })
})

function submit() {
  submitted.value = true
  if (form.name.trim() === '') return
  emit('submit', { name: form.name.trim(), description: form.description.trim() })
  open.value = false
}
</script>

<template>
  <AppDialog v-model:open="open" :title="title">
    <form id="template-details" class="space-y-4" novalidate @submit.prevent="submit">
      <label class="block space-y-1">
        <span class="font-medium">Name</span>
        <input v-model="form.name" class="field" autocomplete="off" placeholder="e.g. Ski touring day" />
        <span v-if="submitted && form.name.trim() === ''" class="text-danger">Give it a name</span>
      </label>
      <label class="block space-y-1">
        <span class="font-medium">Description</span>
        <textarea v-model="form.description" class="field" rows="2" placeholder="When you use it (optional)" />
      </label>
    </form>
    <template #footer>
      <AppButton @click="open = false">Cancel</AppButton>
      <AppButton variant="primary" type="submit" form="template-details">{{ submitLabel }}</AppButton>
    </template>
  </AppDialog>
</template>
