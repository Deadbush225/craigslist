<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseTooltip from './BaseTooltip.vue'
import { metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'

const props = withDefaults(
  defineProps<{
    align?: 'start' | 'end'
    size?: 'sm' | 'md' | 'lg'
    fullWidth?: boolean
    ariaLabel?: string
  }>(),
  {
    align: 'end',
    size: 'sm',
    fullWidth: false,
    ariaLabel: 'Choose location',
  },
)

const emit = defineEmits<{
  select: [city: string]
}>()

const route = useRoute()
const router = useRouter()
const store = useAppStore()
const rootRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)

function closeOnOutsideClick(event: MouseEvent) {
  if (!rootRef.value?.contains(event.target as Node)) isOpen.value = false
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') isOpen.value = false
}

onMounted(() => {
  document.addEventListener('mousedown', closeOnOutsideClick)
  document.addEventListener('keydown', closeOnEscape)
})
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', closeOnOutsideClick)
  document.removeEventListener('keydown', closeOnEscape)
})

const sizeClass: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'btn-sm text-sm',
  md: 'btn-md text-sm',
  lg: 'btn-lg text-sm',
}

function handleCitySelect(city: string) {
  isOpen.value = false
  store.setSelectedCity(city)

  if (route.path === '/services') {
    router.replace({
      path: '/services',
      query: {
        ...route.query,
        location: city === 'All Metro Manila' ? undefined : city,
      },
    })
  }

  emit('select', city)

  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
}
</script>

<template>
  <div
    ref="rootRef"
    class="dropdown"
    :class="[
      props.align === 'end' ? 'dropdown-end' : 'dropdown-start',
      { 'dropdown-open': isOpen },
      { 'w-full': props.fullWidth },
    ]"
  >
    <BaseTooltip
      text="Change current location"
      position="bottom"
      :wrapper-class="props.fullWidth ? 'w-full' : ''"
    >
      <button
        type="button"
        tabindex="0"
        class="btn btn-ghost font-medium"
        :class="[
          sizeClass[props.size],
          props.fullWidth ? 'w-full justify-between px-3.5 font-semibold' : 'gap-1',
        ]"
        :aria-label="props.ariaLabel"
        :aria-expanded="isOpen"
        aria-haspopup="listbox"
        @click="isOpen = !isOpen"
      >
        <span class="flex items-center gap-1.5 min-w-0">
          <span class="material-symbols-outlined text-[18px] text-primary shrink-0">location_on</span>
          <span class="truncate" :class="{ 'max-w-27.5': !props.fullWidth }">
            {{ store.state.selectedCity }}
          </span>
        </span>
        <span
          class="material-symbols-outlined text-[16px] shrink-0 transition-transform duration-150"
          :class="{ 'rotate-180': isOpen }"
        >expand_more</span>
      </button>
    </BaseTooltip>

    <Transition name="fade-scale">
      <ul
        v-if="isOpen"
        tabindex="0"
        role="listbox"
        class="menu dropdown-content mt-2 max-h-72 flex-nowrap overflow-y-auto rounded-box border border-base-300 bg-base-100 p-2 shadow-lg z-40"
        :class="props.fullWidth ? 'w-full min-w-52' : 'w-52'"
      >
      <li class="menu-title text-xs">Metro Manila area</li>
      <li v-for="city in metroCities" :key="city">
        <button
          type="button"
          :class="{ 'menu-active': store.state.selectedCity === city }"
          @click="handleCitySelect(city)"
        >
          {{ city }}
        </button>
      </li>
      </ul>
    </Transition>
  </div>
</template>