import { formatWeight, WEIGHT_UNITS, type WeightUnit } from '@/library/weights'
import { persistedChoice } from './persisted'

/** The unit weights are shown and typed in: a per-device preference. Defaults to grams. */
export const weightUnit = persistedChoice<WeightUnit>('packlistWeightUnit', WEIGHT_UNITS, 'g')

/** A weight in the chosen unit, or "n/a" when it's unknown. Reactive: it re-renders when the unit changes. */
export function formatGrams(grams: number | null): string {
  return grams === null ? 'n/a' : formatWeight(grams, weightUnit.value)
}
