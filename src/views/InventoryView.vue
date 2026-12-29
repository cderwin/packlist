<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Backpack, FileText, FolderCog, Package, Plus, Search, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import { openDetails } from '@/components/details'
import DragHandle from '@/components/DragHandle.vue'
import EditableName from '@/components/EditableName.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
import { vSortable } from '@/components/sortable'
import CategoriesDialog from '@/inventory/components/CategoriesDialog.vue'
import ItemDialog from '@/inventory/components/ItemDialog.vue'
import ItemRow from '@/inventory/components/ItemRow.vue'
import { confirmRemoveCategory } from '@/inventory/removeCategory'
import { confirmRemoveItem } from '@/inventory/removeItem'
import { dropCategory, renameCategory } from '@/library/categories'
import { groupByCategory, matchesSearch } from '@/library/grouping'
import { dropItem } from '@/library/items'
import type { Placement } from '@/library/order'
import type { Item } from '@/library/schema'
import { library } from '@/library/store'
import { formatGrams } from '@/settings/weightUnit'

const search = ref('')
const showArchived = ref(false)

const categories = computed(() => new Map(library.categories.map((c) => [c.id, c])))
const visible = computed(() =>
  library.items.filter(
    (item) =>
      (showArchived.value || !item.archived) &&
      matchesSearch(item, item.categoryId ? categories.value.get(item.categoryId) : undefined, search.value),
  ),
)
// Bags are the bag catalog, so they get their own group at the top rather than sitting in their categories.
const bags = computed(() => visible.value.filter((item) => item.isBag))
const groups = computed(() =>
  groupByCategory(
    library.categories,
    visible.value.filter((item) => !item.isBag),
  ),
)
const archivedCount = computed(() => library.items.filter((item) => item.archived).length)

// Items drag between categories (recategorizing them); bags only reorder among themselves.
const categoryDrag = useId()
const bagDrag = useId()
const NO_CATEGORY = 'none'
function dropIntoCategory(id: string, key: string, placement: Placement) {
  dropItem(library, id, key === NO_CATEGORY ? null : key, placement)
}
function dropBag(id: string, _key: string, placement: Placement) {
  const bag = library.items.find((item) => item.id === id)
  if (bag) dropItem(library, id, bag.categoryId, placement)
}

// Categories drag too (Bags stays first, uncategorized last).
const sectionDrag = useId()
const categoryIds = computed(() => groups.value.flatMap((group) => (group.category ? [group.category.id] : [])))
const dropSection = (id: string, _key: string, placement: Placement) => dropCategory(library, id, placement)

const total = (items: Item[]) => items.reduce((sum, item) => sum + (item.weightG ?? 0), 0)

// One dialog for adding and editing; these say which.
const dialog = ref({ open: false, itemId: null as string | null, categoryId: null as string | null, isBag: false })
const categoriesOpen = ref(false)

function edit(item: Item) {
  dialog.value = { open: true, itemId: item.id, categoryId: null, isBag: false }
}

function add(categoryId: string | null = null, isBag = false) {
  dialog.value = { open: true, itemId: null, categoryId, isBag }
}
</script>

<template>
  <PageHeader title="Inventory" description="All your gear, and the bags you carry it in.">
    <template #actions>
      <AppButton :icon="FolderCog" @click="categoriesOpen = true">Categories</AppButton>
      <AppButton variant="primary" :icon="Plus" @click="add()">Add item</AppButton>
    </template>
  </PageHeader>

  <EmptyState
    v-if="library.items.length === 0"
    :icon="Package"
    title="No items yet"
    description="Add your gear once here, then build templates and trips from it."
  >
    <div class="mt-4 flex flex-wrap justify-center gap-2">
      <AppButton :icon="FileText" :to="{ name: 'import' }">Import a list</AppButton>
      <AppButton :icon="Backpack" @click="add(null, true)">Add a bag</AppButton>
      <AppButton variant="primary" :icon="Plus" @click="add()">Add item</AppButton>
    </div>
  </EmptyState>

  <template v-else>
    <div class="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <label class="relative min-w-48 flex-1">
        <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input v-model="search" type="search" class="field pl-8" placeholder="Search items" aria-label="Search items" />
      </label>
      <label v-if="archivedCount > 0" class="flex items-center gap-2 text-muted">
        <input v-model="showArchived" type="checkbox" />
        Show archived ({{ archivedCount }})
      </label>
    </div>

    <p v-if="visible.length === 0" class="text-muted">Nothing matches “{{ search }}”.</p>

    <div
      v-sortable="{ group: sectionDrag, key: 'sections', ids: categoryIds, onDrop: dropSection, handle: 'section' }"
      class="space-y-6"
    >
      <section v-if="bags.length > 0" aria-labelledby="bags-heading">
        <div class="mb-1.5 flex items-center gap-2">
          <h2 id="bags-heading" class="eyebrow">Bags</h2>
          <span class="text-xs text-muted tabular-nums">{{ bags.length }}</span>
          <AppButton class="ml-auto" size="sm" variant="ghost" :icon="Plus" label="Add a bag" @click="add(null, true)" />
        </div>
        <ul
          v-sortable="{ group: bagDrag, key: 'bags', ids: bags.map((bag) => bag.id), onDrop: dropBag }"
          class="divide-y overflow-hidden rounded-lg border bg-surface"
        >
          <ItemRow v-for="item in bags" :key="item.id" :item="item" @open="edit(item)" @remove="confirmRemoveItem(library, item.id)" />
        </ul>
      </section>

      <section v-for="group in groups" :key="group.category?.id ?? NO_CATEGORY" :data-drag-id="group.category?.id">
        <div
          class="mb-1.5 flex items-center gap-2"
          @dblclick="group.category && openDetails($event, () => (categoriesOpen = true))"
        >
          <DragHandle v-if="group.category" drags="section" class="-ml-1 px-0" />
          <h2 class="eyebrow flex min-w-0">
            <EditableName
              v-if="group.category"
              class="eyebrow"
              :name="group.category.name"
              :label="`Name of ${group.category.name}`"
              @rename="renameCategory(library, group.category.id, $event)"
              @details="categoriesOpen = true"
            />
            <template v-else>Uncategorized</template>
          </h2>
          <span class="flex-none text-xs text-muted tabular-nums">
            {{ group.members.length }} · {{ formatGrams(total(group.members)) }}
          </span>
          <AppButton
            class="ml-auto"
            size="sm"
            variant="ghost"
            :icon="Plus"
            :label="`Add to ${group.category?.name ?? 'Uncategorized'}`"
            @click="add(group.category?.id ?? null)"
          />
          <AppButton
            v-if="group.category"
            size="sm"
            variant="ghost"
            :icon="Trash2"
            :label="`Remove ${group.category.name}`"
            @click="confirmRemoveCategory(library, library.items, group.category)"
          />
        </div>
        <ul
          v-sortable="{
            group: categoryDrag,
            key: group.category?.id ?? NO_CATEGORY,
            ids: group.members.map((item) => item.id),
            onDrop: dropIntoCategory,
          }"
          class="divide-y overflow-hidden rounded-lg border bg-surface"
        >
          <ItemRow v-for="item in group.members" :key="item.id" :item="item" @open="edit(item)" @remove="confirmRemoveItem(library, item.id)" />
        </ul>
      </section>
    </div>
  </template>

  <ItemDialog
    v-model:open="dialog.open"
    :item-id="dialog.itemId"
    :category-id="dialog.categoryId"
    :is-bag="dialog.isBag"
  />
  <CategoriesDialog
    v-model:open="categoriesOpen"
    :set="library"
    :members="library.items"
    description="The inventory’s categories, in the order it shows them. Templates and trips have their own."
  />
</template>
