import { Mountain, ClipboardList, Package, Settings, type LucideIcon } from '@lucide/vue'

/** A top-level section of the app, as the navigation shows it. */
export interface Section {
  /** Route name (src/router/index.ts). */
  name: string
  label: string
  icon: LucideIcon
}

/** The sections, in navigation order. Settings sits apart on desktop (an icon at the right of the top bar). */
export const sections: readonly Section[] = [
  { name: 'trips', label: 'Trips', icon: Mountain },
  { name: 'templates', label: 'Templates', icon: ClipboardList },
  { name: 'inventory', label: 'Inventory', icon: Package },
  { name: 'settings', label: 'Settings', icon: Settings },
]
