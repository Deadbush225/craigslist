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
    aria-label="Breadcrumb"
  >
    <TransitionGroup name="list-item" tag="ul">
      <li v-for="(item, index) in items" :key="`${item.label}-${index}`">
        <RouterLink
          v-if="item.to && index < items.length - 1"
          :to="item.to"
          class="hover:text-primary"
        >
          {{ item.label }}
        </RouterLink>
        <span v-else class="font-semibold text-base-content">{{ item.label }}</span>
      </li>
    </TransitionGroup>
  </nav>
</template>