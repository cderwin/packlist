<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, Search } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import AppSelect from '@/components/select/AppSelect.vue'
import CategoryPicker from '@/inventory/components/CategoryPicker.vue'
import ItemDialog from '@/inventory/components/ItemDialog.vue'
import { groupByCategory, matchesSearch } from '@/library/grouping'
import { addEntry, bagName, removeEntry, type AnyList } from '@/library/lists'
import { library } from '@/library/store'
import { formatGrams } from '@/settings/weightUnit'
import { useEntryCategory } from '../entryCategory'

/** Choosing inventory items for a list: ticking one adds it, unticking removes it. Can create new items too. */
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ list: AnyList }>()

const search = ref('')
const { choice: category, newName: newCategory, use: useCategory } = useEntryCategory(() => props.list)
const bagId = ref<string>('')
const bagOptions = computed(() => [
  { value: '', label: 'No bag' },
  ...props.list.bags.map((bag) => ({ value: bag.id, label: bagName(library, bag) })),
])
watch(open, (isOpen) => {
  if (isOpen) search.value = ''
})

const onList = computed(() => new Set(props.list.entries.map((entry) => entry.itemId)))
const categories = computed(() => new Map(library.categories.map((c) => [c.id, c])))
// Bags are added through the list's bags, so the picker offers everything else.
const candidates = computed(() =>
  library.items.filter(
    (item) =>
      !item.isBag &&
      (!item.archived || onList.value.has(item.id)) &&
      matchesSearch(item, item.categoryId ? categories.value.get(item.categoryId) : undefined, search.value),
  ),
)
const groups = computed(() => groupByCategory(library.categories, candidates.value))
const exactMatch = computed(() =>
  library.items.some((item) => item.name.toLowerCase() === search.value.trim().toLowerCase()),
)

function add(itemId: string) {
  addEntry(props.list, itemId, { categoryId: useCategory(), bagId: bagId.value || null })
}

function toggle(itemId: string, checked: boolean) {
  if (checked) add(itemId)
  else removeEntry(props.list, itemId)
}

const creating = ref(false)
function created(itemId: string) {
  add(itemId)
  search.value = ''
}
</script>

<template>
  <AppDialog v-model:open="open" title="Add items" wide description="Tick items to put them on the list. They’re grouped by inventory category here.">
    <div class="sticky -top-4 z-10 -mx-4 -mt-4 space-y-2 border-b bg-surface px-4 pt-4 pb-3">
      <label class="relative block">
        <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input v-model="search" type="search" class="field pl-8" placeholder="Search your inventory" aria-label="Search your inventory" />
      </label>
      <div class="flex flex-wrap items-center gap-2 text-muted">
        <span aria-hidden="true">Put new items in</span>
        <CategoryPicker
          v-model="category"
          v-model:new-name="newCategory"
          :categories="list.categories"
          class="w-36"
          size="sm"
          label="Category for new items"
        />
        <AppSelect
          v-if="list.bags.length > 0"
          v-model="bagId"
          class="w-36"
          size="sm"
          :options="bagOptions"
          :config="{ match: 'substring' }"
          label="Bag for new items"
        />
      </div>
    </div>

    <div class="mt-3 space-y-4">
      <AppButton v-if="search.trim() && !exactMatch" :icon="Plus" @click="creating = true">
        Create “{{ search.trim() }}”
      </AppButton>
      <p v-if="groups.length === 0 && !search.trim()" class="text-muted">
        Your inventory is empty. Create an item above, or add gear in the inventory.
      </p>
      <section v-for="group in groups" :key="group.category?.id ?? 'none'">
        <h3 class="eyebrow mb-1">{{ group.category?.name ?? 'Uncategorized' }}</h3>
        <ul class="divide-y rounded-lg border">
          <li v-for="item in group.members" :key="item.id">
            <label class="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-raised">
              <input
                type="checkbox"
                :checked="onList.has(item.id)"
                @change="toggle(item.id, ($event.target as HTMLInputElement).checked)"
              />
              <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
              <span class="text-muted tabular-nums">{{ formatGrams(item.weightG) }}</span>
            </label>
          </li>
        </ul>
      </section>
    </div>
    <template #footer>
      <span class="mr-auto text-muted tabular-nums">{{ list.entries.length }} on the list</span>
      <AppButton variant="primary" @click="open = false">Done</AppButton>
    </template>
  </AppDialog>
  <ItemDialog v-model:open="creating" :item-id="null" :name="search.trim()" @saved="created" />
</template>
