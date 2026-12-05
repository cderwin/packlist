<script setup lang="ts">
import { RouterLink } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
</script>

<template>
  <PageHeader title="Not found" description="That page does not exist." />
  <RouterLink :to="{ name: 'trips' }" class="rounded-md border px-3 py-1.5 font-medium hover:bg-raised">
    Back to trips
  </RouterLink>
</template>
