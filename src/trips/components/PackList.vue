<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { CircleCheck, Circle, Eye, EyeOff, RotateCcw } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import { confirm } from '@/components/confirm'
import DragHandle from '@/components/DragHandle.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import { vSortable } from '@/components/sortable'
import { groupByBag, groupByCategory } from '@/library/grouping'
import { bagName, dropEntry, type EntryGroup } from '@/library/lists'
import { dropCategory } from '@/library/items'
import type { Placement } from '@/library/order'
import type { Trip, TripEntry } from '@/library/schema'
import { library } from '@/library/store'
import { packingProgress, setAllPacked, togglePacked } from '@/library/trips'
import { GROUP_MODES, groupMode } from '@/lists/groupMode'
import QuickAdd from '@/lists/components/QuickAdd.vue'
import { formatGrams } from '@/settings/weightUnit'
import ProgressBar from './ProgressBar.vue'

/** Packing a trip: tap an item to mark it packed. */
const props = defineProps<{ trip: Trip }>()

const hidePacked = ref(false)
const items = computed(() => new Map(library.items.map((item) => [item.id, item])))
const itemOf = (entry: TripEntry) => items.value.get(entry.itemId)
const bags = computed(() => new Map(props.trip.bags.map((bag) => [bag.id, bagName(library, bag)])))
const progress = computed(() => packingProgress(props.trip))

// Entries with a quantity of zero aren't going, so there's nothing to pack.
const going = computed(() => props.trip.entries.filter((entry) => entry.quantity > 0))
const groups = computed(() => {
  const all =
    groupMode.value === 'bag'
      ? groupByBag(props.trip.bags, going.value).map((group) => ({
          key: group.bag?.id ?? 'none',
          title: group.bag ? bagName(library, group.bag) : 'Not in a bag',
          target: { bagId: group.bag?.id ?? null } as EntryGroup,
          entries: group.members,
        }))
      : groupByCategory(library, going.value, itemOf).map((group) => ({
          key: group.category?.id ?? 'none',
          title: group.category?.name ?? 'Uncategorized',
          target: { categoryId: group.category?.id ?? null } as EntryGroup,
          entries: group.members,
        }))
  return all
    .map((group) => ({
      ...group,
      packed: group.entries.filter((entry) => entry.packed).length,
      shown: hidePacked.value ? group.entries.filter((entry) => !entry.packed) : group.entries,
    }))
    // Empty bags stay (grouped by bag) as somewhere to drag things, unless only unpacked things are shown.
    .filter((group) => (hidePacked.value ? group.shown.length > 0 : group.entries.length > 0 || 'bagId' in group.target))
})

// Dragging while packing: "this went in the duffel" (grouped by bag), or into another category.
const dragGroup = useId()
function drop(itemId: string, key: string, placement: Placement) {
  const group = groups.value.find((candidate) => candidate.key === key)
  if (group) dropEntry(library, props.trip, itemId, group.target, placement)
}

// Grouped by category, the categories themselves drag too. Their order is the library's, shared by every list.
const sectionDrag = useId()
const categoryIds = computed(() =>
  groupMode.value === 'category' ? groups.value.map((group) => group.key).filter((key) => key !== 'none') : [],
)
const dropSection = (id: string, _key: string, placement: Placement) => dropCategory(library, id, placement)

async function reset() {
  const confirmed = await confirm({
    title: 'Unpack everything?',
    message: `All ${progress.value.packed} packed items will be marked unpacked.`,
    confirmLabel: 'Unpack all',
  })
  if (confirmed) setAllPacked(props.trip, false)
}
</script>

<template>
  <div>
    <div class="mb-4 space-y-2">
      <div class="flex items-baseline justify-between gap-2">
        <span class="font-medium tabular-nums" data-testid="pack-progress">
          {{ progress.packed }} of {{ progress.total }} packed
        </span>
        <span v-if="progress.total > 0 && progress.packed === progress.total" class="text-good">All packed</span>
      </div>
      <ProgressBar :packed="progress.packed" :total="progress.total" />
    </div>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <AppButton :icon="hidePacked ? Eye : EyeOff" :aria-pressed="hidePacked" @click="hidePacked = !hidePacked">
        {{ hidePacked ? 'Show packed' : 'Hide packed' }}
      </AppButton>
      <AppButton :icon="RotateCcw" :disabled="progress.packed === 0" @click="reset">Unpack all</AppButton>
      <SegmentedControl v-model="groupMode" class="ml-auto" :options="GROUP_MODES" labelledby="pack-group-by" />
      <span id="pack-group-by" class="sr-only">Group the list</span>
    </div>
    <!-- Things remembered mid-pack go straight on the list (and into the inventory if they're new). -->
    <QuickAdd class="mb-6" :list="trip" />

    <p v-if="hidePacked && groups.length === 0 && progress.total > 0" class="rounded-lg border border-dashed px-4 py-10 text-center text-good">
      Everything’s packed.
    </p>

    <div
      v-sortable="{ group: sectionDrag, key: 'sections', ids: categoryIds, onDrop: dropSection, handle: 'section' }"
      class="space-y-6"
    >
      <section
        v-for="group in groups"
        :key="group.key"
        :data-drag-id="categoryIds.includes(group.key) ? group.key : undefined"
      >
        <div class="mb-1.5 flex items-center gap-2">
          <DragHandle v-if="categoryIds.includes(group.key)" drags="section" class="-ml-1 px-0" />
          <h2 class="eyebrow">{{ group.title }}</h2>
          <span class="text-xs text-muted tabular-nums">{{ group.packed }}/{{ group.entries.length }}</span>
        </div>
        <ul
          v-sortable="{ group: dragGroup, key: group.key, ids: group.shown.map((e) => e.itemId), onDrop: drop }"
          class="divide-y overflow-hidden rounded-lg border bg-surface"
        >
          <li v-for="entry in group.shown" :key="entry.itemId" class="flex" :data-drag-id="entry.itemId">
            <DragHandle class="pl-2" />
            <button
              type="button"
              role="checkbox"
              :aria-checked="entry.packed"
              class="flex min-w-0 flex-1 items-center gap-3 py-3 pr-3 pl-1 text-left select-none hover:bg-raised focus-visible:bg-raised focus-visible:outline-none"
              @click="togglePacked(trip, entry.itemId)"
            >
              <CircleCheck v-if="entry.packed" class="size-5 flex-none text-good" aria-hidden="true" />
              <Circle v-else class="size-5 flex-none text-muted" aria-hidden="true" />
              <span class="min-w-0 flex-1" :class="entry.packed && 'text-muted line-through'">
                {{ itemOf(entry)?.name }}
                <span v-if="entry.quantity > 1" class="text-muted tabular-nums">×{{ entry.quantity }}</span>
              </span>
              <span
                v-if="groupMode === 'category' && entry.bagId"
                class="max-w-28 truncate rounded bg-raised px-1.5 py-0.5 text-xs text-muted"
              >
                {{ bags.get(entry.bagId) }}
              </span>
              <span class="hidden w-16 text-right text-muted tabular-nums sm:block">
                {{ formatGrams(itemOf(entry)?.weightG == null ? null : itemOf(entry)!.weightG! * entry.quantity) }}
              </span>
            </button>
          </li>
          <li v-if="group.shown.length === 0" class="px-3 py-3 text-muted">Empty. Drag items here.</li>
        </ul>
      </section>
    </div>
  </div>
</template>
