<script setup lang="ts">
import { Check } from '@lucide/vue'
import type { GroupRole, OutlineNode } from '@/library/markdown'

/** An outline being imported: items, and groups with a choice of role. Recursive. */
defineProps<{
  nodes: readonly OutlineNode[]
  roles: ReadonlyMap<string, GroupRole>
}>()

defineEmits<{ role: [id: string, role: GroupRole] }>()

const ROLES: { value: GroupRole; label: string }[] = [
  { value: 'bag', label: 'Bag' },
  { value: 'category', label: 'Category' },
  { value: 'heading', label: 'Heading' },
]
</script>

<template>
  <ul class="space-y-1">
    <li v-for="node in nodes" :key="node.id">
      <div v-if="node.children.length > 0" class="space-y-1">
        <div class="flex items-center gap-2">
          <span class="font-medium">{{ node.name }}</span>
          <select
            class="ml-auto rounded border bg-raised px-1.5 py-0.5 text-xs"
            :value="roles.get(node.id)"
            :aria-label="`What ${node.name} is`"
            @change="$emit('role', node.id, ($event.target as HTMLSelectElement).value as GroupRole)"
          >
            <option v-for="role in ROLES" :key="role.value" :value="role.value">{{ role.label }}</option>
          </select>
        </div>
        <OutlineTree class="border-l pl-3" :nodes="node.children" :roles="roles" @role="(id, role) => $emit('role', id, role)" />
      </div>
      <div v-else class="flex items-center gap-2 text-muted">
        <Check v-if="node.packed" class="size-3.5 flex-none text-good" aria-label="packed" />
        <span v-else class="size-3.5 flex-none" />
        <span class="text-ink">{{ node.name }}</span>
        <span v-if="node.quantity > 1" class="text-xs tabular-nums">×{{ node.quantity }}</span>
      </div>
    </li>
  </ul>
</template>
