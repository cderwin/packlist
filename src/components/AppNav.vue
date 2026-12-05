<script setup lang="ts">
import { Backpack, Settings } from '@lucide/vue'
import { RouterLink } from 'vue-router'
import ThemeToggle from './ThemeToggle.vue'
import { sections } from './sections'

// Desktop shows settings as an icon beside the theme toggle; phones get it as a fourth tab.
const mainSections = sections.filter((section) => section.name !== 'settings')
</script>

<template>
  <header class="sticky top-0 z-10 border-b bg-surface/95 backdrop-blur">
    <div class="mx-auto flex h-12 max-w-5xl items-center gap-4 px-4">
      <RouterLink :to="{ name: 'trips' }" class="flex items-center gap-2 text-[19px] font-semibold tracking-tight">
        <Backpack class="size-5 text-accent" aria-hidden="true" />
        Packlist
      </RouterLink>
      <nav class="hidden gap-1 sm:flex" aria-label="Sections">
        <RouterLink
          v-for="section in mainSections"
          :key="section.name"
          :to="{ name: section.name }"
          class="rounded-md px-3 py-1.5 font-medium text-muted hover:text-ink"
          active-class="bg-raised !text-ink"
        >
          {{ section.label }}
        </RouterLink>
      </nav>
      <div class="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <RouterLink
          :to="{ name: 'settings' }"
          class="hidden rounded-md p-2 text-muted hover:bg-raised hover:text-ink sm:block"
          active-class="bg-raised !text-ink"
          aria-label="Settings"
          title="Settings"
        >
          <Settings class="size-4" aria-hidden="true" />
        </RouterLink>
      </div>
    </div>
  </header>

  <!-- Phones: a tab bar at the bottom, in thumb reach while packing. -->
  <nav
    class="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    aria-label="Sections"
  >
    <RouterLink
      v-for="section in sections"
      :key="section.name"
      :to="{ name: section.name }"
      class="flex flex-col items-center gap-0.5 py-2 text-xs font-medium text-muted"
      active-class="!text-accent"
    >
      <component :is="section.icon" class="size-5" aria-hidden="true" />
      {{ section.label }}
    </RouterLink>
  </nav>
</template>
