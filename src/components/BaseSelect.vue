<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'

export type SelectOption<T extends string | number = string> = {
  label: string
  value: T
  group?: string
  icon?: string
  disabled?: boolean
}

type OptionInput = string | SelectOption<string | number>

const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: OptionInput[]
    placeholder?: string
    menuTitle?: string
    icon?: string
    variant?: 'bordered' | 'ghost'
    size?: 'xs' | 'sm' | 'md' | 'lg'
    align?: 'start' | 'end'
    menuWidthClass?: string
    menuHeightClass?: string
    id?: string
    ariaLabel?: string
    disabled?: boolean
    error?: boolean
  }>(),
  {
    placeholder: 'Select an option',
    menuTitle: '',
    icon: '',
    variant: 'bordered',
    size: 'md',
    align: 'start',
    menuWidthClass: 'w-max max-w-72',
    menuHeightClass: 'max-h-80',
    id: undefined,
    ariaLabel: undefined,
    disabled: false,
    error: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: any]
  change: [value: any]
}>()

const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const listRef = ref<HTMLUListElement | null>(null)
const isOpen = ref(false)
const activeIndex = ref(-1)
const listboxId = useId()
const teleportTarget = ref<HTMLElement | string>('body')
const menuStyle = ref<Record<string, string>>({})

const isPositioned = ref(false)

const filteredMenuWidthClass = computed(() =>
  props.menuWidthClass
    .split(/\s+/)
    .filter((cls) => cls && cls !== 'w-full' && cls !== 'min-w-full')
    .join(' '),
)

const normalizedOptions = computed<SelectOption<string | number>[]>(() =>
  props.options.map((opt) =>
    typeof opt === 'string' ? { label: opt, value: opt } : opt,
  ),
)

const selectedOption = computed(() =>
  normalizedOptions.value.find((opt) => opt.value === props.modelValue),
)

const displayLabel = computed(() => selectedOption.value?.label ?? props.placeholder)
const activeIcon = computed(() => selectedOption.value?.icon ?? props.icon)

const ghostSizeClass: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'btn-xs text-xs',
  sm: 'btn-sm text-sm',
  md: 'btn-md text-sm',
  lg: 'btn-lg text-sm',
}

const borderedSizeClass: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'input-xs',
  sm: 'input-sm',
  md: 'input-md',
  lg: 'input-lg',
}

function positionMenu() {
  if (!triggerRef.value || !listRef.value) return

  const trigger = triggerRef.value.getBoundingClientRect()
  const margin = 8
  const gap = 6
  const matchTriggerWidth = props.menuWidthClass.split(/\s+/).includes('w-full')
  const maxViewportWidth = Math.max(0, window.innerWidth - margin * 2)

  // Apply width constraints before measuring so offsetWidth/offsetHeight are exact on first open
  listRef.value.style.maxHeight = ''
  if (matchTriggerWidth) {
    listRef.value.style.width = `${trigger.width}px`
    listRef.value.style.minWidth = ''
    listRef.value.style.maxWidth = ''
  } else {
    listRef.value.style.width = ''
    listRef.value.style.minWidth = `${trigger.width}px`
    listRef.value.style.maxWidth = `${maxViewportWidth}px`
  }

  const listWidth = listRef.value.offsetWidth
  const listHeight = listRef.value.offsetHeight

  const rawLeft =
    props.align === 'end' ? trigger.right - listWidth : trigger.left
  const left = Math.min(
    Math.max(rawLeft, margin),
    Math.max(margin, window.innerWidth - listWidth - margin),
  )

  const top = trigger.bottom + gap
  const availableBelow = Math.max(140, window.innerHeight - top - margin)

  const nextStyle: Record<string, string> = {
    left: `${left}px`,
    top: `${top}px`,
  }

  if (matchTriggerWidth) {
    nextStyle.width = `${trigger.width}px`
  } else {
    nextStyle.minWidth = `${trigger.width}px`
    nextStyle.maxWidth = `${maxViewportWidth}px`
  }

  if (listHeight > availableBelow) {
    nextStyle.maxHeight = `${availableBelow}px`
  }

  menuStyle.value = nextStyle
  isPositioned.value = true
}

function handleViewportChange(event: Event) {
  if (!isOpen.value) return
  if (event.target instanceof Node && listRef.value?.contains(event.target)) return
  positionMenu()
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault()
    event.stopPropagation()
    closeMenu(true)
  }
}

function addOpenListeners() {
  window.addEventListener('scroll', handleViewportChange, true)
  window.addEventListener('resize', handleViewportChange)
  window.addEventListener('keydown', handleGlobalKeydown, true)
}

function removeOpenListeners() {
  window.removeEventListener('scroll', handleViewportChange, true)
  window.removeEventListener('resize', handleViewportChange)
  window.removeEventListener('keydown', handleGlobalKeydown, true)
}

function openMenu() {
  if (props.disabled) return
  teleportTarget.value = rootRef.value?.closest('dialog') ?? 'body'
  isPositioned.value = false
  isOpen.value = true

  const currentIdx = normalizedOptions.value.findIndex(
    (opt) => opt.value === props.modelValue && !opt.disabled,
  )
  activeIndex.value =
    currentIdx >= 0
      ? currentIdx
      : normalizedOptions.value.findIndex((opt) => !opt.disabled)

  addOpenListeners()

  nextTick(() => {
    positionMenu()
    const activeEl = listRef.value?.querySelector<HTMLElement>('[data-active="true"]')
    activeEl?.scrollIntoView({ block: 'nearest' })
  })
}

function closeMenu(restoreFocus = false) {
  if (!isOpen.value) return
  isOpen.value = false
  activeIndex.value = -1
  removeOpenListeners()
  if (restoreFocus) triggerRef.value?.focus()
}

function toggleMenu() {
  if (isOpen.value) closeMenu()
  else openMenu()
}

function selectOption(option: SelectOption<string | number>) {
  if (option.disabled) return
  const changed = option.value !== props.modelValue
  emit('update:modelValue', option.value)
  if (changed) emit('change', option.value)
  closeMenu(true)
}

function moveActive(step: 1 | -1) {
  const opts = normalizedOptions.value
  if (!opts.length) return
  let idx = activeIndex.value
  for (let i = 0; i < opts.length; i++) {
    idx = (idx + step + opts.length) % opts.length
    if (!opts[idx]?.disabled) {
      activeIndex.value = idx
      nextTick(() => {
        const el = listRef.value?.querySelectorAll<HTMLElement>('button')[idx]
        el?.scrollIntoView({ block: 'nearest' })
      })
      return
    }
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (props.disabled) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (!isOpen.value) openMenu()
    else moveActive(1)
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (!isOpen.value) openMenu()
    else moveActive(-1)
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    if (isOpen.value) {
      event.preventDefault()
      const current = normalizedOptions.value[activeIndex.value]
      if (current) selectOption(current)
    } else if (event.key === ' ') {
      event.preventDefault()
      openMenu()
    }
  }
}

function handleOutsideClick(event: MouseEvent) {
  if (!isOpen.value) return
  const target = event.target as Node
  if (rootRef.value?.contains(target) || listRef.value?.contains(target)) return
  closeMenu()
}

onMounted(() => document.addEventListener('mousedown', handleOutsideClick))
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
  removeOpenListeners()
})
</script>

<template>
  <div ref="rootRef" class="relative inline-block" @keydown="handleKeydown">
    <button
      :id="props.id"
      ref="triggerRef"
      type="button"
      class="btn w-full justify-between gap-2 shadow-none"
      :class="
        props.variant === 'ghost'
            ? ['btn btn-ghost font-medium shadow-none', ghostSizeClass[props.size]]
            : [
                'input flex items-center cursor-pointer text-left font-normal bg-base-100',
                borderedSizeClass[props.size],
                { 'input-error': props.error },
            ]
        "
      :disabled="props.disabled"
      :aria-label="props.ariaLabel"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :aria-controls="listboxId"
      @click="toggleMenu"
    >
      <span class="flex items-center gap-1.5 min-w-0">
        <span
          v-if="activeIcon"
          class="material-symbols-outlined text-[18px] text-primary shrink-0"
        >
          {{ activeIcon }}
        </span>
        <span class="truncate" :class="{ 'text-base-content/55': !selectedOption }">
          {{ displayLabel }}
        </span>
      </span>
      <span
        class="material-symbols-outlined text-[16px] shrink-0 text-base-content/60 transition-transform duration-150"
        :class="{ 'rotate-180': isOpen }"
      >
        expand_more
      </span>
    </button>

    <Teleport :to="teleportTarget">
      <Transition name="fade-scale">
        <ul
          v-if="isOpen"
          :id="listboxId"
          ref="listRef"
          role="listbox"
          class="menu fixed flex-nowrap overflow-y-auto rounded-box border border-base-300 bg-base-100 p-2 shadow-lg z-1000"
          :class="[props.menuHeightClass, filteredMenuWidthClass]"
          :style="[menuStyle, { visibility: isPositioned ? 'visible' : 'hidden' }]"
        >
        <li v-if="props.menuTitle" class="menu-title text-xs">
          {{ props.menuTitle }}
        </li>
        <template v-for="(option, index) in normalizedOptions" :key="String(option.value)">
          <li
            v-if="option.group && option.group !== normalizedOptions[index - 1]?.group"
            class="menu-title text-xs pt-2 first:pt-1"
          >
            {{ option.group }}
          </li>
          <li>
            <button
              type="button"
              role="option"
              :disabled="option.disabled"
              :aria-selected="option.value === props.modelValue"
              :data-active="option.value === props.modelValue || index === activeIndex"
              :class="{
                'menu-active': option.value === props.modelValue,
                'bg-base-200': index === activeIndex && option.value !== props.modelValue,
              }"
              class="transition-opacity duration-150 hover:opacity-80"
              @mouseenter="activeIndex = index"
              @click="selectOption(option)"
            >
              <span
                v-if="option.icon"
                class="material-symbols-outlined text-[17px] shrink-0"
              >
                {{ option.icon }}
              </span>
              <span class="truncate">{{ option.label }}</span>
            </button>
          </li>
        </template>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>