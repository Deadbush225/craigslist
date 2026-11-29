<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { BreadcrumbItem } from '../components/Breadcrumbs.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { categories, categorySubcategories, metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import type { CategoryName, SavedFilterPreset } from '../types/models'

type CategoryFilter = 'All Categories' | CategoryName
type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'rating'

const route = useRoute()
const router = useRouter()
const store = useAppStore()

const validCategories = new Set<string>(categories.map((c) => c.name))

function parseCategory(raw: unknown): CategoryFilter {
  return typeof raw === 'string' && validCategories.has(raw)
    ? (raw as CategoryName)
    : 'All Categories'
}

const selectedCategory = ref<CategoryFilter>(parseCategory(route.query.category))
const selectedSubcategory = ref(
  typeof route.query.subcategory === 'string' ? route.query.subcategory : 'All',
)
const selectedLocation = ref(
  typeof route.query.location === 'string' ? route.query.location : store.state.selectedCity,
)
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const freeQuoteOnly = ref(route.query.freeQuote === 'true')
const verifiedOnly = ref(route.query.verified === 'true')
const sortBy = ref<SortOption>(
  route.query.sort === 'price-asc' ||
    route.query.sort === 'price-desc' ||
    route.query.sort === 'rating'
    ? route.query.sort
    : 'newest',
)
const selectedCredentials = ref<string[]>([])
const mobileFiltersOpen = ref(false)
const presetLabelInput = ref('')
const showSavePresetInput = ref(false)
const activeView = ref<'browse' | 'inquiries'>(
  store.isAuthenticated.value && route.query.tab === 'inquiries' ? 'inquiries' : 'browse',
)
const inquiryConversations = computed(() =>
  store.myConversations.value.filter((conversation) => conversation.category === 'Services'),
)

const categoryNames: CategoryFilter[] = [
  'All Categories',
  ...categories.map((category) => category.name),
]

const availableSubcategories = computed(() =>
  selectedCategory.value === 'All Categories'
    ? []
    : ['All', ...(categorySubcategories[selectedCategory.value] ?? [])],
)

const categoryListings = computed(() =>
  selectedCategory.value === 'All Categories'
    ? store.activeListings.value
    : store.activeListings.value.filter((listing) => listing.category === selectedCategory.value),
)

const actualPriceBounds = computed(() => {
  const prices = categoryListings.value
    .map((listing) => listing.priceValue)
    .filter((price) => price > 0)

  if (prices.length === 0) return { min: 0, max: 100000 }
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
  }
})

const minimumPrice = ref(actualPriceBounds.value.min)
const maximumPrice = ref(
  typeof route.query.maxPrice === 'string' && !Number.isNaN(Number(route.query.maxPrice))
    ? Math.min(Number(route.query.maxPrice), actualPriceBounds.value.max)
    : actualPriceBounds.value.max,
)

const priceRangeStyle = computed(() => {
  const { min, max } = actualPriceBounds.value
  const span = max - min || 1
  const clamp = (v: number) => Math.min(100, Math.max(0, v))

  const start = clamp(((minimumPrice.value - min) / span) * 100)
  const end = clamp(((maximumPrice.value - min) / span) * 100)

  return {
    '--range-start': `${Math.min(start, end)}%`,
    '--range-end': `${Math.max(start, end)}%`,
  }
})

const minThumbInFront = computed(() => {
  const { min, max } = actualPriceBounds.value
  const span = max - min || 1
  return minimumPrice.value > max - span * 0.1
})

function handleMinPriceInput() {
  if (minimumPrice.value > maximumPrice.value) {
    minimumPrice.value = maximumPrice.value
  }
}

function handleMaxPriceInput() {
  if (maximumPrice.value < minimumPrice.value) {
    maximumPrice.value = minimumPrice.value
  }
}

const credentialOptions = computed(() => {
  const source = categoryListings.value.filter((listing) =>
    selectedSubcategory.value === 'All'
      ? true
      : listing.subcategory === selectedSubcategory.value,
  )
  return [...new Set(source.flatMap((listing) => listing.credentials))]
})

const filteredListings = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  const list = store.activeListings.value.filter((listing) => {
    const matchesCategory =
      selectedCategory.value === 'All Categories' || listing.category === selectedCategory.value
    const matchesSubcategory =
      selectedSubcategory.value === 'All' || listing.subcategory === selectedSubcategory.value
    const matchesLocation =
      selectedLocation.value === 'All Metro Manila' ||
      listing.location.toLowerCase() === selectedLocation.value.toLowerCase() ||
      listing.location === 'Metro Manila'
    const matchesSearch =
      !query ||
      listing.title.toLowerCase().includes(query) ||
      listing.description.toLowerCase().includes(query) ||
      listing.subcategory.toLowerCase().includes(query) ||
      listing.location.toLowerCase().includes(query)
    const matchesPrice =
      listing.priceValue === 0 ||
      (listing.priceValue >= minimumPrice.value && listing.priceValue <= maximumPrice.value)
    const matchesFreeQuote = !freeQuoteOnly.value || listing.freeQuote
    const matchesVerified = !verifiedOnly.value || listing.verified
    const matchesCredentials =
      selectedCredentials.value.length === 0 ||
      selectedCredentials.value.every((credential) => listing.credentials.includes(credential))

    return (
      matchesCategory &&
      matchesSubcategory &&
      matchesLocation &&
      matchesSearch &&
      matchesPrice &&
      matchesFreeQuote &&
      matchesVerified &&
      matchesCredentials
    )
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'price-asc') return a.priceValue - b.priceValue
    if (sortBy.value === 'price-desc') return b.priceValue - a.priceValue
    if (sortBy.value === 'rating') return b.rating - a.rating || b.reviews - a.reviews
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
})

const activeFilterChips = computed(() => {
  const chips: Array<{ key: string; label: string; clear: () => void }> = []

  if (selectedCategory.value !== 'All Categories') {
    chips.push({
      key: 'category',
      label: `Category: ${selectedCategory.value}`,
      clear: () => {
        selectedCategory.value = 'All Categories'
        selectedSubcategory.value = 'All'
        selectedCredentials.value = []
        syncBoundsToCategory()
        updateRoute()
      },
    })
  }
  if (selectedSubcategory.value !== 'All') {
    chips.push({
      key: 'subcategory',
      label: selectedSubcategory.value,
      clear: () => {
        selectedSubcategory.value = 'All'
        updateRoute()
      },
    })
  }
  if (selectedLocation.value !== 'All Metro Manila') {
    chips.push({
      key: 'location',
      label: `Area: ${selectedLocation.value}`,
      clear: () => {
        selectedLocation.value = 'All Metro Manila'
        updateRoute()
      },
    })
  }
  if (searchQuery.value.trim()) {
    chips.push({
      key: 'q',
      label: `"${searchQuery.value.trim()}"`,
      clear: () => {
        searchQuery.value = ''
        updateRoute()
      },
    })
  }
  if (
    minimumPrice.value > actualPriceBounds.value.min ||
    maximumPrice.value < actualPriceBounds.value.max
  ) {
    chips.push({
      key: 'price',
      label: `₱${minimumPrice.value.toLocaleString()} – ₱${maximumPrice.value.toLocaleString()}`,
      clear: () => {
        minimumPrice.value = actualPriceBounds.value.min
        maximumPrice.value = actualPriceBounds.value.max
        updateRoute()
      },
    })
  }
  if (freeQuoteOnly.value) {
    chips.push({
      key: 'freeQuote',
      label: 'Free quote',
      clear: () => {
        freeQuoteOnly.value = false
        updateRoute()
      },
    })
  }
  if (verifiedOnly.value) {
    chips.push({
      key: 'verified',
      label: 'Verified only',
      clear: () => {
        verifiedOnly.value = false
        updateRoute()
      },
    })
  }
  for (const cred of selectedCredentials.value) {
    chips.push({
      key: `cred-${cred}`,
      label: cred,
      clear: () => {
        selectedCredentials.value = selectedCredentials.value.filter((c) => c !== cred)
      },
    })
  }

  return chips
})

const breadcrumbItems = computed<BreadcrumbItem[]>(() => {
  const items: BreadcrumbItem[] = [
    { label: 'Home', to: '/' },
    { label: 'Browse', to: '/services' },
  ]
  if (selectedCategory.value !== 'All Categories') {
    items.push({
      label: selectedCategory.value,
      to: { path: '/services', query: { category: selectedCategory.value } },
    })
  }
  if (selectedSubcategory.value !== 'All') {
    items.push({ label: selectedSubcategory.value })
  }
  return items
})
usePageBreadcrumbs(breadcrumbItems)

function syncBoundsToCategory() {
  minimumPrice.value = actualPriceBounds.value.min
  maximumPrice.value = actualPriceBounds.value.max
}

function updateRoute() {
  const query: Record<string, string> = {}
  if (selectedCategory.value !== 'All Categories') query.category = selectedCategory.value
  if (selectedSubcategory.value !== 'All') query.subcategory = selectedSubcategory.value
  if (selectedLocation.value !== 'All Metro Manila') query.location = selectedLocation.value
  if (searchQuery.value.trim()) query.q = searchQuery.value.trim()
  if (freeQuoteOnly.value) query.freeQuote = 'true'
  if (verifiedOnly.value) query.verified = 'true'
  if (sortBy.value !== 'newest') query.sort = sortBy.value
  if (maximumPrice.value < actualPriceBounds.value.max) {
    query.maxPrice = String(maximumPrice.value)
  }

  router.replace({ query })
}

function handleCategoryChange() {
  selectedSubcategory.value = 'All'
  selectedCredentials.value = []
  syncBoundsToCategory()
  updateRoute()
}

function handleSearchSubmit() {
  if (searchQuery.value.trim()) {
    store.addRecentSearch(searchQuery.value.trim())
  }
  updateRoute()
}

function chooseSubcategory(subcategory: string) {
  selectedSubcategory.value = subcategory
  selectedCredentials.value = []
  updateRoute()
}

function applySavedPreset(preset: SavedFilterPreset) {
  selectedCategory.value = preset.category === 'All' ? 'All Categories' : preset.category
  selectedSubcategory.value = 'All'
  selectedLocation.value = preset.location
  freeQuoteOnly.value = preset.freeQuoteOnly
  verifiedOnly.value = preset.verifiedOnly
  selectedCredentials.value = []
  minimumPrice.value = actualPriceBounds.value.min
  maximumPrice.value =
    preset.maxPrice !== null
      ? Math.min(preset.maxPrice, actualPriceBounds.value.max)
      : actualPriceBounds.value.max
  updateRoute()
  store.showToast({ message: `Applied "${preset.label}"`, type: 'info' })
}

function handleSavePreset() {
  const label =
    presetLabelInput.value.trim() ||
    `${selectedCategory.value === 'All Categories' ? 'All' : selectedCategory.value} in ${selectedLocation.value}`

  store.saveFilterPreset({
    label,
    category: selectedCategory.value === 'All Categories' ? 'All' : selectedCategory.value,
    location: selectedLocation.value,
    maxPrice: maximumPrice.value < actualPriceBounds.value.max ? maximumPrice.value : null,
    freeQuoteOnly: freeQuoteOnly.value,
    verifiedOnly: verifiedOnly.value,
  })
  presetLabelInput.value = ''
  showSavePresetInput.value = false
}

function resetFilters() {
  selectedCategory.value = 'All Categories'
  selectedSubcategory.value = 'All'
  selectedLocation.value = 'All Metro Manila'
  searchQuery.value = ''
  freeQuoteOnly.value = false
  verifiedOnly.value = false
  sortBy.value = 'newest'
  selectedCredentials.value = []
  syncBoundsToCategory()
  updateRoute()
}

// Keep state in sync if navigated externally (e.g., top navbar search or category links)
watch(
  () => route.query,
  (query) => {
    const nextCat = parseCategory(query.category)
    const categoryChanged = nextCat !== selectedCategory.value
    selectedCategory.value = nextCat
    selectedSubcategory.value = typeof query.subcategory === 'string' ? query.subcategory : 'All'
    selectedLocation.value =
      typeof query.location === 'string' ? query.location : 'All Metro Manila'
    searchQuery.value = typeof query.q === 'string' ? query.q : ''
    freeQuoteOnly.value = query.freeQuote === 'true'
    verifiedOnly.value = query.verified === 'true'
    if (categoryChanged) {
      minimumPrice.value = actualPriceBounds.value.min
      maximumPrice.value = actualPriceBounds.value.max
    }
    if (typeof query.maxPrice === 'string' && !Number.isNaN(Number(query.maxPrice))) {
      maximumPrice.value = Math.min(Number(query.maxPrice), actualPriceBounds.value.max)
    }
  },
)

watch([selectedLocation, freeQuoteOnly, verifiedOnly, sortBy], updateRoute)

watch(
  () => route.query.tab,
  (tab) => {
    activeView.value =
      store.isAuthenticated.value && tab === 'inquiries' ? 'inquiries' : 'browse'
  },
)

function setActiveView(view: 'browse' | 'inquiries') {
  if (view === 'inquiries' && !store.isAuthenticated.value) return
  activeView.value = view
  router.replace({
    path: '/services',
    query: view === 'inquiries' ? { tab: 'inquiries' } : {},
  })
}
</script>

<template>
  <div class="page-container">
    <!-- Search & Category Bar -->
    <form
      class="card bg-base-100 border border-base-300 shadow-sm p-3 sm:p-4"
      @submit.prevent="handleSearchSubmit"
    >
      <div class="flex flex-col md:flex-row gap-2.5">
        <select
          v-model="selectedCategory"
          class="select select-bordered w-full md:w-48"
          aria-label="Select category"
          @change="handleCategoryChange"
        >
          <option v-for="category in categoryNames" :key="category" :value="category">
            {{ category }}
          </option>
        </select>

        <select
          v-model="selectedLocation"
          class="select select-bordered w-full md:w-44"
          aria-label="Select city"
        >
          <option v-for="city in metroCities" :key="city" :value="city">
            {{ city }}
          </option>
        </select>

        <label class="input input-bordered flex flex-1 items-center gap-2">
          <span class="material-symbols-outlined text-base-content/50">search</span>
          <input
            v-model="searchQuery"
            type="search"
            class="grow"
            placeholder="Search listings, subtypes, or locations..."
          />
        </label>

        <button type="submit" class="btn btn-primary">Search</button>
      </div>
    </form>

    <div
      v-if="store.isAuthenticated.value"
      class="flex items-center gap-2 border-b border-base-300"
      role="tablist"
      aria-label="Services views"
    >
      <button
        type="button"
        role="tab"
        :aria-selected="activeView === 'browse'"
        class="border-b-2 px-3 py-2.5 text-sm font-bold transition"
        :class="activeView === 'browse' ? 'border-primary text-primary' : 'border-transparent text-base-content/60'"
        @click="setActiveView('browse')"
      >
        Browse Listings
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeView === 'inquiries'"
        class="border-b-2 px-3 py-2.5 text-sm font-bold transition"
        :class="activeView === 'inquiries' ? 'border-primary text-primary' : 'border-transparent text-base-content/60'"
        @click="setActiveView('inquiries')"
      >
        My Inquiries
        <span v-if="inquiryConversations.length > 0" class="badge badge-primary badge-xs ml-1.5">
          {{ inquiryConversations.length }}
        </span>
      </button>
    </div>

    <section v-if="activeView === 'inquiries'" class="card bg-base-100 border border-base-300 shadow-sm">
      <div class="card-body p-5 sm:p-6 gap-4">
        <div>
          <h2 class="card-title">My service inquiries</h2>
          <p class="text-sm text-base-content/65">
            Continue conversations and keep track of provider replies.
          </p>
        </div>

        <div v-if="inquiryConversations.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <RouterLink
            v-for="conversation in inquiryConversations"
            :key="conversation.id"
            :to="{ path: '/messaging', query: { conversation: String(conversation.id) } }"
            class="card border border-base-300 bg-base-100 shadow-xs hover:border-primary/40 hover:shadow-sm transition"
          >
            <div class="card-body p-4 flex-row items-start gap-3">
              <div class="avatar">
                <div class="w-11 rounded-full">
                  <img :src="conversation.image" :alt="conversation.name" />
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <strong class="truncate">{{ conversation.name }}</strong>
                  <span class="text-xs text-base-content/55 shrink-0">{{ conversation.time }}</span>
                </div>
                <p class="mt-1 text-sm text-base-content/70 truncate">{{ conversation.preview }}</p>
                <span class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  Open conversation
                  <span class="material-symbols-outlined text-[15px]">arrow_forward</span>
                </span>
              </div>
            </div>
          </RouterLink>
        </div>

        <EmptyState
          v-else
          icon="chat_bubble_outline"
          title="No service inquiries yet"
          description="Open a verified provider profile or listing, then select “Message Provider Now” to start."
          action-label="Browse listings"
          @action="setActiveView('browse')"
        />
      </div>
    </section>

    <!-- Subcategory Filter Row -->
    <div v-if="activeView === 'browse' && availableSubcategories.length > 0" class="flex flex-wrap gap-2" aria-label="Subcategory filters">
      <button
        v-for="subcategory in availableSubcategories"
        :key="subcategory"
        type="button"
        class="btn btn-sm rounded-full"
        :class="selectedSubcategory === subcategory ? 'btn-primary' : 'btn-outline border-base-300 bg-base-100'"
        @click="chooseSubcategory(subcategory)"
      >
        {{ subcategory }}
      </button>
    </div>

    <!-- Saved Filter Presets Row (H7 Flexibility & Efficiency) -->
    <div
      v-if="activeView === 'browse' && store.state.savedFilterPresets.length > 0"
      class="flex flex-wrap items-center gap-2 text-xs"
    >
      <span class="font-semibold text-base-content/60 inline-flex items-center gap-1">
        <span class="material-symbols-outlined text-[15px]">bookmarks</span>
        Quick presets:
      </span>
      <div
        v-for="preset in store.state.savedFilterPresets"
        :key="preset.id"
        class="join"
      >
        <button
          type="button"
          class="btn btn-xs btn-soft btn-primary join-item"
          @click="applySavedPreset(preset)"
        >
          {{ preset.label }}
        </button>
        <button
          type="button"
          class="btn btn-xs btn-soft btn-primary join-item px-1.5"
          :aria-label="`Delete preset ${preset.label}`"
          @click="store.deleteFilterPreset(preset.id)"
        >
          <span class="material-symbols-outlined text-[14px]">close</span>
        </button>
      </div>
    </div>

    <!-- Mobile Filter Toggle -->
    <div v-if="activeView === 'browse'" class="flex items-center justify-between lg:hidden">
      <button
        type="button"
        class="btn btn-outline btn-sm gap-1.5"
        @click="mobileFiltersOpen = !mobileFiltersOpen"
      >
        <span class="material-symbols-outlined text-[18px]">tune</span>
        {{ mobileFiltersOpen ? 'Hide Filters' : 'Show Filters' }}
        <span v-if="activeFilterChips.length > 0" class="badge badge-primary badge-xs">
          {{ activeFilterChips.length }}
        </span>
      </button>

      <select v-model="sortBy" class="select select-bordered select-sm" aria-label="Sort results">
        <option value="newest">Sort: Newest</option>
        <option value="rating">Sort: Highest rated</option>
        <option value="price-asc">Sort: Price low to high</option>
        <option value="price-desc">Sort: Price high to low</option>
      </select>
    </div>

    <!-- Main Layout: Sidebar Filters + Results -->
    <div v-if="activeView === 'browse'" class="grid grid-cols-1 lg:grid-cols-[18.5rem_minmax(0,1fr)] gap-6">
      <aside
        class="card bg-base-100 border border-base-300 shadow-sm h-fit lg:sticky lg:top-20"
        :class="mobileFiltersOpen ? 'block' : 'hidden lg:block'"
      >
        <div class="card-body p-5 gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="card-title text-lg">Filters</h2>
            <button
              v-if="activeFilterChips.length > 0"
              type="button"
              class="btn btn-ghost btn-xs text-primary"
              @click="resetFilters"
            >
              Reset all
            </button>
          </div>

          <!-- Dual-Range Price Slider -->
          <fieldset class="fieldset">
            <legend class="fieldset-legend text-xs uppercase tracking-wide text-base-content/65">
              Price range (PHP)
            </legend>
            <div class="grid grid-cols-2 gap-2.5">
              <label class="form-control">
                <span class="label-text text-xs mb-1 block">Minimum</span>
                <input
                  v-model.number="minimumPrice"
                  type="number"
                  class="input input-bordered input-sm w-full"
                  :min="actualPriceBounds.min"
                  :max="maximumPrice"
                  @change="handleMinPriceInput"
                />
              </label>
              <label class="form-control">
                <span class="label-text text-xs mb-1 block">Maximum</span>
                <input
                  v-model.number="maximumPrice"
                  type="number"
                  class="input input-bordered input-sm w-full"
                  :min="minimumPrice"
                  :max="actualPriceBounds.max"
                  @change="handleMaxPriceInput"
                />
              </label>
            </div>

            <div
              class="dual-range"
              role="group"
              aria-label="Adjust minimum and maximum price"
              :style="priceRangeStyle"
            >
              <div class="dual-range__rail bg-base-content/15"></div>
              <div class="dual-range__track-wrap">
                <div class="dual-range__track bg-primary"></div>
              </div>
              <input
                v-model.number="minimumPrice"
                type="range"
                class="dual-range__input"
                :class="{ 'dual-range__input--front': minThumbInFront }"
                :min="actualPriceBounds.min"
                :max="actualPriceBounds.max"
                aria-label="Minimum price"
                @input="handleMinPriceInput"
              />
              <input
                v-model.number="maximumPrice"
                type="range"
                class="dual-range__input"
                :min="actualPriceBounds.min"
                :max="actualPriceBounds.max"
                aria-label="Maximum price"
                @input="handleMaxPriceInput"
              />
            </div>

            <div class="flex justify-between text-xs text-base-content/60">
              <span>₱{{ actualPriceBounds.min.toLocaleString() }}</span>
              <span>₱{{ actualPriceBounds.max.toLocaleString() }}</span>
            </div>
          </fieldset>

          <!-- Trust & Availability -->
          <fieldset class="fieldset">
            <legend class="fieldset-legend text-xs uppercase tracking-wide text-base-content/65">
              Trust & availability
            </legend>
            <label class="label cursor-pointer justify-start gap-3 py-1">
              <input
                v-model="verifiedOnly"
                type="checkbox"
                class="checkbox checkbox-primary checkbox-sm"
              />
              <span class="text-sm">Verified Providers Only</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3 py-1">
              <input
                v-model="freeQuoteOnly"
                type="checkbox"
                class="checkbox checkbox-primary checkbox-sm"
              />
              <span class="text-sm">Free quote available</span>
            </label>
          </fieldset>

          <!-- Credentials -->
          <fieldset v-if="credentialOptions.length > 0" class="fieldset">
            <legend class="fieldset-legend text-xs uppercase tracking-wide text-base-content/65">
              Credentials
            </legend>
            <div class="flex flex-col max-h-70 overflow-y-auto space-y-1 pr-1">
              <label
                v-for="credential in credentialOptions"
                :key="credential"
                class="label cursor-pointer justify-start gap-3 py-1"
              >
                <input
                  v-model="selectedCredentials"
                  type="checkbox"
                  class="checkbox checkbox-primary checkbox-sm"
                  :value="credential"
                />
                <span class="text-sm">{{ credential }}</span>
              </label>
            </div>
          </fieldset>

          <!-- Save Current Filter Preset (H7) -->
          <div class="border-t border-base-200 pt-3">
            <button
              v-if="!showSavePresetInput"
              type="button"
              class="btn btn-outline btn-xs w-full gap-1"
              @click="showSavePresetInput = true"
            >
              <span class="material-symbols-outlined text-[16px]">bookmark_add</span>
              Save current filter preset
            </button>
            <form v-else class="space-y-2" @submit.prevent="handleSavePreset">
              <input
                v-model="presetLabelInput"
                type="text"
                class="input input-bordered input-xs w-full"
                placeholder="Name this filter (e.g., Makati Repairs)"
              />
              <div class="flex gap-1.5">
                <button type="submit" class="btn btn-primary btn-xs flex-1">Save</button>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs"
                  @click="showSavePresetInput = false"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </aside>

      <!-- Results Column -->
      <div class="min-w-0 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-bold text-base">
              {{ filteredListings.length }}
              {{ filteredListings.length === 1 ? 'listing' : 'listings' }} found
            </p>
            <p class="text-xs text-base-content/60">
              Showing active posts in {{ selectedLocation }}
            </p>
          </div>

          <div class="hidden lg:flex items-center gap-2">
            <label for="desktop-sort" class="text-xs font-semibold text-base-content/65 text-nowrap">Sort by</label>
            <select
              id="desktop-sort"
              v-model="sortBy"
              class="select select-bordered select-sm"
            >
              <option value="newest">Newest first</option>
              <option value="rating">Highest rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <!-- Active Filter Chips (H1 Status + H3 Easy Undo/Clear) -->
        <div v-if="activeFilterChips.length > 0" class="flex flex-wrap items-center gap-2">
          <button
            v-for="chip in activeFilterChips"
            :key="chip.key"
            type="button"
            class="badge badge-outline gap-1.5 py-3 px-2.5 bg-base-100 hover:badge-error hover:text-error-content cursor-pointer transition"
            :aria-label="`Remove filter ${chip.label}`"
            @click="chip.clear"
          >
            <span>{{ chip.label }}</span>
            <span class="material-symbols-outlined text-[14px]">close</span>
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="resetFilters">
            Clear all
          </button>
        </div>

        <div v-if="filteredListings.length > 0" class="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <ListingCard v-for="listing in filteredListings" :key="listing.id" :listing="listing" />
        </div>

        <EmptyState
          v-else
          icon="search_off"
          title="No listings match these filters"
          description="Try widening your price range, switching location to All Metro Manila, or removing one of the active filter chips."
          action-label="Reset all filters"
          @action="resetFilters"
        >
          <RouterLink to="/new-listing" class="btn btn-outline btn-sm">Post a listing</RouterLink>
        </EmptyState>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dual-range {
  --thumb-size: 16px;
  --track-height: 5px;
  position: relative;
  height: 26px;
  margin-top: 6px;
}

.dual-range__rail {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: var(--track-height);
  transform: translateY(-50%);
  border-radius: 9999px;
}

.dual-range__track-wrap {
  position: absolute;
  top: 50%;
  left: calc(var(--thumb-size) / 2);
  right: calc(var(--thumb-size) / 2);
  height: var(--track-height);
  transform: translateY(-50%);
  pointer-events: none;
}

.dual-range__track {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--range-start);
  right: calc(100% - var(--range-end));
  border-radius: 9999px;
}

.dual-range__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  background: transparent;
  pointer-events: none;
  appearance: none;
  -webkit-appearance: none;
  z-index: 2;
}

.dual-range__input--front {
  z-index: 4;
}

.dual-range__input::-webkit-slider-runnable-track {
  height: var(--track-height);
  background: transparent;
  border: none;
}

.dual-range__input::-moz-range-track {
  height: var(--track-height);
  background: transparent;
  border: none;
}

.dual-range__input::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  pointer-events: auto;
  cursor: pointer;
  width: var(--thumb-size);
  height: var(--thumb-size);
  margin-top: calc((var(--track-height) - var(--thumb-size)) / 2);
  border-radius: 9999px;
  background: var(--color-primary, oklch(var(--p)));
  border: 2px solid var(--color-base-100, oklch(var(--b1)));
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
}

.dual-range__input::-moz-range-thumb {
  pointer-events: auto;
  cursor: pointer;
  box-sizing: border-box;
  width: var(--thumb-size);
  height: var(--thumb-size);
  border-radius: 9999px;
  background: var(--color-primary, oklch(var(--p)));
  border: 2px solid var(--color-base-100, oklch(var(--b1)));
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
}
</style>