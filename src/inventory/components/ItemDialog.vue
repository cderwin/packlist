<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Archive, ArchiveRestore, Trash2 } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import AppDialog from '@/components/AppDialog.vue'
import { confirm } from '@/components/confirm'
import { addCategory, addItem, itemUsage, removeItem, updateItem } from '@/library/items'
import { library } from '@/library/store'
import { parseWeight, weightInputValue } from '@/library/weights'
import { weightUnit } from '@/settings/weightUnit'

/** Adding or editing an inventory item. */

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
}>()

const emit = defineEmits<{ saved: [itemId: string] }>()

const NEW_CATEGORY = '__new__'
const UNCATEGORIZED = ''

const item = computed(() => library.items.find((i) => i.id === props.itemId) ?? null)
const form = reactive({
  name: '',
  categoryId: UNCATEGORIZED,
  newCategory: '',
  weight: '',
  notes: '',
  isBag: false,
  worn: false,
  consumable: false,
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
    weight: weightInputValue(current?.weightG ?? null, weightUnit.value),
    notes: current?.notes ?? '',
    isBag: current?.isBag ?? props.isBag ?? false,
    worn: current?.worn ?? false,
    consumable: current?.consumable ?? false,
  })
})

const weightG = computed(() => (form.weight.trim() === '' ? null : parseWeight(form.weight, weightUnit.value)))
const errors = computed(() => ({
  name: form.name.trim() === '' ? 'Give it a name' : null,
  weight: form.weight.trim() !== '' && weightG.value === null ? 'A weight is a number, like 230 or 1.5' : null,
  newCategory:
    form.categoryId === NEW_CATEGORY && form.newCategory.trim() === '' ? 'Name the new category' : null,
}))
const valid = computed(() => Object.values(errors.value).every((error) => error === null))

const usage = computed(() => (props.itemId ? itemUsage(library, props.itemId) : null))
const usageText = computed(() => {
  if (!usage.value) return null
  const { templates, trips } = usage.value
  const parts = [
    templates.length ? `${templates.length} template${templates.length === 1 ? '' : 's'}` : null,
    trips.length ? `${trips.length} trip${trips.length === 1 ? '' : 's'}` : null,
  ].filter((part) => part !== null)
  return parts.length ? `Used in ${parts.join(' and ')}.` : 'Not used in any list yet.'
})

function save() {
  submitted.value = true
  if (!valid.value) return
  const categoryId =
    form.categoryId === NEW_CATEGORY
      ? addCategory(library, form.newCategory).id
      : form.categoryId === UNCATEGORIZED
        ? null
        : form.categoryId
  const fields = {
    name: form.name.trim(),
    categoryId,
    weightG: weightG.value,
    notes: form.notes.trim(),
    isBag: form.isBag,
    worn: form.worn,
    consumable: form.consumable,
  }
  let id = props.itemId
  if (id) updateItem(library, id, fields)
  else id = addItem(library, fields).id
  open.value = false
  emit('saved', id)
}

async function remove() {
  if (!item.value || !props.itemId) return
  const inUse = (usage.value?.templates.length ?? 0) + (usage.value?.trips.length ?? 0) > 0
  const confirmed = await confirm(
    inUse
      ? {
          title: `Archive ${item.value.name}?`,
          message: `${usageText.value} Archived items stay on those lists but are hidden from pickers and left out of new trips.`,
          confirmLabel: 'Archive',
        }
      : { title: `Delete ${item.value.name}?`, message: 'It isn’t on any list.', confirmLabel: 'Delete' },
  )
  if (!confirmed) return
  removeItem(library, props.itemId)
  open.value = false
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
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block space-y-1">
          <span class="font-medium">Category</span>
          <select v-model="form.categoryId" class="field">
            <option :value="UNCATEGORIZED">Uncategorized</option>
            <option v-for="category in library.categories" :key="category.id" :value="category.id">
              {{ category.name }}
            </option>
            <option :value="NEW_CATEGORY">New category…</option>
          </select>
        </label>
        <label class="block space-y-1">
          <span class="font-medium">Weight of one ({{ weightUnit }})</span>
          <input v-model="form.weight" class="field tabular-nums" inputmode="decimal" placeholder="Unknown" />
          <span v-if="errors.weight" class="text-danger">{{ errors.weight }}</span>
        </label>
      </div>
      <label v-if="form.categoryId === NEW_CATEGORY" class="block space-y-1">
        <span class="font-medium">New category</span>
        <input v-model="form.newCategory" class="field" autocomplete="off" placeholder="e.g. Clothes" />
        <span v-if="submitted && errors.newCategory" class="text-danger">{{ errors.newCategory }}</span>
      </label>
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
