import { confirm } from '@/components/confirm'
import { removeCategory, type Categorized, type CategorySet } from '@/library/categories'
import type { Category } from '@/library/schema'

/** Remove a category, asking first when there's anything in it (it becomes uncategorized). */
export async function confirmRemoveCategory(
  set: CategorySet,
  members: readonly Categorized[],
  category: Category,
): Promise<void> {
  const count = members.filter((member) => member.categoryId === category.id).length
  if (count > 0) {
    const confirmed = await confirm({
      title: `Remove ${category.name}?`,
      message: `Its ${count} item${count === 1 ? '' : 's'} will become uncategorized.`,
      confirmLabel: 'Remove',
    })
    if (!confirmed) return
  }
  removeCategory(set, members, category.id)
}
