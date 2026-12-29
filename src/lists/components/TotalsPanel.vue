<script setup lang="ts">
import { computed } from 'vue'
import { bagName } from '@/library/lists'
import type { PackingList } from '@/library/schema'
import { library } from '@/library/store'
import { listTotals } from '@/library/weights'
import { formatGrams } from '@/settings/weightUnit'

/** A list's weights: total, base, worn and consumable, and breakdowns by category and by bag. */
const props = defineProps<{ list: PackingList }>()

const totals = computed(() => listTotals(library, props.list))

function breakdown(weights: Map<string | null, number>, name: (key: string | null) => string) {
  const total = totals.value.totalG || 1
  return [...weights]
    .filter(([, grams]) => grams > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, grams]) => ({ key: key ?? 'none', name: name(key), grams, share: grams / total }))
}

// The bags themselves aren't any category's weight, so they're a row of their own.
const BAGS = '__bags__'
const byCategory = computed(() =>
  breakdown(
    new Map([...totals.value.byCategory, [BAGS, totals.value.bagsG]]),
    (id) => (id === BAGS ? 'Bags' : (props.list.categories.find((c) => c.id === id)?.name ?? 'Uncategorized')),
  ),
)
const byBag = computed(() =>
  props.list.bags.length === 0
    ? []
    : breakdown(totals.value.byBag, (id) => {
        const bag = props.list.bags.find((b) => b.id === id)
        return bag ? bagName(library, bag) : 'No bag'
      }),
)
</script>

<template>
  <aside class="space-y-4 rounded-lg border bg-surface p-4" aria-label="Weight">
    <div>
      <div class="eyebrow">Total</div>
      <div class="text-2xl font-semibold tracking-tight tabular-nums">{{ formatGrams(totals.totalG) }}</div>
    </div>
    <dl class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
      <dt class="text-muted">Base</dt>
      <dd class="text-right tabular-nums">{{ formatGrams(totals.baseG) }}</dd>
      <dt class="text-muted">Worn</dt>
      <dd class="text-right tabular-nums">{{ formatGrams(totals.wornG) }}</dd>
      <dt class="text-muted">Consumable</dt>
      <dd class="text-right tabular-nums">{{ formatGrams(totals.consumableG) }}</dd>
    </dl>
    <p v-if="totals.unknownCount > 0" class="text-xs text-warning">
      {{ totals.unknownCount }} item{{ totals.unknownCount === 1 ? ' has' : 's have' }} no weight yet.
    </p>
    <section v-for="section in [
      { title: 'By category', rows: byCategory },
      { title: 'By bag', rows: byBag },
    ].filter((s) => s.rows.length > 0)" :key="section.title">
      <h3 class="eyebrow mb-2">{{ section.title }}</h3>
      <ul class="space-y-2">
        <li v-for="row in section.rows" :key="row.key">
          <div class="flex justify-between gap-2 text-xs">
            <span class="truncate">{{ row.name }}</span>
            <span class="text-muted tabular-nums">{{ formatGrams(row.grams) }}</span>
          </div>
          <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-raised">
            <div class="h-full rounded-full bg-accent" :style="{ width: `${(row.share * 100).toFixed(1)}%` }" />
          </div>
        </li>
      </ul>
    </section>
  </aside>
</template>
