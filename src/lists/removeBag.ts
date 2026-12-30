import { confirm } from '@/components/confirm'
import { bagName, removeBag, type AnyList } from '@/library/lists'
import type { Library, ListBag } from '@/library/schema'

/** Remove a bag from a list, asking first when there's anything in it (it stays on the list, in no bag). */
export async function confirmRemoveBag(library: Library, list: AnyList, bag: ListBag): Promise<void> {
  const count = list.entries.filter((entry) => entry.bagId === bag.id).length
  if (count > 0) {
    const confirmed = await confirm({
      title: `Remove ${bagName(library, bag)} from this list?`,
      message: `Its ${count} item${count === 1 ? '' : 's'} will stay on the list, in no bag.`,
      confirmLabel: 'Remove',
    })
    if (!confirmed) return
  }
  removeBag(list, bag.id)
}
