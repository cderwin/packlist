import Sortable from 'sortablejs'
import type { Directive } from 'vue'
import { placementAt, type Placement } from '@/library/order'

/**
 * `v-sortable`: drag-and-drop for the rows of a list, by their grip handle, between lists that share a `group`.
 *
 * SortableJS moves rows around the page itself, but here the page is drawn from the library, so on a drop the
 * directive puts the row back where it was and reports the drop instead; changing the library redraws the page.
 * Things to drag carry `data-drag-id` (the id reported), and their handle `data-drag-handle` naming what it drags
 * ("row" or "section"), so sortable sections of sortable rows each pick up only their own handles.
 */
export interface SortableList {
  /** Lists sharing a group can trade rows; a list alone in its group only reorders. */
  group: string
  /** Which list this is, as reported to onDrop. */
  key: string
  /** The ids of the rows shown, in order (to place a drop next to its neighbors). */
  ids: readonly string[]
  /** A row dropped into the list `key`, next to its new neighbors. */
  onDrop: (id: string, key: string, placement: Placement) => void
  /** What's dragged: list rows (the default), or whole sections of a page. */
  handle?: 'row' | 'section'
}

const lists = new WeakMap<HTMLElement, { value: SortableList; sortable: Sortable }>()

export const vSortable: Directive<HTMLElement, SortableList> = {
  mounted(el, { value }) {
    let restoreBefore: Node | null = null
    const sortable = Sortable.create(el, {
      group: value.group,
      handle: `[data-drag-handle="${value.handle ?? 'row'}"]`,
      draggable: '[data-drag-id]',
      animation: 150,
      ghostClass: 'drag-ghost',
      onStart: ({ item }) => {
        restoreBefore = item.nextSibling
      },
      onEnd: ({ item, from, to, oldDraggableIndex, newDraggableIndex }) => {
        from.insertBefore(item, restoreBefore)
        const id = item.dataset['dragId']
        const target = lists.get(to)?.value
        if (id === undefined || target === undefined || newDraggableIndex === undefined) return
        if (from === to && oldDraggableIndex === newDraggableIndex) return
        lists.get(from)?.value.onDrop(id, target.key, placementAt(target.ids, id, newDraggableIndex))
      },
    })
    lists.set(el, { value, sortable })
  },
  updated(el, { value }) {
    const list = lists.get(el)
    if (!list) return
    list.value = value
    list.sortable.option('group', value.group)
  },
  beforeUnmount(el) {
    lists.get(el)?.sortable.destroy()
    lists.delete(el)
  },
}
