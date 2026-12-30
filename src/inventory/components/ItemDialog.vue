<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Archive, ArchiveRestore, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import AppSelect from '@/components/select/AppSelect.vue'
import { addItem, itemUsage, updateItem } from '@/library/items'
import { bagName, setEntryBag, setEntryCategory, type AnyList } from '@/library/lists'
import { library } from '@/library/store'
import { parseWeight, weightInputValue } from '@/library/weights'
import { weightUnit } from '@/settings/weightUnit'
import { resolveCategoryChoice, UNCATEGORIZED } from '../categoryChoice'
import { confirmRemoveItem, usageText as describeUsage } from '../removeItem'
import CategoryPicker from './CategoryPicker.vue'

/** Adding or editing an inventory item and, opened from a list it's on, its category and bag there. */

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  /** The item to edit; null to add one. */
  itemId: string | null
  /** A new item's category (from the category's "+" button). */
  categoryId?: string | null
  /** A new item's name, e.g. from a picker's search. */
  name?: string
  /** Make a new item a bag. */
  isBag?: boolean
  /** The list it's opened from. */
  list?: AnyList
}>()

const emit = defineEmits<{ saved: [itemId: string] }>()


const item = computed(() => library.items.find((i) => i.id === props.itemId) ?? null)
const entry = computed(() => props.list?.entries.find((e) => e.itemId === props.itemId) ?? null)
const bagOptions = computed(() => [
  { value: '', label: 'No bag' },
  ...(props.list?.bags ?? []).map((bag) => ({ value: bag.id, label: bagName(library, bag) })),
])
const form = reactive({
  name: '',
  categoryId: UNCATEGORIZED,
  newCategory: '',
  listCategoryId: UNCATEGORIZED,
  newListCategory: '',
  bagId: '',
  weight: '',
  notes: '',
  isBag: false,
  worn: false,
  consumable: false,
  chargeable: false,
})
const submitted = ref(false)

watch(open, (isOpen) => {
  if (!isOpen) return
  const current = item.value
  submitted.value = false
  Object.assign(form, {
    name: current?.name ?? props.name ?? '',
    categoryId: (current ? current.categoryId : props.categoryId) ?? UNCATEGORIZED,
    newCategory: '',
    listCategoryId: entry.value?.categoryId ?? UNCATEGORIZED,
    newListCategory: '',
    bagId: entry.value?.bagId ?? '',
    weight: weightInputValue(current?.weightG ?? null, weightUnit.value),
    notes: current?.notes ?? '',
    isBag: current?.isBag ?? props.isBag ?? false,
    worn: current?.worn ?? false,
    consumable: current?.consumable ?? false,
    chargeable: current?.chargeable ?? false,
  })
})

const weightG = computed(() => (form.weight.trim() === '' ? null : parseWeight(form.weight, weightUnit.value)))
const errors = computed(() => ({
  name: form.name.trim() === '' ? 'Give it a name' : null,
  weight: form.weight.trim() !== '' && weightG.value === null ? 'A weight is a number, like 230 or 1.5' : null,
}))
const valid = computed(() => Object.values(errors.value).every((error) => error === null))

const usage = computed(() => (props.itemId ? itemUsage(library, props.itemId) : null))
const usageText = computed(() => (props.itemId ? describeUsage(library, props.itemId) : null))

function save() {
  submitted.value = true
  if (!valid.value) return
  const categoryId = resolveCategoryChoice(library, form.categoryId, form.newCategory)
  const fields = {
    name: form.name.trim(),
    categoryId,
    weightG: weightG.value,
    notes: form.notes.trim(),
    isBag: form.isBag,
    worn: form.worn,
    consumable: form.consumable,
    chargeable: form.chargeable,
  }
  let id = props.itemId
  if (id) updateItem(library, id, fields)
  else id = addItem(library, fields).id
  if (props.list && entry.value) {
    setEntryCategory(props.list, id, resolveCategoryChoice(props.list, form.listCategoryId, form.newListCategory))
    setEntryBag(props.list, id, form.bagId || null)
  }
  open.value = false
  emit('saved', id)
}

async function remove() {
  if (props.itemId && (await confirmRemoveItem(library, props.itemId))) open.value = false
}

function restore() {
  if (props.itemId) updateItem(library, props.itemId, { archived: false })
}
</script>

<template>
  <AppDialog v-model:open="open" :title="item ? 'Edit item' : form.isBag ? 'Add bag' : 'Add item'">
    <form id="item-form" class="space-y-4" novalidate @submit.prevent="save">
      <p v-if="item?.archived" class="rounded-md bg-warning-bg px-3 py-2 text-warning-fg">
        Archived: hidden from pickers and left out of new trips.
      </p>
      <label class="block space-y-1">
        <span class="font-medium">Name</span>
        <input v-model="form.name" class="field" autocomplete="off" required />
        <span v-if="submitted && errors.name" class="text-danger">{{ errors.name }}</span>
      </label>
      <fieldset v-if="list && entry" class="grid gap-4 sm:grid-cols-2">
        <legend class="eyebrow mb-2">On this list</legend>
        <div class="space-y-1">
          <span class="block font-medium" aria-hidden="true">Category</span>
          <CategoryPicker
            v-model="form.listCategoryId"
            v-model:new-name="form.newListCategory"
            :categories="list.categories"
            label="Category on this list"
          />
        </div>
        <div class="space-y-1">
          <span class="block font-medium" aria-hidden="true">Bag</span>
          <AppSelect v-model="form.bagId" :options="bagOptions" :config="{ match: 'substring' }" label="Bag on this list" />
        </div>
      </fieldset>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-1">
          <span class="block font-medium" aria-hidden="true">Inventory category</span>
          <CategoryPicker
            v-model="form.categoryId"
            v-model:new-name="form.newCategory"
            :categories="library.categories"
            label="Inventory category"
            recent="category"
          />
        </div>
        <label class="block space-y-1">
          <span class="font-medium">Weight of one ({{ weightUnit }})</span>
          <input v-model="form.weight" class="field tabular-nums" inputmode="decimal" placeholder="Unknown" />
          <span v-if="errors.weight" class="text-danger">{{ errors.weight }}</span>
        </label>
      </div>
      <label class="block space-y-1">
        <span class="font-medium">Notes</span>
        <textarea v-model="form.notes" class="field" rows="2" placeholder="Size, model, where it lives…" />
      </label>
      <fieldset class="space-y-2">
        <legend class="sr-only">Kind</legend>
        <label class="flex items-start gap-2">
          <input v-model="form.isBag" type="checkbox" class="mt-0.5" />
          <span><span class="font-medium">Bag</span> <span class="text-muted">— a pack or duffel that lists can put items in</span></span>
        </label>
        <label class="flex items-start gap-2">
          <input v-model="form.worn" type="checkbox" class="mt-0.5" />
          <span><span class="font-medium">Worn</span> <span class="text-muted">— left out of base weight</span></span>
        </label>
        <label class="flex items-start gap-2">
          <input v-model="form.consumable" type="checkbox" class="mt-0.5" />
          <span><span class="font-medium">Consumable</span> <span class="text-muted">— food, fuel; left out of base weight</span></span>
        </label>
        <label class="flex items-start gap-2">
          <input v-model="form.chargeable" type="checkbox" class="mt-0.5" />
          <span><span class="font-medium">Chargeable</span> <span class="text-muted">— needs charging before a trip</span></span>
        </label>
      </fieldset>
      <p v-if="usageText" class="text-muted">{{ usageText }}</p>
    </form>
    <template #footer>
      <template v-if="item">
        <AppButton v-if="item.archived" :icon="ArchiveRestore" @click="restore">Restore</AppButton>
        <AppButton
          v-else
          variant="danger"
          :icon="(usage?.templates.length ?? 0) + (usage?.trips.length ?? 0) > 0 ? Archive : Trash2"
          @click="remove"
        >
          {{ (usage?.templates.length ?? 0) + (usage?.trips.length ?? 0) > 0 ? 'Archive' : 'Delete' }}
        </AppButton>
      </template>
      <span class="flex-1" />
      <AppButton @click="open = false">Cancel</AppButton>
      <AppButton variant="primary" type="submit" form="item-form">{{ item ? 'Save' : 'Add' }}</AppButton>
    </template>
  </AppDialog>
</template>
