<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

export type BreadcrumbItem = {
  label: string
  to?: RouteLocationRaw
}

defineProps<{
  items: BreadcrumbItem[]
}>()
</script>

<template>
  <nav
    class="breadcrumbs whitespace-nowrap text-sm text-base-content/70 py-0"
    :aria-hidden="items.length === 0"
    aria-label="Breadcrumb"
  >
    <TransitionGroup name="crumb-item" tag="ul">
      <li v-for="(item, index) in items" :key="index">
        <Transition name="crumb-swap" mode="out-in">
          <span :key="item.label" class="inline-flex items-center">
            <RouterLink
              v-if="item.to && index < items.length - 1"
              :to="item.to"
              class="hover:text-primary hover:underline transition-colors duration-150"
            >
              {{ item.label }}
            </RouterLink>
            <span v-else class="font-semibold text-base-content">
              {{ item.label }}
            </span>
          </span>
        </Transition>
      </li>
    </TransitionGroup>
  </nav>
</template>

<style scoped>
.crumb-item-enter-active {
  transition:
    opacity 160ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)),
    transform 160ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1));
}

.crumb-item-leave-active {
  transition: opacity 100ms ease-out;
}

.crumb-item-enter-from {
  opacity: 0;
  transform: translateX(-4px);
}

.crumb-item-leave-to {
  opacity: 0;
}

.crumb-swap-enter-active {
  transition:
    opacity 140ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)),
    transform 140ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1));
}

.crumb-swap-leave-active {
  transition: opacity 90ms ease-out;
}

.crumb-swap-enter-from {
  opacity: 0;
  transform: translateY(3px);
}

.crumb-swap-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .crumb-item-enter-active,
  .crumb-item-leave-active,
  .crumb-swap-enter-active,
  .crumb-swap-leave-active {
    transition: none;
  }
}
</style>