import { persistedChoice } from '@/settings/persisted'

/** How lists group their entries: by category or by bag. A per-device preference, shared by every list. */
export type GroupMode = 'category' | 'bag'

export const groupMode = persistedChoice<GroupMode>('packlistGroupBy', ['category', 'bag'], 'category')

export const GROUP_MODES: { value: GroupMode; label: string }[] = [
  { value: 'category', label: 'By category' },
  { value: 'bag', label: 'By bag' },
]
