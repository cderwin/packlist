<script setup lang="ts">
import { computed } from 'vue'
import AppButton from './AppButton.vue'
import AppDialog from './AppDialog.vue'
import { pendingConfirm, settleConfirm } from './confirm'

const open = computed({
  get: () => pendingConfirm.value !== null,
  set: (value) => {
    if (!value) settleConfirm(false)
  },
})
</script>

<template>
  <AppDialog v-if="pendingConfirm" v-model:open="open" :title="pendingConfirm.title">
    <p>{{ pendingConfirm.message }}</p>
    <template #footer>
      <AppButton @click="settleConfirm(false)">Cancel</AppButton>
      <AppButton :variant="pendingConfirm.danger === false ? 'primary' : 'danger'" @click="settleConfirm(true)">
        {{ pendingConfirm.confirmLabel }}
      </AppButton>
    </template>
  </AppDialog>
</template>
