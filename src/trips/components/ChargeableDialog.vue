<script setup lang="ts">
import { computed } from 'vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import { bagName } from '@/library/lists'
import type { Trip } from '@/library/schema'
import { library } from '@/library/store'
import { chargeableEntries } from '@/library/trips'

/** The trip's chargeable items, to charge before leaving. A reference list: packing happens on the list itself. */
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ trip: Trip }>()

const rows = computed(() => {
  const bags = new Map(props.trip.bags.map((bag) => [bag.id, bagName(library, bag)]))
  return chargeableEntries(library, props.trip).map(({ entry, item }) => ({
    id: item.id,
    name: item.name,
    quantity: entry.quantity,
    bag: entry.bagId ? bags.get(entry.bagId) : undefined,
  }))
})
</script>

<template>
  <AppDialog v-model:open="open" title="Chargeable items" description="Charge these before you go.">
    <ul v-if="rows.length > 0" class="divide-y rounded-lg border" data-testid="chargeable-items">
      <li v-for="row in rows" :key="row.id" class="flex items-baseline gap-2 px-3 py-2">
        <span class="min-w-0 flex-1">
          {{ row.name }}
          <span v-if="row.quantity > 1" class="text-muted tabular-nums">×{{ row.quantity }}</span>
        </span>
        <span v-if="row.bag" class="text-xs text-muted">{{ row.bag }}</span>
      </li>
    </ul>
    <p v-else class="text-muted">
      Nothing on this trip needs charging. Mark items chargeable in the inventory to see them here.
    </p>
    <template #footer>
      <span class="flex-1" />
      <AppButton @click="open = false">Close</AppButton>
    </template>
  </AppDialog>
</template>
