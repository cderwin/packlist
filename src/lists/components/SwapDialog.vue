<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Search } from '@lucide/vue'
import AppDialog from '@/components/AppDialog.vue'
import { matchesSearch } from '@/library/grouping'
import { swapItem, type AnyList } from '@/library/lists'
import type { Item } from '@/library/schema'
import { library } from '@/library/store'
import { formatGrams } from '@/settings/weightUnit'

/** Swapping an item on a list for another: those in the same inventory category first, then the rest of the inventory. */
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ list: AnyList; itemId: string | null }>()

const search = ref('')
watch(open, (isOpen) => {
  if (isOpen) search.value = ''
})

const from = computed(() => library.items.find((item) => item.id === props.itemId))
const onList = computed(() => new Set(props.list.entries.map((entry) => entry.itemId)))
const categories = computed(() => new Map(library.categories.map((c) => [c.id, c])))
const candidates = computed(() =>
  library.items
    .filter(
      (item) =>
        item.id !== props.itemId &&
        !item.archived &&
        !item.isBag &&
        matchesSearch(item, item.categoryId ? categories.value.get(item.categoryId) : undefined, search.value),
    )
    .sort((a, b) => a.name.localeCompare(b.name)),
)
const sameCategory = computed(() => candidates.value.filter((item) => item.categoryId === from.value?.categoryId))
const others = computed(() => candidates.value.filter((item) => item.categoryId !== from.value?.categoryId))

function choose(item: Item) {
  if (props.itemId) swapItem(props.list, props.itemId, item.id)
  open.value = false
}
</script>

<template>
  <AppDialog
    v-model:open="open"
    :title="`Swap ${from?.name ?? 'item'}`"
    description="Its quantity, category and bag carry over to what you choose."
    wide
  >
    <label class="relative mb-3 block">
      <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input v-model="search" type="search" class="field pl-8" placeholder="Search your inventory" aria-label="Search your inventory" />
    </label>
    <div class="space-y-4">
      <section v-for="section in [
        { title: 'Same inventory category', items: sameCategory },
        { title: 'Everything else', items: others },
      ].filter((s) => s.items.length > 0)" :key="section.title">
        <h3 class="eyebrow mb-1">{{ section.title }}</h3>
        <ul class="divide-y rounded-lg border">
          <li v-for="item in section.items" :key="item.id">
            <button type="button" class="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised" @click="choose(item)">
              <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
              <span v-if="onList.has(item.id)" class="text-xs text-muted">on the list</span>
              <span class="text-muted tabular-nums">{{ formatGrams(item.weightG) }}</span>
            </button>
          </li>
        </ul>
      </section>
      <p v-if="candidates.length === 0" class="text-muted">Nothing else in your inventory matches.</p>
    </div>
  </AppDialog>
</template>
