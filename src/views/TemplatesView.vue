<script setup lang="ts">
import { ClipboardList } from '@lucide/vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
</script>

<template>
  <PageHeader title="Templates" description="Reusable lists to start trips from." />
  <EmptyState :icon="ClipboardList" title="No templates yet" description="Templates are coming soon." />
</template>
