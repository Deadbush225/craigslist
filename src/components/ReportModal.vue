<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAppStore } from '../stores/useAppStore'

const props = defineProps<{
  open: boolean
  targetType: 'listing' | 'conversation' | 'provider'
  targetId: number
  targetTitle: string
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useAppStore()
const rendered = ref(props.open)

watch(
  () => props.open,
  (open) => {
    if (open) rendered.value = true
  },
)

function finishClose() {
  rendered.value = false
}

const reasons = [
  'Suspected scam or advance-fee request',
  'Misleading price or fake photos',
  'Prohibited item or illegal service',
  'Spam or duplicate posting',
  'Harassment or unsafe behavior',
]

const selectedReason = ref(reasons[0]!)
const details = ref('')
const error = ref('')

function handleEscape() {
  if (props.open) emit('close')
}

onMounted(() => window.addEventListener('app:escape', handleEscape))
onBeforeUnmount(() => window.removeEventListener('app:escape', handleEscape))

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      selectedReason.value = reasons[0]!
      details.value = ''
      error.value = ''
    }
  },
)

function handleSubmit() {
  if (!selectedReason.value) {
    error.value = 'Please choose a reason for reporting.'
    return
  }

  store.submitReport({
    targetType: props.targetType,
    targetId: props.targetId,
    targetTitle: props.targetTitle,
    reason: selectedReason.value,
    details: details.value.trim(),
  })
  emit('close')
}
</script>

<template>
  <dialog class="modal" :class="{ 'modal-open': rendered }" :open="rendered" aria-modal="true">
    <Transition name="fade-scale" @after-leave="finishClose">
    <div v-if="open" class="modal-box max-w-lg space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-lg font-bold">Report {{ targetType }}</h3>
          <p class="text-xs text-base-content/65">Flagging: {{ targetTitle }}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-xs btn-circle" aria-label="Close" @click="emit('close')">
          <span class="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <fieldset class="fieldset">
          <legend class="fieldset-legend text-sm font-semibold">Why are you reporting this?</legend>
          <div class="grid gap-2">
            <label
              v-for="reason in reasons"
              :key="reason"
              class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-base-300 px-3 py-2 hover:bg-base-200/60"
            >
              <input
                v-model="selectedReason"
                type="radio"
                name="report-reason"
                class="radio radio-primary radio-sm"
                :value="reason"
              />
              <span class="text-sm">{{ reason }}</span>
            </label>
          </div>
        </fieldset>

        <fieldset class="fieldset">
          <legend class="fieldset-legend text-sm font-semibold">Additional details (optional)</legend>
          <textarea
            v-model="details"
            rows="3"
            class="textarea textarea-bordered w-full"
            placeholder="Share helpful details such as suspicious payment requests or inaccurate info..."
          ></textarea>
        </fieldset>

        <p v-if="error" class="text-xs text-error">{{ error }}</p>

        <div class="modal-action mt-2">
          <button type="button" class="btn btn-ghost btn-sm" @click="emit('close')">Cancel</button>
          <button type="submit" class="btn btn-error btn-sm text-error-content">Submit Report</button>
        </div>
      </form>
    </div>
    </Transition>

    <form v-if="rendered" method="dialog" class="modal-backdrop">
      <button type="button" @click="emit('close')">close</button>
    </form>
  </dialog>
</template>