<script setup lang="ts">
import { Package } from '@lucide/vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
</script>

<template>
  <PageHeader title="Inventory" description="All your gear, and the bags you carry it in." />
  <EmptyState :icon="Package" title="No items yet" description="The inventory is coming soon." />
</template>
