<script lang="ts">
import { ref } from 'vue'

const SESSION_KEY = 'safety-warnings-hidden'

function readSessionHidden(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

const warningsHidden = ref(readSessionHidden())
</script>

<script setup lang="ts">
import BaseTooltip from './BaseTooltip.vue'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()

withDefaults(
  defineProps<{
    compact?: boolean
    title?: string
    message?: string
  }>(),
  {
    compact: false,
    title: 'Stay safe when dealing locally',
    message:
      'Never wire money, send GCash/Maya deposits before seeing the item or verifying credentials, or share one-time passwords. Meet in well-lit public places.',
  },
)

function hideWarningsForSession() {
  warningsHidden.value = true
  try {
    sessionStorage.setItem(SESSION_KEY, 'true')
  } catch {
    // Ignore storage errors in restricted environments
  }
  store.showToast({ message: 'Safety warnings hidden for this session', type: 'info' })
}
</script>

<template>
  <Transition name="collapse-panel">
    <div
      v-if="!warningsHidden"
      class="motion-collapse"
    >
      <div
        role="alert"
        class="alert flex items-start text-left border border-warning/40 bg-warning/10 text-base-content"
        :class="compact ? 'gap-2.5 py-2.5 px-3 text-xs' : 'gap-3.5 p-4 text-sm'"
      >
    <span
      class="material-symbols-outlined text-warning shrink-0 mt-0.5"
      :class="compact ? 'text-[18px]' : 'text-[22px]'"
    >
      shield
    </span>

    <div class="flex-1 min-w-0">
      <p class="font-bold leading-snug">{{ title }}</p>
      <p class="text-base-content/80 mt-0.5 leading-relaxed">{{ message }}</p>

      <div
        class="flex flex-wrap items-center gap-2"
        :class="compact ? 'mt-2' : 'mt-3'"
      >
        <RouterLink
          to="/help#scam-prevention"
          class="btn btn-xs bg-warning/20 hover:bg-warning/30 border-warning/35 text-base-content font-semibold"
        >
          Safety tips
        </RouterLink>
        <BaseTooltip text="Hides safety notices until this tab is closed" position="bottom">
          <button
            type="button"
            class="btn btn-ghost btn-xs text-base-content/65 hover:text-base-content gap-1"
            @click="hideWarningsForSession"
          >
            <span class="material-symbols-outlined text-[14px]">visibility_off</span>
            {{ compact ? 'Hide for this session' : 'Hide all warnings for this session' }}
          </button>
        </BaseTooltip>
      </div>
    </div>
      </div>
    </div>
  </Transition>
</template>