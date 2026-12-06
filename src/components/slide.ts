import { nextTick } from 'vue'

/**
 * Make a change that moves rows around (e.g. into another group), and slide them from where they were to where
 * they land rather than letting them jump. Rows are found by `data-drag-id` under `container`; `moving` is the one
 * the change is about, drawn above the others on its way. Skipped for anyone who prefers reduced motion.
 */
export async function slide(
  container: HTMLElement | null,
  change: () => void,
  moving: string,
  duration = 300,
): Promise<void> {
  if (!container || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change()
    return
  }
  const rows = () => [...container.querySelectorAll<HTMLElement>('[data-drag-id]')]
  const before = new Map(rows().map((row) => [row.dataset['dragId'], row.getBoundingClientRect()]))
  change()
  await nextTick()
  for (const row of rows()) {
    const from = before.get(row.dataset['dragId'])
    if (!from) continue
    const to = row.getBoundingClientRect()
    const [dx, dy] = [from.left - to.left, from.top - to.top]
    if (dx === 0 && dy === 0) continue
    const isMoving = row.dataset['dragId'] === moving
    // The moving row starts outside its new list, which clips its rows to round its corners.
    const list = isMoving ? row.parentElement : null
    if (list) list.style.overflow = 'visible'
    if (isMoving) Object.assign(row.style, { position: 'relative', zIndex: '10' })
    const animation = row.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
      duration,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    })
    if (isMoving) {
      void animation.finished.finally(() => {
        Object.assign(row.style, { position: '', zIndex: '' })
        if (list) list.style.overflow = ''
      })
    }
  }
}
