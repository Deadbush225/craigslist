<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()
const rendered = ref(store.confirmState.open)

watch(
  () => store.confirmState.open,
  (open) => {
    if (open) rendered.value = true
  },
)

function finishClose() {
  rendered.value = false
}

const confirmBtnClass = computed(() => {
  switch (store.confirmState.options.tone) {
    case 'danger':
      return 'btn-error text-error-content'
    case 'warning':
      return 'btn-warning text-warning-content'
    default:
      return 'btn-primary'
  }
})
</script>

<template>
  <dialog
    class="modal"
    :class="{ 'modal-open': rendered }"
    :open="rendered"
    aria-modal="true"
  >
    <Transition name="fade-scale" @after-leave="finishClose">
    <div v-if="store.confirmState.open" class="modal-box max-w-md space-y-4">
      <div class="flex items-start gap-3">
        <span
          class="material-symbols-outlined text-2xl mt-0.5"
          :class="
            store.confirmState.options.tone === 'danger'
              ? 'text-error'
              : store.confirmState.options.tone === 'warning'
                ? 'text-warning'
                : 'text-primary'
          "
        >
          {{
            store.confirmState.options.tone === 'danger'
              ? 'delete_forever'
              : store.confirmState.options.tone === 'warning'
                ? 'warning'
                : 'help'
          }}
        </span>
        <div class="space-y-1">
          <h3 class="text-lg font-bold">{{ store.confirmState.options.title }}</h3>
          <p class="text-sm text-base-content/75">{{ store.confirmState.options.message }}</p>
        </div>
      </div>

      <div class="modal-action mt-2">
        <button type="button" class="btn btn-ghost btn-sm" @click="store.resolveConfirm(false)">
          {{ store.confirmState.options.cancelText ?? 'Cancel' }}
        </button>
        <button type="button" class="btn btn-sm" :class="confirmBtnClass" @click="store.resolveConfirm(true)">
          {{ store.confirmState.options.confirmText ?? 'Confirm' }}
        </button>
      </div>
    </div>
    </Transition>

    <form v-if="rendered" method="dialog" class="modal-backdrop">
      <button type="button" @click="store.resolveConfirm(false)">close</button>
    </form>
  </dialog>
</template>