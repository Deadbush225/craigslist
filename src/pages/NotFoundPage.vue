<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { categories } from '../data/mockData'

const router = useRouter()
const recoveryQuery = ref('')

function handleSearch() {
  const q = recoveryQuery.value.trim()
  router.push({
    path: '/services',
    query: q ? { q } : undefined,
  })
}
</script>

<template>
  <section v-reveal class="page-container items-center text-center py-12 max-w-2xl">
    <div class="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
      <span class="material-symbols-outlined text-4xl">travel_explore</span>
    </div>

    <div class="space-y-2">
      <span class="badge badge-ghost font-semibold">Error 404</span>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">We couldn't find that page</h1>
      <p class="text-sm sm:text-base text-base-content/70">
        The link may be outdated or the listing may have been removed. Try searching below or jump
        straight into a category.
      </p>
    </div>

    <form class="join w-full max-w-md pt-2" @submit.prevent="handleSearch">
      <input
        v-model="recoveryQuery"
        type="search"
        class="input input-bordered join-item flex-1 bg-base-100"
        placeholder="Search listings in Metro Manila..."
        aria-label="Search listings"
      />
      <button type="submit" class="btn btn-primary join-item">Search</button>
    </form>

    <div class="flex flex-wrap justify-center gap-2 pt-2">
      <RouterLink
        v-for="cat in categories"
        :key="cat.name"
        :to="{ path: '/services', query: { category: cat.name } }"
        class="btn btn-xs btn-outline border-base-300 bg-base-100 rounded-full gap-1"
      >
        <span class="material-symbols-outlined text-[15px]">{{ cat.icon }}</span>
        {{ cat.name }}
      </RouterLink>
    </div>

    <div class="flex flex-wrap justify-center gap-2 pt-4">
      <RouterLink to="/" class="btn btn-primary btn-sm">Back to Home</RouterLink>
      <RouterLink to="/services" class="btn btn-outline btn-sm">Browse All Listings</RouterLink>
      <RouterLink to="/help" class="btn btn-ghost btn-sm">Help & Safety</RouterLink>
    </div>
  </section>
</template>