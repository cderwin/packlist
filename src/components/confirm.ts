import { shallowRef } from 'vue'

/** Asking the user to confirm a destructive step, in the app's own dialog (ConfirmHost, mounted once in App). */

export interface ConfirmOptions {
  title: string
  message: string
  /** The confirming button's label, e.g. "Delete". */
  confirmLabel: string
  /** Style the confirming button as destructive (the default). */
  danger?: boolean
}

interface ConfirmRequest extends ConfirmOptions {
  resolve: (confirmed: boolean) => void
}

export const pendingConfirm = shallowRef<ConfirmRequest | null>(null)

/** Resolves true if the user confirms, false if they cancel or dismiss. */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  pendingConfirm.value?.resolve(false)
  return new Promise((resolve) => {
    pendingConfirm.value = { ...options, resolve }
  })
}

export function settleConfirm(confirmed: boolean): void {
  pendingConfirm.value?.resolve(confirmed)
  pendingConfirm.value = null
}
