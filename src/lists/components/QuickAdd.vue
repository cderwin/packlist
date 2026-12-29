<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppSelect from '@/components/select/AppSelect.vue'
import { resolveCategoryChoice, UNCATEGORIZED } from '@/inventory/categoryChoice'
import CategoryPicker from '@/inventory/components/CategoryPicker.vue'
import ItemDialog from '@/inventory/components/ItemDialog.vue'
import { findItemByName, itemUsage } from '@/library/items'
import { addItemByName, bagName, type AnyList } from '@/library/lists'
import { library } from '@/library/store'

/**
 * Adding to a list by typing a name: an inventory item with that name goes on the list, and any other name becomes
 * a new inventory item first. Suggests inventory items as you type: grouped by category, the ones on more lists first.
 */
const props = defineProps<{ list: AnyList }>()

const name = ref('')
// Remembered between adds: several new things in a row usually share a category or bag.
const category = ref(UNCATEGORIZED)
const newCategory = ref('')
const bagId = ref('')
const result = ref<{ itemId: string; text: string; created: boolean } | null>(null)

const onList = computed(() => new Set(props.list.entries.map((entry) => entry.itemId)))
const categoryNames = computed(() => new Map(library.categories.map((c) => [c.id, c.name])))
const suggestions = computed(() =>
  library.items
    .filter((item) => !item.archived && !item.isBag && !onList.value.has(item.id))
    .map((item) => {
      const usage = itemUsage(library, item.id)
      const category = item.categoryId ? categoryNames.value.get(item.categoryId) : undefined
      return {
        value: item.name,
        label: item.name,
        group: category ?? 'Uncategorized',
        keywords: category,
        weight: usage.templates.length + usage.trips.length,
      }
    }),
)
const bagOptions = computed(() => [
  { value: '', label: 'No bag' },
  ...props.list.bags.map((bag) => ({ value: bag.id, label: bagName(library, bag) })),
])

// A category only matters for a new item; an existing one keeps its own.
const isNew = computed(() => name.value.trim() !== '' && !findItemByName(library, name.value))

function add() {
  if (name.value.trim() === '') return
  let categoryId: string | null = null
  if (isNew.value) {
    categoryId = resolveCategoryChoice(library, category.value, newCategory.value)
    // A category made here is chosen from now on, like any other.
    category.value = categoryId ?? UNCATEGORIZED
    newCategory.value = ''
  }
  const { item, created, alreadyListed } = addItemByName(library, props.list, name.value, {
    categoryId,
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
      <!-- Picking a suggestion (or Enter on what's typed) adds it straight away. -->
      <AppSelect
        v-model="name"
        mode="text"
        class="min-w-0 sm:flex-1"
        :options="suggestions"
        :config="{ match: 'fuzzy', limit: 8 }"
        placeholder="Add an item by name"
        label="Add an item by name"
        @pick="(picked) => ((name = picked), add())"
      />
      <div
        v-if="isNew || list.bags.length > 0"
        class="col-span-2 row-start-2 grid auto-cols-fr grid-flow-col gap-2 sm:contents"
      >
        <CategoryPicker
          v-if="isNew"
          v-model="category"
          v-model:new-name="newCategory"
          :categories="library.categories"
          class="sm:w-44"
          label="Category for the new item"
        />
        <AppSelect
          v-if="list.bags.length > 0"
          v-model="bagId"
          class="sm:w-40"
          :options="bagOptions"
          :config="{ match: 'substring' }"
          label="Bag"
        />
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
