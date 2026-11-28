<script setup lang="ts">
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
</script>

<template>
  <div
    role="alert"
    class="alert border border-warning/40 bg-warning/10 text-base-content"
    :class="compact ? 'py-2.5 px-3 text-xs' : 'p-4 text-sm'"
  >
    <span class="material-symbols-outlined text-warning shrink-0" :class="compact ? 'text-[18px]' : 'text-2xl'">
      shield
    </span>
    <div class="flex-1">
      <p class="font-bold leading-snug">{{ title }}</p>
      <p class="text-base-content/80 mt-0.5">{{ message }}</p>
    </div>
    <RouterLink to="/help#scam-prevention" class="btn btn-ghost btn-xs shrink-0">
      Safety tips
    </RouterLink>
  </div>
</template>