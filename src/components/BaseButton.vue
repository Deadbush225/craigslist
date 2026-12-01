<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

const props = withDefaults(
  defineProps<{
    to?: RouteLocationRaw
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle'
    size?: 'xs' | 'sm' | 'md' | 'lg'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
    block?: boolean
  }>(),
  {
    to: undefined,
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
    block: false,
  },
)

const classes = computed(() => {
  const variantMap: Record<NonNullable<typeof props.variant>, string> = {
    primary: 'btn-primary',
    secondary: 'btn-outline',
    ghost: 'btn-ghost',
    danger: 'btn-error text-error-content',
    subtle: 'btn-soft',
  }

  return [
    'btn motion-press transition-transform duration-150 hover:-translate-y-px',
    variantMap[props.variant],
    props.size === 'md' ? '' : `btn-${props.size}`,
    props.block ? 'btn-block' : '',
    props.disabled && props.to ? 'btn-disabled pointer-events-none' : '',
  ]
    .filter(Boolean)
    .join(' ')
})
</script>

<template>
  <RouterLink v-if="to" :to="to" :class="classes" :aria-disabled="disabled || undefined">
    <span v-if="loading" class="loading loading-spinner loading-xs" aria-hidden="true"></span>
    <slot />
  </RouterLink>
  <button v-else :type="type" :class="classes" :disabled="disabled || loading">
    <span v-if="loading" class="loading loading-spinner loading-xs" aria-hidden="true"></span>
    <slot />
  </button>
</template>