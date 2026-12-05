<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
import ConfirmHost from '@/components/ConfirmHost.vue'
import StorageBanner from '@/components/StorageBanner.vue'
</script>

<template>
  <AppNav />
  <StorageBanner />
  <!-- Bottom padding on phones keeps content clear of the tab bar. -->
  <main class="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pb-10">
    <RouterView />
  </main>
  <ConfirmHost />
</template>
