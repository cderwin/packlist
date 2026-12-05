<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Plus } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import ItemDialog from '@/inventory/components/ItemDialog.vue'
import { findItemByName } from '@/library/items'
import { addItemByName, bagName, type AnyList } from '@/library/lists'
import { library } from '@/library/store'

/**
 * Adding to a list by typing a name: an inventory item with that name goes on the list, and any other name becomes
 * a new inventory item first. Suggests inventory items as you type.
 */
const props = defineProps<{ list: AnyList }>()

const name = ref('')
// Remembered between adds: several new things in a row usually share a category or bag.
const categoryId = ref('')
const bagId = ref('')
const result = ref<{ itemId: string; text: string; created: boolean } | null>(null)
const suggestionsId = useId()

const onList = computed(() => new Set(props.list.entries.map((entry) => entry.itemId)))
const suggestions = computed(() =>
  library.items
    .filter((item) => !item.archived && !item.isBag && !onList.value.has(item.id))
    .map((item) => item.name)
    .sort((a, b) => a.localeCompare(b)),
)
// A category only matters for a new item; an existing one keeps its own.
const isNew = computed(() => name.value.trim() !== '' && !findItemByName(library, name.value))

function add() {
  if (name.value.trim() === '') return
  const { item, created, alreadyListed } = addItemByName(library, props.list, name.value, {
    categoryId: categoryId.value || null,
    bagId: bagId.value || null,
  })
  result.value = {
    itemId: item.id,
    created,
    text: alreadyListed
      ? `${item.name} is already on the list.`
      : created
        ? `Added ${item.name}, new to your inventory.`
        : `Added ${item.name}.`,
  }
  name.value = ''
}

const detailsOpen = ref(false)
</script>

<template>
  <div class="space-y-1.5">
    <!-- Phones: name and Add on one row, the selects below. Wider: one row, Add last. -->
    <form class="grid grid-cols-[1fr_auto] gap-2 sm:flex" @submit.prevent="add">
      <input
        v-model="name"
        class="field min-w-0 sm:flex-1"
        :list="suggestionsId"
        placeholder="Add an item by name"
        aria-label="Add an item by name"
        autocomplete="off"
        enterkeyhint="done"
      />
      <datalist :id="suggestionsId">
        <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
      </datalist>
      <div
        v-if="isNew || list.bags.length > 0"
        class="col-span-2 row-start-2 grid auto-cols-fr grid-flow-col gap-2 sm:contents"
      >
        <select v-if="isNew" v-model="categoryId" class="field sm:w-auto" aria-label="Category for the new item">
          <option value="">Uncategorized</option>
          <option v-for="category in library.categories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>
        <select v-if="list.bags.length > 0" v-model="bagId" class="field sm:w-auto" aria-label="Bag">
          <option value="">No bag</option>
          <option v-for="bag in list.bags" :key="bag.id" :value="bag.id">{{ bagName(library, bag) }}</option>
        </select>
      </div>
      <AppButton class="sm:order-last" type="submit" :icon="Plus" :disabled="name.trim() === ''">Add</AppButton>
    </form>
    <p v-if="result" class="text-xs text-muted" role="status">
      {{ result.text }}
      <button v-if="result.created" type="button" class="text-link hover:underline" @click="detailsOpen = true">
        Add its weight and details
      </button>
    </p>
    <ItemDialog v-model:open="detailsOpen" :item-id="result?.itemId ?? null" />
  </div>
</template>
