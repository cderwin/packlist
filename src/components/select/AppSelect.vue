<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, ChevronDown, Plus } from '@lucide/vue'
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
} from 'reka-ui'
import { recentPicks, rememberPick } from './recent'
import { highlight, suggest, type Section, type SelectOption, type SuggestConfig } from './suggest'

/**
 * The app's dropdown (Reka UI's combobox): typing searches right away, matching and ordering options the way
 * `config` says (see suggest.ts).
 *
 * - `mode: 'pick'` (the default) picks one of `options`: v-model is its value. With `createLabel`, text matching no
 *   option can be picked as something new: that emits `create` with the text, and making it is up to the parent.
 * - `mode: 'text'` is a text field with suggestions: v-model is the text, and choosing a suggestion (or Enter on
 *   what's typed) emits `pick` with it.
 */
const props = withDefaults(
  defineProps<{
    options: readonly SelectOption[]
    /** For screen readers (and the tooltip of an icon-free field). */
    label: string
    mode?: 'pick' | 'text'
    config?: SuggestConfig
    placeholder?: string | undefined
    /** `chip`: a small tag-like picker inside a row; its empty value ('') is drawn quieter, as unset. */
    size?: 'sm' | 'md' | 'chip'
    /** Offer to create what's typed when nothing matches it exactly, labelled this way. */
    createLabel?: ((text: string) => string) | undefined
    disabled?: boolean
  }>(),
  { mode: 'pick', config: () => ({}), placeholder: undefined, size: 'md', createLabel: undefined, disabled: false },
)
const model = defineModel<string>({ required: true })
const emit = defineEmits<{ create: [text: string]; pick: [value: string] }>()

// Reka's items need non-empty values; ours may be '' ("No bag"), so they're prefixed inside.
const wrap = (value: string) => `v:${value}`
const CREATE = 'create'
const TYPED = 'typed'

const open = ref(false)
/** What's been typed since the list opened; '' shows every option. In text mode, the text itself. */
const typed = ref('')
const query = computed(() => (props.mode === 'text' ? model.value : typed.value))
// Read when the list opens, so picks made elsewhere since are counted.
const recent = ref<string[]>([])

const sections = computed<Section[]>(() =>
  open.value ? suggest(props.options, query.value, props.config, recent.value) : [],
)
const text = computed(() => query.value.trim())
const exact = computed(() => props.options.some((option) => option.label.toLowerCase() === text.value.toLowerCase()))
const offerCreate = computed(() => props.mode === 'pick' && !!props.createLabel && text.value !== '' && !exact.value)
// In text mode Reka highlights the first row as you type, and Enter takes it. What's typed comes first, unless a
// suggestion starts with it: then that's most likely what's meant ("bea" for Beacon), and what's typed goes last.
const offerTyped = computed(() => props.mode === 'text' && text.value !== '' && !exact.value)
const typedFirst = computed(
  () => !sections.value[0]?.rows[0]?.option.label.toLowerCase().startsWith(text.value.toLowerCase()),
)

// What the field shows when not searching: the picked option's label (in text mode, the text).
const display = (value: unknown) =>
  props.mode === 'text'
    ? model.value
    : (props.options.find((option) => typeof value === 'string' && wrap(option.value) === value)?.label ?? '')
// Picking: whether the field holds a search rather than the picked label.
const searching = ref(false)

// What the field holds: in text mode v-model; picking, the picked label, or what's being searched for.
const pickedLabel = computed(() => display(wrap(model.value)))
const searchText = ref(pickedLabel.value)
watch(pickedLabel, (value) => {
  if (!searching.value) searchText.value = value
})
const fieldText = computed(() => (props.mode === 'text' ? model.value : searchText.value))

// `typed` is cleared on opening, not closing: Reka closes the list before reporting a pick, and `create` needs it.
function onOpen(value: boolean) {
  open.value = value
  if (!value) {
    // Closing without a pick (Escape, clicking away) puts the picked label back.
    searching.value = false
    searchText.value = pickedLabel.value
    return
  }
  typed.value = ''
  recent.value = props.config.recent ? recentPicks(props.config.recent) : []
}

function choose(value: unknown) {
  if (typeof value !== 'string') return
  if (value === CREATE) emit('create', text.value)
  else if (value === TYPED) emit('pick', text.value)
  else {
    const picked = value.slice(2)
    if (props.config.recent) rememberPick(props.config.recent, picked)
    if (props.mode === 'text') emit('pick', picked)
    else model.value = picked
  }
  typed.value = ''
}

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (props.mode === 'text') model.value = value
  else typed.value = searchText.value = value
}

// Picking: the first key typed (or deleted) replaces the picked label, starting a search, rather than editing it.
function startSearch(event: Event) {
  if (props.mode !== 'pick' || searching.value) return
  ;(event.target as HTMLInputElement).value = ''
  searching.value = true
}

const fieldClass = computed(() => {
  const focus = 'focus:border-accent focus:ring-2 focus:ring-accent/40 focus:outline-none'
  if (props.size === 'md') return 'field truncate pr-8'
  if (props.size === 'sm')
    return `w-full truncate rounded border bg-raised py-1 pr-6 pl-1.5 text-xs text-ink placeholder:text-muted ${focus}`
  const unset = model.value === '' ? 'border-dashed bg-transparent' : 'border-transparent bg-raised'
  return `w-full cursor-pointer truncate rounded border py-0.5 pr-5 pl-1.5 text-xs text-muted hover:text-ink focus:text-ink ${unset} ${focus}`
})
</script>

<template>
  <ComboboxRoot
    class="relative"
    :model-value="mode === 'pick' ? wrap(model) : ''"
    :open="open"
    :disabled="disabled"
    ignore-filter
    open-on-click
    :reset-search-term-on-blur="mode === 'pick'"
    :reset-search-term-on-select="mode === 'pick'"
    @update:open="onOpen"
    @update:model-value="choose"
  >
    <ComboboxAnchor class="relative">
      <ComboboxInput
        :class="fieldClass"
        :model-value="fieldText"
        :display-value="display"
        :placeholder="placeholder ?? ''"
        :aria-label="label"
        autocomplete="off"
        @input="onInput"
        @beforeinput="startSearch"
        @focus="searching = false"
      />
      <ComboboxTrigger
        tabindex="-1"
        class="absolute inset-y-0 right-0 flex items-center text-muted hover:text-ink"
        :class="size === 'md' ? 'px-2' : 'px-1'"
        :aria-label="`Show ${label.toLowerCase()} options`"
      >
        <ChevronDown :class="{ md: 'size-4', sm: 'size-3.5', chip: 'size-3' }[size]" aria-hidden="true" />
      </ComboboxTrigger>
    </ComboboxAnchor>

    <ComboboxPortal>
      <ComboboxContent
        position="popper"
        :side-offset="4"
        class="z-50 max-w-[min(24rem,90vw)] min-w-(--reka-combobox-trigger-width) rounded-lg border bg-surface p-1 shadow-lg"
      >
        <ComboboxViewport class="max-h-[min(18rem,var(--reka-combobox-content-available-height))] overflow-y-auto">
          <ComboboxItem
            v-if="offerTyped && typedFirst"
            :value="TYPED"
            class="flex cursor-default items-center gap-2 rounded px-2 py-1.5 outline-none select-none data-highlighted:bg-raised"
          >
            <span class="w-4 flex-none" />
            <span class="min-w-0 flex-1 truncate">{{ text }}</span>
            <span class="text-xs text-muted">new</span>
          </ComboboxItem>
          <ComboboxGroup v-for="(section, index) in sections" :key="section.label ?? index">
            <ComboboxLabel v-if="section.label" class="eyebrow px-2 pt-2 pb-1">{{ section.label }}</ComboboxLabel>
            <ComboboxItem
              v-for="row in section.rows"
              :key="`${section.label}:${row.option.value}`"
              :value="wrap(row.option.value)"
              class="flex cursor-default items-center gap-2 rounded px-2 py-1.5 outline-none select-none data-highlighted:bg-raised"
            >
              <Check
                class="size-4 flex-none text-accent"
                :class="mode === 'pick' && row.option.value === model ? 'visible' : 'invisible'"
                aria-hidden="true"
              />
              <span class="min-w-0 flex-1 truncate">
                <template v-for="(piece, at) in highlight(row.option.label, row.ranges)" :key="at">
                  <mark v-if="piece.matched" class="bg-transparent font-semibold text-ink">{{ piece.text }}</mark>
                  <template v-else>{{ piece.text }}</template>
                </template>
              </span>
              <span v-if="row.option.hint" class="flex-none text-xs text-muted tabular-nums">{{ row.option.hint }}</span>
            </ComboboxItem>
          </ComboboxGroup>
          <ComboboxItem
            v-if="offerTyped && !typedFirst"
            :value="TYPED"
            class="flex cursor-default items-center gap-2 rounded px-2 py-1.5 outline-none select-none data-highlighted:bg-raised"
          >
            <span class="w-4 flex-none" />
            <span class="min-w-0 flex-1 truncate">{{ text }}</span>
            <span class="text-xs text-muted">new</span>
          </ComboboxItem>
          <ComboboxItem
            v-if="offerCreate"
            :value="CREATE"
            class="flex cursor-default items-center gap-2 rounded px-2 py-1.5 text-link outline-none select-none data-highlighted:bg-raised"
          >
            <Plus class="size-4 flex-none" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate">{{ createLabel!(text) }}</span>
          </ComboboxItem>
          <p v-if="sections.length === 0 && !offerCreate && !offerTyped" class="px-2 py-1.5 text-muted">No matches</p>
        </ComboboxViewport>
      </ComboboxContent>
    </ComboboxPortal>
  </ComboboxRoot>
</template>
