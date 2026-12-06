import { confirm } from '@/components/confirm'
import { itemUsage, removeItem } from '@/library/items'
import type { Library } from '@/library/schema'

/** Where an item is used, as a sentence: "Used in 2 templates and 1 trip." */
export function usageText(library: Library, itemId: string): string {
  const { templates, trips } = itemUsage(library, itemId)
  const parts = [
    templates.length ? `${templates.length} template${templates.length === 1 ? '' : 's'}` : null,
    trips.length ? `${trips.length} trip${trips.length === 1 ? '' : 's'}` : null,
  ].filter((part) => part !== null)
  return parts.length ? `Used in ${parts.join(' and ')}.` : 'Not used in any list yet.'
}

/**
 * Delete an inventory item once confirmed: an item lists still use is archived instead (see `removeItem`), and the
 * question says so. Resolves to whether it went.
 */
export async function confirmRemoveItem(library: Library, itemId: string): Promise<boolean> {
  const item = library.items.find((i) => i.id === itemId)
  if (!item) return false
  const usage = itemUsage(library, itemId)
  const inUse = usage.templates.length + usage.trips.length > 0
  const confirmed = await confirm(
    inUse
      ? {
          title: `Archive ${item.name}?`,
          message: `${usageText(library, itemId)} Archived items stay on those lists but are hidden from pickers and left out of new trips.`,
          confirmLabel: 'Archive',
        }
      : { title: `Delete ${item.name}?`, message: 'It isn’t on any list.', confirmLabel: 'Delete' },
  )
  if (confirmed) removeItem(library, itemId)
  return confirmed
}
