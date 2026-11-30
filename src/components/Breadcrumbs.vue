<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import BaseTooltip from './BaseTooltip.vue'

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
    class="breadcrumbs min-w-0 whitespace-nowrap text-sm text-base-content/70 py-0"
    :aria-hidden="items.length === 0"
    aria-label="Breadcrumb"
  >
    <TransitionGroup name="crumb-item" tag="ul" class="min-w-0">
      <li
        v-for="(item, index) in items"
        :key="index"
        class="min-w-0 overflow-hidden"
        :class="index === items.length - 1 ? 'shrink' : 'shrink-0'"
      >
        <Transition name="crumb-scroll" mode="out-in">
          <span
            :key="item.label"
            class="block min-w-0 truncate"
            :class="
              index === items.length - 1
                ? 'max-w-44 sm:max-w-64 md:max-w-80 lg:max-w-96'
                : 'max-w-28 sm:max-w-40'
            "
          >
            <BaseTooltip
              :text="item.label.length > 24 ? item.label : ''"
              position="bottom"
              wrapper-class="block min-w-0 truncate"
            >
              <RouterLink
                v-if="item.to && index < items.length - 1"
                :to="item.to"
                class="block truncate hover:text-primary hover:underline transition-colors duration-150"
              >
                {{ item.label }}
              </RouterLink>
              <span v-else class="block truncate font-semibold text-base-content">
                {{ item.label }}
              </span>
            </BaseTooltip>
          </span>
        </Transition>
      </li>
    </TransitionGroup>
  </nav>
</template>

<style scoped>
.crumb-item-enter-active {
  transition:
    opacity 180ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)),
    transform 180ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1));
}

.crumb-item-leave-active {
  transition:
    opacity 120ms ease-out,
    transform 120ms ease-out;
}

.crumb-item-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.crumb-item-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.crumb-scroll-enter-active {
  transition:
    opacity 160ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)),
    transform 160ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1));
}

.crumb-scroll-leave-active {
  transition:
    opacity 110ms ease-out,
    transform 110ms ease-out;
}

.crumb-scroll-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.crumb-scroll-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .crumb-item-enter-active,
  .crumb-item-leave-active,
  .crumb-scroll-enter-active,
  .crumb-scroll-leave-active {
    transition: none;
  }
}
</style>