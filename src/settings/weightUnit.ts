import { ref, watch } from 'vue'
import { WEIGHT_UNITS, type WeightUnit } from '@/library/weights'

/** The unit weights are shown and typed in: a per-device preference kept in localStorage. Defaults to grams. */

const STORAGE_KEY = 'packlistWeightUnit'

function stored(): WeightUnit | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return WEIGHT_UNITS.find((unit) => unit === value) ?? null
  } catch {
    return null
  }
}

export const weightUnit = ref<WeightUnit>(stored() ?? 'g')

watch(weightUnit, (unit) => {
  try {
    localStorage.setItem(STORAGE_KEY, unit)
  } catch {
    // Not persisted; it still applies to this page.
  }
})
