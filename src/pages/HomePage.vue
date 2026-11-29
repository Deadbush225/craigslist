<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ListingCard from '../components/ListingCard.vue'
import SafetyNotice from '../components/SafetyNotice.vue'
import { categories, metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import type { CategoryName, SavedFilterPreset } from '../types/models'

const router = useRouter()
const store = useAppStore()
const homeSearch = ref('')

const popularQueries: Array<{
  label: string
  query: string
  category: CategoryName
  subcategory: string
}> = [
  { label: 'Plumbing', query: 'Plumbing', category: 'Services', subcategory: 'Plumbing' },
  { label: 'Moving Help', query: 'Moving', category: 'Gigs', subcategory: 'Labor' },
  { label: 'Cargo Bikes', query: 'Cargo Bike', category: 'For Sale', subcategory: 'Cargo Bikes' },
  { label: '1-Bedroom Apts', query: '1-bedroom', category: 'Housing', subcategory: 'Apartments' },
  { label: 'Mid-Century Modern', query: 'Mid-century', category: 'For Sale', subcategory: 'Furniture' },
]

const categoryCounts = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = {}
  for (const item of store.activeListings.value) {
    counts[item.category] = (counts[item.category] ?? 0) + 1
  }
  return counts
})

const locationFilteredListings = computed(() => {
  const city = store.state.selectedCity
  if (city === 'All Metro Manila') return store.activeListings.value
  const exact = store.activeListings.value.filter(
    (item) => item.location.toLowerCase() === city.toLowerCase() || item.location === 'Metro Manila',
  )
  return exact.length > 0 ? exact : store.activeListings.value
})

const featuredListings = computed(() => locationFilteredListings.value.slice(0, 9))

const isShowingFallbackCity = computed(() => {
  const city = store.state.selectedCity
  if (city === 'All Metro Manila') return false
  return !store.activeListings.value.some(
    (item) => item.location.toLowerCase() === city.toLowerCase(),
  )
})

function searchListings() {
  const q = homeSearch.value.trim()
  if (q) store.addRecentSearch(q)
  router.push({
    path: '/services',
    query: {
      ...(q ? { q } : {}),
      ...(store.state.selectedCity !== 'All Metro Manila'
        ? { location: store.state.selectedCity }
        : {}),
    },
  })
}

function runPopularQuery(item: (typeof popularQueries)[number]) {
  store.addRecentSearch(item.query)
  router.push({
    path: '/services',
    query: {
      category: item.category,
      subcategory: item.subcategory,
      q: item.query,
    },
  })
}

function applyPreset(preset: SavedFilterPreset) {
  router.push({
    path: '/services',
    query: {
      ...(preset.category !== 'All' ? { category: preset.category } : {}),
      ...(preset.location !== 'All Metro Manila' ? { location: preset.location } : {}),
      ...(preset.maxPrice !== null ? { maxPrice: String(preset.maxPrice) } : {}),
      ...(preset.freeQuoteOnly ? { freeQuote: 'true' } : {}),
      ...(preset.verifiedOnly ? { verified: 'true' } : {}),
    },
  })
}
</script>

<template>
  <div class="page-container">
    <!-- Hero Directory Search -->
    <section
      class="card border border-base-300 bg-linear-to-br from-base-100 via-primary/5 to-secondary/10 shadow-sm"
    >
      <div class="card-body gap-5 p-6 sm:p-9">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="badge badge-primary badge-soft font-semibold gap-1.5 py-3 px-3">
            <span class="material-symbols-outlined text-[16px] material-symbols-filled">verified</span>
            {{ store.activeListings.value.length }} active verified listings in Metro Manila
          </span>
          <RouterLink to="/help" class="link link-hover text-xs font-semibold text-base-content/70 inline-flex items-center gap-1">
            <span class="material-symbols-outlined text-[16px] text-primary">shield</span>
            Safe local trading guide
          </RouterLink>
        </div>

        <div class="max-w-3xl space-y-2">
          <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Find trusted local pros, homes, and neighborhood deals.
          </h1>
          <p class="text-base text-base-content/70">
            Browse verified credentials, upfront Philippine Peso pricing, and direct chat—without the clutter.
          </p>
        </div>

        <form
          class="flex flex-col md:flex-row items-stretch gap-2.5 pt-1"
          @submit.prevent="searchListings"
        >
          <label class="input input-bordered flex items-center gap-2 md:w-56 bg-base-100">
            <span class="material-symbols-outlined text-primary text-[20px]">near_me</span>
            <select
              :value="store.state.selectedCity"
              class="w-full bg-transparent text-sm font-semibold focus:outline-none cursor-pointer"
              aria-label="Filter by city"
              @change="store.setSelectedCity(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="city in metroCities" :key="city" :value="city">
                {{ city }}
              </option>
            </select>
          </label>

          <label class="input input-bordered flex flex-1 items-center gap-2 bg-base-100">
            <span class="material-symbols-outlined text-base-content/50 text-[20px]">search</span>
            <input
              v-model="homeSearch"
              type="search"
              class="grow text-sm"
              placeholder="Search electricians, studio apartments, furniture, cargo bikes..."
              aria-label="Search listings"
            />
          </label>

          <button type="submit" class="btn btn-primary px-6">
            Find Listings
          </button>
        </form>

        <!-- Popular Queries & Saved Presets (H6 / H7) -->
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="font-semibold text-base-content/60">Popular:</span>
          <button
            v-for="item in popularQueries"
            :key="item.label"
            type="button"
            class="btn btn-xs btn-ghost border border-base-300 bg-base-100/80 rounded-full font-medium"
            @click="runPopularQuery(item)"
          >
            {{ item.label }}
          </button>

          <template v-if="store.state.savedFilterPresets.length > 0">
            <span class="mx-1 text-base-content/30">|</span>
            <span class="font-semibold text-base-content/60">Saved filters:</span>
            <button
              v-for="preset in store.state.savedFilterPresets.slice(0, 2)"
              :key="preset.id"
              type="button"
              class="btn btn-xs btn-primary btn-soft rounded-full gap-1"
              @click="applyPreset(preset)"
            >
              <span class="material-symbols-outlined text-[14px]">bookmark</span>
              {{ preset.label }}
            </button>
          </template>
        </div>
      </div>
    </section>

    <!-- Categories Grid with Live Counts (H1 / H6) -->
    <section class="space-y-4">
      <div class="flex items-end justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">Explore by Category</h2>
          <p class="text-sm text-base-content/65">Jump directly into a section with clear subcategories.</p>
        </div>
        <RouterLink to="/services" class="btn btn-ghost btn-sm gap-1">
          View all
          <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
        </RouterLink>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <RouterLink
          v-for="category in categories"
          :key="category.name"
          :to="{
            path: '/services',
            query:
              category.name === 'Services'
                ? { category: 'Services' }
                : { category: category.name },
          }"
          class="card bg-base-100 border border-base-300/80 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
        >
          <div class="card-body flex-row items-center gap-3.5 p-4">
            <div
              class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"
            >
              <span class="material-symbols-outlined text-2xl">{{ category.icon }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <strong class="text-base truncate">{{ category.name }}</strong>
                <span class="badge badge-ghost badge-sm font-semibold">
                  {{ categoryCounts[category.name] ?? 0 }}
                </span>
              </div>
              <p class="text-xs text-base-content/65 line-clamp-1 mt-0.5">
                {{ category.description }}
              </p>
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- Recently Viewed (H6: Recognition rather than recall) -->
    <section v-if="store.recentlyViewedListings.value.length > 0" class="space-y-4">
      <div class="flex items-end justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold tracking-tight">Pick up where you left off</h2>
          <p class="text-sm text-base-content/65">Listings you recently viewed.</p>
        </div>
        <RouterLink to="/dashboard" class="btn btn-ghost btn-sm">
          Saved ({{ store.savedListings.value.length }})
        </RouterLink>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <RouterLink
          v-for="item in store.recentlyViewedListings.value.slice(0, 4)"
          :key="item.id"
          :to="{ name: 'listing-details', params: { id: String(item.id) } }"
          class="card bg-base-100 border border-base-300/80 shadow-sm overflow-hidden hover:shadow-md transition"
        >
          <figure class="h-32 bg-base-200">
            <img :src="item.image" :alt="item.title" class="h-full w-full object-cover" loading="lazy" />
          </figure>
          <div class="card-body p-3.5 gap-1">
            <span class="text-[11px] font-semibold uppercase text-base-content/55">
              {{ item.category }} · {{ item.location }}
            </span>
            <h3 class="font-bold text-sm line-clamp-1">{{ item.title }}</h3>
            <span class="text-sm font-extrabold text-primary">{{ item.price }}</span>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- Safety Banner (H5 / H10) -->
    <SafetyNotice compact />

    <!-- Featured / Top Listings -->
    <section class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">
            {{
              store.state.selectedCity === 'All Metro Manila'
                ? 'Top listings across Metro Manila'
                : `Listings near ${store.state.selectedCity}`
            }}
          </h2>
          <p v-if="isShowingFallbackCity" class="text-sm text-warning font-medium mt-0.5">
            No exact matches in {{ store.state.selectedCity }} yet — showing nearby Metro Manila listings.
          </p>
          <p v-else class="text-sm text-base-content/65">
            Showing {{ featuredListings.length }} of {{ locationFilteredListings.length }} active posts.
          </p>
        </div>

        <RouterLink
          :to="{
            path: '/services',
            query:
              store.state.selectedCity !== 'All Metro Manila'
                ? { location: store.state.selectedCity }
                : undefined,
          }"
          class="btn btn-outline btn-sm gap-1"
        >
          Browse all {{ store.activeListings.value.length }} listings
          <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
        </RouterLink>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <ListingCard v-for="listing in featuredListings" :key="listing.id" :listing="listing" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-shell {
  padding-top: 28px;
}

.hero-directory {
  padding-top: 18px;
}

.directory-hero {
  padding: 26px 24px;
  background: linear-gradient(135deg, rgba(233, 228, 236, 0.94), rgba(195, 180, 238, 0.79))
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.hero-copy h1 {
  margin: 0;
  font-size: clamp(2.4rem, 4vw, 4.4rem);
  line-height: 1.05;
  letter-spacing: -0.06em;
}

.hero-copy p {
  max-width: 660px;
  margin: 0;
  color: var(--muted);
  font-size: 1.08rem;
  line-height: 1.8;
}

.search-panel {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 18px;
}

.search-panel__input,
.search-panel__location {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: rgba(255,255,255,0.75);
}

.search-panel__input {
  flex: 1 1 360px;
}

.search-panel__input input,
.search-panel__location input {
  border: 0;
  background: transparent;
  outline: none;
  width: 100%;
  color: var(--text);
}

.search-panel__location {
  min-width: 220px;
}

.search-panel__location small {
  display: block;
  color: var(--muted);
  font-size: 0.68rem;
  text-transform: uppercase;
}

.search-panel__location strong {
  font-size: 0.92rem;
}

.quick-query-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  color: var(--muted);
  font-size: 0.8rem;
}

.query-chip {
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.7);
  border-radius: 999px;
  padding: 7px 12px;
  color: var(--text);
}

.section-block {
  padding-top: 32px;
}

.section-block--alt {
  padding-top: 18px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 18px;
  margin-bottom: 18px;
}

.section-heading h2 {
  margin: 0;
  font-size: clamp(1.8rem, 2vw, 2.6rem);
  letter-spacing: -0.05em;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.category-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 12px;
}

.category-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 24px 18px;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(214, 220, 243, 0.9);
  border-radius: var(--radius-lg);
  box-shadow: 0 12px 24px rgba(20, 32, 60, 0.05);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.category-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 34px rgba(23, 34, 61, 0.08);
}

.category-title {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.category-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  font-size: 1.8rem;
  border-radius: 14px;
  background: linear-gradient(135deg, #e8ebff, #f2f3ff);
}

.category-card strong {
  font-size: 1.06rem;
}

.category-card small {
  color: var(--muted);
}

.listing-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 980px) {
  .category-grid,
  .listing-grid {
    grid-template-columns: 1fr;
  }
}
</style>
