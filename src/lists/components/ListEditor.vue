<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Backpack, FolderCog, ListPlus, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import { openDetails } from '@/components/details'
import DragHandle from '@/components/DragHandle.vue'
import EditableName from '@/components/EditableName.vue'
import EmptyState from '@/components/EmptyState.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import { vSortable } from '@/components/sortable'
import { NEW_CATEGORY, resolveCategoryChoice } from '@/inventory/categoryChoice'
import CategoriesDialog from '@/inventory/components/CategoriesDialog.vue'
import ItemDialog from '@/inventory/components/ItemDialog.vue'
import { confirmRemoveCategory } from '@/inventory/removeCategory'
import { dropCategory, renameCategory } from '@/library/categories'
import { groupByBag, groupByCategory } from '@/library/grouping'
import { updateItem } from '@/library/items'
import {
  bagName,
  dropEntry,
  removeEntry,
  renameBag,
  setEntryBag,
  setEntryCategory,
  setQuantity,
  type AnyList,
  type EntryGroup,
} from '@/library/lists'
import type { Placement } from '@/library/order'
import type { Category, ListBag, TemplateEntry } from '@/library/schema'
import { library } from '@/library/store'
import { formatGrams } from '@/settings/weightUnit'
import { GROUP_MODES, groupMode } from '../groupMode'
import { confirmRemoveBag } from '../removeBag'
import BagsDialog from './BagsDialog.vue'
import EntryRow from './EntryRow.vue'
import ItemPicker from './ItemPicker.vue'
import QuickAdd from './QuickAdd.vue'
import SwapDialog from './SwapDialog.vue'

/** Editing a template's or trip's entries, categories and bags, grouped by category or by bag. */
const props = defineProps<{ list: AnyList }>()

const items = computed(() => new Map(library.items.map((item) => [item.id, item])))
const bagOptions = computed(() => props.list.bags.map((bag) => ({ id: bag.id, name: bagName(library, bag) })))
const itemOf = (entry: TemplateEntry) => items.value.get(entry.itemId)

/** What a group's heading does; a group that isn't a category or bag ("Uncategorized") has none. */
interface GroupActions {
  rename: (name: string) => void
  open: () => void
  remove: () => void
}

function categoryActions(category: Category): GroupActions {
  return {
    rename: (name) => renameCategory(props.list, category.id, name),
    open: () => (categoriesOpen.value = true),
    remove: () => void confirmRemoveCategory(props.list, props.list.entries, category),
  }
}

// One of the inventory's bags is an item: it's renamed and opened as one.
function bagActions(bag: ListBag): GroupActions {
  return {
    rename: (name) =>
      bag.kind === 'catalog' ? updateItem(library, bag.itemId, { name }) : renameBag(props.list, bag.id, name),
    open: () => {
      if (bag.kind === 'catalog') edit.value = { open: true, itemId: bag.itemId }
      else bagsOpen.value = true
    },
    remove: () => void confirmRemoveBag(library, props.list, bag),
  }
}

const groups = computed(() => {
  if (groupMode.value === 'bag') {
    return groupByBag(props.list.bags, props.list.entries).map((group) => ({
      key: group.bag?.id ?? 'none',
      title: group.bag ? bagName(library, group.bag) : 'Not in a bag',
      target: { bagId: group.bag?.id ?? null } as EntryGroup,
      actions: group.bag && bagActions(group.bag),
      entries: group.members,
    }))
  }
  return groupByCategory(props.list.categories, props.list.entries, { keepEmpty: true }).map((group) => ({
    key: group.category?.id ?? 'none',
    title: group.category?.name ?? 'Uncategorized',
    target: { categoryId: group.category?.id ?? null } as EntryGroup,
    actions: group.category && categoryActions(group.category),
    entries: group.members,
  }))
})

// Every group of this list trades rows with the others: between bags, or between its categories.
const dragGroup = useId()
function drop(itemId: string, key: string, placement: Placement) {
  const group = groups.value.find((candidate) => candidate.key === key)
  if (group) dropEntry(props.list, itemId, group.target, placement)
}

// Grouped by category, the categories themselves drag too.
const sectionDrag = useId()
const categoryIds = computed(() =>
  groupMode.value === 'category' ? groups.value.map((group) => group.key).filter((key) => key !== 'none') : [],
)
const dropSection = (id: string, _key: string, placement: Placement) => dropCategory(props.list, id, placement)

const weightOf = (entries: TemplateEntry[]) =>
  entries.reduce((sum, entry) => sum + (itemOf(entry)?.weightG ?? 0) * entry.quantity, 0)

function createCategory(itemId: string, name: string) {
  setEntryCategory(props.list, itemId, resolveCategoryChoice(props.list, NEW_CATEGORY, name))
}

const pickerOpen = ref(false)
const categoriesOpen = ref(false)
const bagsOpen = ref(false)
const swap = ref({ open: false, itemId: null as string | null })
const edit = ref({ open: false, itemId: null as string | null })
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <AppButton variant="primary" :icon="ListPlus" @click="pickerOpen = true">Add items</AppButton>
      <AppButton :icon="FolderCog" @click="categoriesOpen = true">
        Categories<span v-if="list.categories.length" class="text-muted tabular-nums"> · {{ list.categories.length }}</span>
      </AppButton>
      <AppButton :icon="Backpack" @click="bagsOpen = true">
        Bags<span v-if="list.bags.length" class="text-muted tabular-nums"> · {{ list.bags.length }}</span>
      </AppButton>
      <SegmentedControl v-model="groupMode" class="ml-auto" :options="GROUP_MODES" labelledby="group-by-label" />
      <span id="group-by-label" class="sr-only">Group the list</span>
    </div>
    <QuickAdd class="mb-6" :list="list" />

    <EmptyState
      v-if="groups.length === 0"
      :icon="ListPlus"
      title="Nothing on this list yet"
      description="Add items from your inventory, or create new ones as you go."
    >
      <AppButton class="mt-4" variant="primary" :icon="ListPlus" @click="pickerOpen = true">Add items</AppButton>
    </EmptyState>

    <div
      v-sortable="{ group: sectionDrag, key: 'sections', ids: categoryIds, onDrop: dropSection, handle: 'section' }"
      class="space-y-6"
    >
      <section
        v-for="group in groups"
        :key="group.key"
        :data-drag-id="categoryIds.includes(group.key) ? group.key : undefined"
      >
        <div
          class="mb-1.5 flex items-center gap-2"
          @dblclick="group.actions && openDetails($event, group.actions.open)"
        >
          <DragHandle v-if="categoryIds.includes(group.key)" drags="section" class="-ml-1 px-0" />
          <h2 class="eyebrow flex min-w-0">
            <EditableName
              v-if="group.actions"
              class="eyebrow"
              :name="group.title"
              :label="`Name of ${group.title}`"
              @rename="group.actions.rename"
              @details="group.actions.open"
            />
            <template v-else>{{ group.title }}</template>
          </h2>
          <span class="flex-none text-xs text-muted tabular-nums">{{ group.entries.length }} · {{ formatGrams(weightOf(group.entries)) }}</span>
          <AppButton
            v-if="group.actions"
            class="ml-auto"
            variant="ghost"
            size="sm"
            :icon="Trash2"
            :label="`Remove ${group.title}`"
            @click="group.actions.remove"
          />
        </div>
        <ul
          v-sortable="{ group: dragGroup, key: group.key, ids: group.entries.map((e) => e.itemId), onDrop: drop }"
          class="divide-y rounded-lg border bg-surface"
        >
          <EntryRow
            v-for="entry in group.entries"
            :key="entry.itemId"
            :entry="entry"
            :item="itemOf(entry)!"
            :categories="list.categories"
            :bags="bagOptions"
            @quantity="setQuantity(list, entry.itemId, $event)"
            @category="setEntryCategory(list, entry.itemId, $event)"
            @create-category="createCategory(entry.itemId, $event)"
            @bag="setEntryBag(list, entry.itemId, $event)"
            @swap="swap = { open: true, itemId: entry.itemId }"
            @rename="updateItem(library, entry.itemId, { name: $event })"
            @edit="edit = { open: true, itemId: entry.itemId }"
            @remove="removeEntry(list, entry.itemId)"
          />
          <li v-if="group.entries.length === 0" class="px-3 py-2 text-muted">Empty. Drag items here, or use their {{ groupMode }} menu.</li>
        </ul>
      </section>
    </div>

    <ItemPicker v-model:open="pickerOpen" :list="list" />
    <CategoriesDialog
      v-model:open="categoriesOpen"
      :set="list"
      :members="list.entries"
      description="This list’s own categories, in the order it shows them."
    />
    <BagsDialog v-model:open="bagsOpen" :list="list" />
    <SwapDialog v-model:open="swap.open" :list="list" :item-id="swap.itemId" />
    <ItemDialog v-model:open="edit.open" :item-id="edit.itemId" />
  </div>
</template>
