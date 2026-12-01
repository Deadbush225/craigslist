<script setup lang="ts">
import BaseTooltip from './BaseTooltip.vue'
import { useAppStore } from '../stores/useAppStore'
import type { ToastType } from '../types/models'

const store = useAppStore()

function alertClass(type: ToastType): string {
  switch (type) {
    case 'success':
      return 'alert-success'
    case 'warning':
      return 'alert-warning'
    case 'error':
      return 'alert-error'
    default:
      return 'alert-info'
  }
}

function iconName(type: ToastType): string {
  switch (type) {
    case 'success':
      return 'check_circle'
    case 'warning':
      return 'warning'
    case 'error':
      return 'error'
    default:
      return 'info'
  }
}

function triggerAction(id: number, fn?: () => void) {
  if (fn) fn()
  store.dismissToast(id)
}
</script>

<template>
  <div
    class="toast toast-end toast-bottom z-50 max-w-sm w-full px-4 sm:px-0 bottom-20 sm:bottom-6"
    role="status"
    aria-live="polite"
  >
    <TransitionGroup name="toast-list" tag="div" class="flex flex-col gap-2">
      <div
        v-for="toast in store.toasts.value"
        :key="toast.id"
        class="alert shadow-lg flex items-center gap-2 py-3"
        :class="alertClass(toast.type)"
      >
      <span class="material-symbols-outlined text-[20px] shrink-0">{{ iconName(toast.type) }}</span>
      <span class="text-sm font-medium flex-1">{{ toast.message }}</span>

      <button
        v-if="toast.actionLabel && toast.onAction"
        type="button"
        class="btn btn-xs btn-neutral"
        @click="triggerAction(toast.id, toast.onAction)"
      >
        {{ toast.actionLabel }}
      </button>

      <BaseTooltip text="Dismiss notification" position="left">
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-circle"
          aria-label="Dismiss notification"
          @click="store.dismissToast(toast.id)"
        >
          <span class="material-symbols-outlined text-[16px]">close</span>
        </button>
      </BaseTooltip>
      </div>
    </TransitionGroup>
  </div>
</template>