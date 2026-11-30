<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string
    title: string
    description: string
    actionLabel?: string
  }>(),
  {
    icon: 'search_off',
    actionLabel: '',
  },
)

defineEmits<{
  action: []
}>()
</script>

<template>
  <div
    class="card border border-dashed border-base-300 bg-base-100 p-10 text-center items-center gap-3"
    v-reveal
  >
    <div class="grid h-14 w-14 place-items-center rounded-full bg-base-200 text-base-content/50 animate-[motion-enter_360ms_var(--ease-out-expo)_both]">
      <span class="material-symbols-outlined text-3xl">{{ icon }}</span>
    </div>
    <h3 class="text-lg font-bold">{{ title }}</h3>
    <p class="max-w-md text-sm text-base-content/70">{{ description }}</p>
    <div class="flex flex-wrap justify-center gap-2 pt-2">
      <button v-if="actionLabel" type="button" class="btn btn-primary btn-sm" @click="$emit('action')">
        {{ actionLabel }}
      </button>
      <slot />
    </div>
  </div>
</template>