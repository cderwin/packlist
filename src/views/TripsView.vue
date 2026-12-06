<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { FileText, Mountain, Plus } from '@lucide/vue'
import AppButton from '@/components/AppButton.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
import { library } from '@/library/store'
import { formatTripDates, localToday, packingProgress, tripsByTiming } from '@/library/trips'
import { listTotals } from '@/library/weights'
import { formatGrams } from '@/settings/weightUnit'
import ProgressBar from '@/trips/components/ProgressBar.vue'

const sections = computed(() => {
  const { upcoming, past } = tripsByTiming(library.trips, localToday())
  const card = (trip: (typeof upcoming)[number]) => ({
    trip,
    dates: formatTripDates(trip),
    progress: packingProgress(trip),
    totalG: listTotals(library, trip).totalG,
  })
  return [
    { title: 'Upcoming', trips: upcoming.map(card) },
    { title: 'Past', trips: past.map(card) },
  ].filter((section) => section.trips.length > 0)
})
</script>

<template>
  <PageHeader title="Trips" description="Packing lists for individual trips, started from templates.">
    <template #actions>
      <AppButton :icon="FileText" :to="{ name: 'import' }">Import</AppButton>
      <AppButton variant="primary" :icon="Plus" :to="{ name: 'trip-new' }">New trip</AppButton>
    </template>
  </PageHeader>

  <EmptyState
    v-if="library.trips.length === 0"
    :icon="Mountain"
    title="No trips yet"
    description="Start a trip from one or more templates, then check things off as you pack."
  >
    <div class="mt-4 flex flex-wrap justify-center gap-2">
      <AppButton :icon="FileText" :to="{ name: 'import' }">Import a list</AppButton>
      <AppButton variant="primary" :icon="Plus" :to="{ name: 'trip-new' }">New trip</AppButton>
    </div>
  </EmptyState>

  <div class="space-y-8">
    <section v-for="section in sections" :key="section.title">
      <h2 class="eyebrow mb-2">{{ section.title }}</h2>
      <ul class="grid gap-3 sm:grid-cols-2">
        <li v-for="{ trip, dates, progress, totalG } in section.trips" :key="trip.id">
          <RouterLink
            :to="{ name: 'trip', params: { id: trip.id } }"
            class="block h-full space-y-2 rounded-lg border bg-surface p-4 hover:border-accent/60 hover:bg-raised"
          >
            <div>
              <div class="font-medium">{{ trip.name }}</div>
              <div class="text-muted">{{ dates ?? 'No dates yet' }}</div>
            </div>
            <ProgressBar :packed="progress.packed" :total="progress.total" />
            <p class="text-xs text-muted tabular-nums">
              {{ progress.packed }}/{{ progress.total }} packed · {{ formatGrams(totalG) }}
            </p>
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>
