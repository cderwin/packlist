<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import AppSelect from '@/components/select/AppSelect.vue'
import { addBag, bagName, renameBag, type AnyList } from '@/library/lists'
import type { ListBag } from '@/library/schema'
import { library } from '@/library/store'
import { formatGrams } from '@/settings/weightUnit'
import { confirmRemoveBag } from '../removeBag'

/** A list's bags: from the inventory's bags (their weight counts) or ad hoc ones, by name. */
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ list: AnyList }>()

const items = computed(() => new Map(library.items.map((item) => [item.id, item])))
const inventoryBags = computed(() =>
  library.items
    .filter((item) => item.isBag && !item.archived)
    .filter((item) => !props.list.bags.some((bag) => bag.kind === 'catalog' && bag.itemId === item.id))
    .sort((a, b) => a.name.localeCompare(b.name)),
)
const count = (bag: ListBag) => props.list.entries.filter((entry) => entry.bagId === bag.id).length

const catalogChoice = ref('')
const catalogOptions = computed(() =>
  inventoryBags.value.map((item) => ({ value: item.id, label: item.name, hint: formatGrams(item.weightG) })),
)
const adhocName = ref('')

function addCatalog() {
  if (!catalogChoice.value) return
  addBag(props.list, { itemId: catalogChoice.value })
  catalogChoice.value = ''
}

function addAdhoc() {
  if (adhocName.value.trim() === '') return
  addBag(props.list, { name: adhocName.value })
  adhocName.value = ''
}

function rename(bag: ListBag, event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value.trim() === '') input.value = bagName(library, bag)
  else renameBag(props.list, bag.id, input.value)
}
</script>

<template>
  <AppDialog v-model:open="open" title="Bags" description="Where things go. Removing a bag leaves its items on the list.">
    <ul v-if="list.bags.length > 0" class="space-y-2">
      <li v-for="bag in list.bags" :key="bag.id" class="flex items-center gap-2">
        <input
          v-if="bag.kind === 'adhoc'"
          :value="bag.name"
          class="field flex-1"
          :aria-label="`Name of ${bag.name}`"
          @change="rename(bag, $event)"
        />
        <span v-else class="flex-1 px-3 py-1.5">
          {{ bagName(library, bag) }}
          <span class="text-muted tabular-nums">· {{ formatGrams(items.get(bag.itemId)?.weightG ?? null) }}</span>
        </span>
        <span class="text-xs text-muted tabular-nums">{{ count(bag) }} item{{ count(bag) === 1 ? '' : 's' }}</span>
        <AppButton variant="ghost" :icon="Trash2" :label="`Remove ${bagName(library, bag)}`" @click="confirmRemoveBag(library, list, bag)" />
      </li>
    </ul>
    <p v-else class="text-muted">No bags yet.</p>

    <div class="mt-5 space-y-3 border-t pt-4">
      <form v-if="inventoryBags.length > 0" class="flex gap-2" @submit.prevent="addCatalog">
        <AppSelect
          v-model="catalogChoice"
          class="flex-1"
          :options="catalogOptions"
          :config="{ match: 'fuzzy' }"
          placeholder="One of your bags…"
          label="One of your bags"
        />
        <AppButton type="submit" :icon="Plus" :disabled="!catalogChoice">Add</AppButton>
      </form>
      <form class="flex gap-2" @submit.prevent="addAdhoc">
        <input v-model="adhocName" class="field flex-1" placeholder="Another bag, e.g. Boot bag" aria-label="Another bag" />
        <AppButton type="submit" :icon="Plus" :disabled="adhocName.trim() === ''">Add</AppButton>
      </form>
      <p v-if="library.items.every((item) => !item.isBag)" class="text-muted">
        Add your packs to the inventory as bags to count their weight.
      </p>
    </div>
    <template #footer>
      <AppButton variant="primary" @click="open = false">Done</AppButton>
    </template>
  </AppDialog>
</template>
