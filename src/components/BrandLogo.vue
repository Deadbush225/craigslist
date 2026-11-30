<script setup lang="ts">
import Logo from '../assets/logo.png'

withDefaults(
  defineProps<{
    inverted?: boolean
    subtitle?: string
  }>(),
  {
    inverted: false,
    subtitle: '',
  },
)
</script>

<template>
  <div class="flex items-center gap-2.5 pl-4 transition-transform duration-200 hover:scale-[1.01]">
    <img
      :src="Logo"
      alt="Craigslist logo"
      class="h-9 w-auto shrink-0"
      :class="inverted ? 'brightness-0 invert' : ''"
    />
    <div class="leading-tight">
      <span
        class="block text-lg font-extrabold tracking-tight"
        :class="inverted ? 'text-neutral-content' : 'text-[#6b2b84]'"
      >
        Craigslist
      </span>
      <span
        v-if="subtitle"
        class="block text-[11px] font-medium"
        :class="inverted ? 'text-neutral-content/70' : 'text-base-content/60'"
      >
        {{ subtitle }}
      </span>
    </div>
  </div>
</template>