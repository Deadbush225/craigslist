<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseTooltip from '../components/BaseTooltip.vue'
import PeaceSignLogo from '../assets/logo.png'
import { useRouter } from 'vue-router'
import ListingCard from '../components/ListingCard.vue'
import { categories } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import type { CategoryName } from '../types/models'
import CityDropdown from '../components/CityDropdown.vue'

const router = useRouter()
const store = useAppStore()
const homeSearch = ref('')
const hoveredWatermark = ref<string | null>(null)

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

function handleHeroPointerMove(event: PointerEvent) {
  if (
    event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    hoveredWatermark.value = null
    return
  }

  const hero = event.currentTarget
  if (!(hero instanceof HTMLElement)) return

  const target = event.target
  if (target instanceof HTMLElement && target.closest('a, button, input, select, textarea')) {
    hoveredWatermark.value = null
    return
  }

  const logos = Array.from(hero.querySelectorAll<HTMLElement>('[data-watermark]'))
  for (let index = logos.length - 1; index >= 0; index -= 1) {
    const logo = logos[index]
    const bounds = logo.getBoundingClientRect()
    if (
      event.clientX >= bounds.left &&
      event.clientX <= bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY <= bounds.bottom
    ) {
      hoveredWatermark.value = logo.dataset.watermark ?? null
      return
    }
  }

  hoveredWatermark.value = null
}

function resetHoveredWatermark() {
  hoveredWatermark.value = null
}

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
</script>

<template>
  <div class="p-8 space-y-12 sm:space-y-14">
    <!-- Hero Directory Search (Expanded Primary Focus) -->
    <section
      class="card relative z-20 overflow-hidden rounded-3xl border border-base-300/90 bg-linear-to-br from-base-100 via-secondary/5 to-primary/10 shadow-sm h-[calc(100dvh-8rem)]"
      @pointermove="handleHeroPointerMove"
      @pointerleave="resetHoveredWatermark"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute right-6 top-2 z-0 hidden h-[220px] w-[220px] select-none md:block"
      >
        <img
          :src="PeaceSignLogo"
          alt=""
          data-watermark="main"
          class="pointer-events-none absolute inset-0 h-full w-full select-none opacity-[0.05] transition-transform duration-200 ease-out motion-reduce:transition-none"
          :style="{
            transform:
              hoveredWatermark === 'main'
                ? 'translate(3px, 3px) rotate(18deg)'
                : 'rotate(15deg)',
          }"
        />
        <img
          :src="PeaceSignLogo"
          alt=""
          data-watermark="top-left"
          class="pointer-events-none absolute -left-12 top-6 w-11 select-none opacity-[0.04] transition-transform duration-200 ease-out motion-reduce:transition-none"
          :style="{
            transform:
              hoveredWatermark === 'top-left'
                ? 'translate(-3px, -3px) rotate(-13deg)'
                : 'rotate(-10deg)',
          }"
        />
        <img
          :src="PeaceSignLogo"
          alt=""
          data-watermark="top-right"
          class="pointer-events-none absolute -right-12 top-6 w-12 select-none opacity-[0.04] transition-transform duration-200 ease-out motion-reduce:transition-none"
          :style="{
            transform:
              hoveredWatermark === 'top-right'
                ? 'translate(3px, -3px) rotate(15deg)'
                : 'rotate(12deg)',
          }"
        />
        <img
          :src="PeaceSignLogo"
          alt=""
          data-watermark="bottom-left"
          class="pointer-events-none absolute bottom-6 -left-12 w-10 select-none opacity-[0.04] transition-transform duration-200 ease-out motion-reduce:transition-none"
          :style="{
            transform:
              hoveredWatermark === 'bottom-left'
                ? 'translate(-3px, 3px) rotate(-18deg)'
                : 'rotate(-15deg)',
          }"
        />
      </div>
      <div class="card-body relative z-10 justify-center gap-7 p-7 sm:p-11 lg:p-14 min-h-88 sm:min-h-104">
        <div class="flex flex-wrap items-center justify-between gap-3 motion-stagger">
          <span class="badge badge-primary badge-soft font-semibold gap-1.5 py-3.5 px-3.5 text-xs sm:text-sm">
            <span class="material-symbols-outlined text-[16px] material-symbols-filled">verified</span>
            {{ store.activeListings.value.length }} active verified listings in Metro Manila
          </span>

          <RouterLink
            to="/help"
            class="btn btn-sm rounded-full bg-base-100 text-base-content border border-base-300 shadow-xs hover:border-primary hover:bg-primary/10 hover:text-primary gap-2 px-4 transition"
          >
            <span class="material-symbols-outlined text-[18px] text-primary material-symbols-filled">
              verified_user
            </span>
            <span class="font-semibold">Safe local trading guide</span>
            <span class="material-symbols-outlined text-[16px] opacity-65">arrow_forward</span>
          </RouterLink>
        </div>

        <div class="relative z-10 max-w-3xl space-y-3.5 motion-stagger">
          <h1 class="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.08]">
            Find trusted local pros, homes, and neighborhood deals.
          </h1>
          <p class="text-base sm:text-lg text-base-content/80 leading-relaxed max-w-2xl">
            Browse verified credentials, upfront Philippine Peso pricing, and direct chat—without the clutter.
          </p>
        </div>

        <form
          class="flex flex-col md:flex-row items-stretch gap-3 pt-1 motion-stagger"
          @submit.prevent="searchListings"
        >
          <div class="rounded-field border border-base-300 bg-base-100 shadow-xs md:w-60 flex items-center">
            <CityDropdown align="start" size="lg" full-width aria-label="Filter by city" />
            </div>

          <div class="input input-bordered input-lg flex flex-1 items-center gap-2.5 bg-base-100 shadow-xs">
            <span class="material-symbols-outlined text-base-content/50 text-[20px]">search</span>
            <input
              v-model="homeSearch"
              type="search"
              class="grow text-sm sm:text-base"
              placeholder="Search electricians, studio apartments, furniture, cargo bikes..."
              aria-label="Search listings"
              data-shortcut-search
            />
            <BaseTooltip v-if="homeSearch" text="Clear search" shortcut="Esc" position="bottom">
              <button
                type="button"
                class="btn btn-ghost btn-xs btn-circle"
                aria-label="Clear search"
                @click="homeSearch = ''"
              >
                <span class="material-symbols-outlined text-[16px]">close</span>
              </button>
            </BaseTooltip>
          </div>

          <button type="submit" class="btn btn-primary btn-lg px-8 shadow-sm">
            Find Listings
          </button>
        </form>

        <!-- Popular Queries (H6 Recognition) -->
        <div class="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span class="font-semibold text-base-content/80 mr-1">Popular:</span>
          <button
            v-for="item in popularQueries"
            :key="item.label"
            type="button"
            class="btn btn-xs btn-ghost border border-base-300 bg-base-100/85 hover:border-primary/40 hover:bg-base-100 rounded-full font-medium px-3 text-base-content/80"
            @click="runPopularQuery(item)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- Categories Grid with Bigger Cards & Live Counts (H1 / H6) -->
    <section class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="space-y-1.5">
          <h2 class="text-2xl sm:text-3xl font-bold tracking-tight">Explore by Category</h2>
          <p class="text-sm sm:text-base text-base-content/80">
            Jump directly into a section with clear subcategories.
          </p>
        </div>
        <RouterLink to="/services" class="btn btn-ghost btn-sm gap-1">
          View all
          <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
        </RouterLink>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <RouterLink
          v-for="(category, index) in categories"
          :key="category.name"
          v-reveal="{ delay: index * 45 }"
          :to="{
            path: '/services',
            query: { category: category.name },
          }"
          class="group card bg-base-100 border border-base-300/80 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
        >
          <div class="card-body flex-row items-start gap-4 p-5 sm:p-6">
            <div
              class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-content"
            >
              <span class="material-symbols-outlined text-[28px]">{{ category.icon }}</span>
            </div>

            <div class="min-w-0 flex-1 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <strong class="text-lg font-bold tracking-tight truncate group-hover:text-primary transition">
                  {{ category.name }}
                </strong>
                <span class="badge badge-ghost badge-sm font-semibold shrink-0">
                  {{ categoryCounts[category.name] ?? 0 }}
                </span>
              </div>
              <p class="text-sm text-base-content/80 line-clamp-2 leading-relaxed">
                {{ category.description }}
              </p>
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- Recently Viewed (H6: Recognition rather than recall) -->
    <section v-if="store.recentlyViewedListings.value.length > 0" class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="space-y-1.5">
          <h2 class="text-2xl font-bold tracking-tight">Pick up where you left off</h2>
          <p class="text-sm text-base-content/80">Listings you recently viewed.</p>
        </div>
        <RouterLink to="/dashboard" class="btn btn-ghost btn-sm">
          Saved ({{ store.savedListings.value.length }})
        </RouterLink>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <RouterLink
          v-for="item in store.recentlyViewedListings.value.slice(0, 4)"
          :key="item.id"
          :to="{ name: 'listing-details', params: { id: String(item.id) } }"
          class="card bg-base-100 border border-base-300/80 shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition"
        >
          <figure class="h-36 bg-base-200">
            <img :src="item.image" :alt="item.title" class="h-full w-full object-cover" loading="lazy" />
          </figure>
          <div class="card-body p-4 gap-1.5">
            <span class="text-[11px] font-semibold uppercase tracking-wide text-base-content/80">
              {{ item.category }} · {{ item.location }}
            </span>
            <h3 class="font-bold text-sm line-clamp-1">{{ item.title }}</h3>
            <span class="text-sm font-extrabold text-primary">{{ item.price }}</span>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- Featured / Top Listings -->
    <section class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="space-y-1.5">
          <h2 class="text-2xl sm:text-3xl font-bold tracking-tight">
            {{
              store.state.selectedCity === 'All Metro Manila'
                ? 'Top listings across Metro Manila'
                : `Listings near ${store.state.selectedCity}`
            }}
          </h2>
          <p v-if="isShowingFallbackCity" class="text-sm text-warning font-medium">
            No exact matches in {{ store.state.selectedCity }} yet — showing nearby Metro Manila listings.
          </p>
          <p v-else class="text-sm sm:text-base text-base-content/80">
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

      <div v-reveal class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <ListingCard
          v-for="(listing, index) in featuredListings"
          :key="listing.id"
          :listing="listing"
          v-reveal="{ delay: index * 45 }"
        />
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
  color: #364153;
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
  color: #364153;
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
  color: #364153;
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
  color: #364153;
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
