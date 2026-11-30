<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'
type WrapperTag = 'span' | 'div' | 'li'
type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number }

const props = withDefaults(
  defineProps<{
    text: string
    shortcut?: string
    position?: TooltipPosition
    disabled?: boolean
    delay?: number
    maxWidthClass?: string
    wrapperClass?: string
    wrapperTag?: WrapperTag
  }>(),
  {
    shortcut: '',
    position: 'top',
    disabled: false,
    delay: 150,
    maxWidthClass: 'max-w-56',
    wrapperClass: '',
    wrapperTag: 'span',
  },
)

const tooltipId = useId()
const triggerRef = ref<HTMLElement | null>(null)
const popupRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const positioned = ref(false)
const popupStyle = ref<Record<string, string>>({
  left: '0px',
  top: '0px',
  maxWidth: 'calc(100vw - 16px)',
})
const arrowStyle = ref<Record<string, string>>({})
const hasTooltip = computed(() => !props.disabled && Boolean(props.text.trim()))
let showTimer: number | undefined
let listeningForDismiss = false
let describedTrigger: HTMLElement | null = null
let previousDescription: string | null = null

const oppositePosition: Record<TooltipPosition, TooltipPosition> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
}

function getTrigger(): HTMLElement | null {
  const firstChild = triggerRef.value?.firstElementChild
  return firstChild instanceof HTMLElement ? firstChild : triggerRef.value
}

function updateTriggerDescription(show: boolean) {
  if (!show) {
    clearTriggerDescription()
    return
  }

  const trigger = getTrigger()
  if (!trigger || trigger === describedTrigger) return
  clearTriggerDescription()
  describedTrigger = trigger
  previousDescription = trigger.getAttribute('aria-describedby')
  const descriptions = (previousDescription ?? '').split(/\s+/).filter(Boolean)
  if (!descriptions.includes(tooltipId)) descriptions.push(tooltipId)
  trigger.setAttribute('aria-describedby', descriptions.join(' '))
}

function clearTriggerDescription() {
  if (!describedTrigger) return
  if (previousDescription === null) {
    describedTrigger.removeAttribute('aria-describedby')
  } else {
    describedTrigger.setAttribute('aria-describedby', previousDescription)
  }
  describedTrigger = null
  previousDescription = null
}

function rectOf(element: HTMLElement): Rect {
  const rect = element.getBoundingClientRect()
  return {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  }
}

function findObstacles(): Rect[] {
  const obstacles: Rect[] = []
  for (const element of document.querySelectorAll<HTMLElement>('aside, header')) {
    const style = window.getComputedStyle(element)
    if (style.position !== 'fixed' && style.position !== 'sticky') continue
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue
    const rect = rectOf(element)
    if (rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < window.innerWidth) {
      obstacles.push(rect)
    }
  }
  return obstacles
}

function candidatePosition(
  placement: TooltipPosition,
  trigger: Rect,
  width: number,
  height: number,
): { left: number; top: number } {
  const gap = 8
  switch (placement) {
    case 'bottom':
      return { left: trigger.left + (trigger.width - width) / 2, top: trigger.bottom + gap }
    case 'left':
      return { left: trigger.left - width - gap, top: trigger.top + (trigger.height - height) / 2 }
    case 'right':
      return { left: trigger.right + gap, top: trigger.top + (trigger.height - height) / 2 }
    default:
      return { left: trigger.left + (trigger.width - width) / 2, top: trigger.top - height - gap }
  }
}

function fitsWithinViewport(
  point: { left: number; top: number },
  width: number,
  height: number,
): boolean {
  const margin = 8
  return (
    point.left >= margin &&
    point.top >= margin &&
    point.left + width <= window.innerWidth - margin &&
    point.top + height <= window.innerHeight - margin
  )
}

function intersects(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

function fitsObstacles(
  point: { left: number; top: number },
  width: number,
  height: number,
  obstacles: Rect[],
): boolean {
  const popupRect: Rect = {
    ...point,
    right: point.left + width,
    bottom: point.top + height,
    width,
    height,
  }
  return obstacles.every((obstacle) => !intersects(popupRect, obstacle))
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

async function positionPopup() {
  const triggerElement = getTrigger()
  if (!triggerElement || !popupRef.value) return

  const trigger = rectOf(triggerElement)
  const width = popupRef.value.offsetWidth
  const height = popupRef.value.offsetHeight
  const obstacles = findObstacles()
  const preferred = props.position
  const flipped = oppositePosition[preferred]

  const adjustForSidebar = (point: { left: number; top: number }, placement: TooltipPosition) => {
    if (placement !== 'right') return point
    const sidebar = obstacles.find(
      (obstacle) => obstacle.left <= 8 && trigger.left < obstacle.right && trigger.right > obstacle.left,
    )
    return sidebar ? { ...point, left: Math.max(point.left, sidebar.right + 8) } : point
  }

  const preferredPoint = adjustForSidebar(candidatePosition(preferred, trigger, width, height), preferred)
  const flippedPoint = adjustForSidebar(candidatePosition(flipped, trigger, width, height), flipped)
  const preferredFits =
    fitsWithinViewport(preferredPoint, width, height) &&
    fitsObstacles(preferredPoint, width, height, obstacles)
  const flippedFits =
    fitsWithinViewport(flippedPoint, width, height) &&
    fitsObstacles(flippedPoint, width, height, obstacles)

  let placement = preferred
  let point = preferredPoint
  if (!preferredFits && flippedFits) {
    placement = flipped
    point = flippedPoint
  } else if (!preferredFits && !flippedFits) {
    const obstaclePenalty = (candidate: { left: number; top: number }) =>
      fitsObstacles(candidate, width, height, obstacles) ? 0 : window.innerWidth * window.innerHeight
    const overflowPenalty = (candidate: { left: number; top: number }) =>
      Math.max(8 - candidate.left, 0) +
      Math.max(candidate.left + width - window.innerWidth + 8, 0) +
      Math.max(8 - candidate.top, 0) +
      Math.max(candidate.top + height - window.innerHeight + 8, 0)
    if (
      obstaclePenalty(flippedPoint) + overflowPenalty(flippedPoint) <
      obstaclePenalty(preferredPoint) + overflowPenalty(preferredPoint)
    ) {
      placement = flipped
      point = flippedPoint
    }
  }

  const left = clamp(point.left, 8, window.innerWidth - width - 8)
  const top = clamp(point.top, 8, window.innerHeight - height - 8)
  popupStyle.value = {
    left: `${left}px`,
    top: `${top}px`,
    maxWidth: `${Math.max(0, window.innerWidth - 16)}px`,
  }

  const arrowOffset =
    placement === 'top' || placement === 'bottom'
      ? clamp(trigger.left + trigger.width / 2 - left, 8, width - 8)
      : clamp(trigger.top + trigger.height / 2 - top, 8, height - 8)

  arrowStyle.value =
    placement === 'top'
      ? { left: `${arrowOffset - 4}px`, bottom: '-4px' }
      : placement === 'bottom'
        ? { left: `${arrowOffset - 4}px`, top: '-4px' }
        : placement === 'left'
          ? { right: '-4px', top: `${arrowOffset - 4}px` }
          : { left: '-4px', top: `${arrowOffset - 4}px` }

  positioned.value = true
}

function removeDismissListeners() {
  if (!listeningForDismiss) return
  window.removeEventListener('scroll', hideTooltip, true)
  window.removeEventListener('resize', hideTooltip)
  window.removeEventListener('keydown', handleWindowKeydown)
  listeningForDismiss = false
}

function addDismissListeners() {
  if (listeningForDismiss) return
  window.addEventListener('scroll', hideTooltip, true)
  window.addEventListener('resize', hideTooltip)
  window.addEventListener('keydown', handleWindowKeydown)
  listeningForDismiss = true
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') hideTooltip()
}

function showTooltip() {
  if (!hasTooltip.value) return
  if (showTimer !== undefined) window.clearTimeout(showTimer)
  showTimer = window.setTimeout(async () => {
    showTimer = undefined
    popupStyle.value = {
      left: '0px',
      top: '0px',
      maxWidth: 'calc(100vw - 16px)',
    }
    isOpen.value = true
    positioned.value = false
    updateTriggerDescription(true)
    addDismissListeners()
    await nextTick()
    await positionPopup()
  }, Math.max(0, props.delay))
}

function hideTooltip() {
  if (showTimer !== undefined) {
    window.clearTimeout(showTimer)
    showTimer = undefined
  }
  isOpen.value = false
  updateTriggerDescription(false)
  removeDismissListeners()
}

watch(hasTooltip, (enabled) => {
  if (!enabled) hideTooltip()
})

onBeforeUnmount(() => {
  hideTooltip()
})
</script>

<template>
  <component
    :is="props.wrapperTag"
    ref="triggerRef"
    :class="
      props.wrapperClass === 'contents'
        ? 'contents'
        : [
            'inline-flex',
            props.wrapperClass,
            props.wrapperClass.split(/\s+/).includes('w-full') ? '[&>*]:w-full' : '',
          ]
    "
    @mouseenter="showTooltip"
    @mouseleave="hideTooltip"
    @focusin="showTooltip"
    @focusout="hideTooltip"
    @mousedown="hideTooltip"
    @click="hideTooltip"
  >
    <slot />
  </component>

  <Teleport to="body">
    <Transition name="fade-scale">
      <div
        v-if="isOpen"
        :id="tooltipId"
        ref="popupRef"
        role="tooltip"
        class="fixed z-[1000] pointer-events-none whitespace-normal break-words rounded-lg bg-neutral px-2.5 py-1.5 text-xs leading-snug text-neutral-content shadow-md transition-[opacity,transform] duration-[var(--duration-fast)] ease-[var(--ease-out-expo)]"
        :class="props.maxWidthClass"
        :style="{ ...popupStyle, visibility: positioned ? 'visible' : 'hidden' }"
      >
        <span>{{ props.text }}</span>
        <kbd v-if="props.shortcut" class="kbd kbd-xs ml-2 border-neutral-content/30 bg-neutral-content/10 text-neutral-content">
          {{ props.shortcut }}
        </kbd>
        <span class="absolute h-2 w-2 rotate-45 bg-neutral" :style="arrowStyle"></span>
      </div>
    </Transition>
  </Teleport>
</template>
