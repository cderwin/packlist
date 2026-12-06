<script setup lang="ts">
import { Mountain } from '@lucide/vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
</script>

<template>
  <PageHeader title="Trips" description="Packing lists for individual trips, started from templates." />
  <EmptyState :icon="Mountain" title="No trips yet" description="Trips are coming soon." />
</template>
