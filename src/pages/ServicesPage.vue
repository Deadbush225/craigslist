<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import BaseTooltip from '../components/BaseTooltip.vue'
import type { BreadcrumbItem } from '../components/Breadcrumbs.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { useNavigationStack } from '../composables/useNavigationStack'
import { categories, categorySubcategories } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import type { CategoryName, SavedFilterPreset } from '../types/models'
import BaseSelect from '../components/BaseSelect.vue'

type CategoryFilter = 'All Categories' | CategoryName
type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'rating'

const SLIDER_STEPS = 1000
const PIVOT_STEP = 750

const route = useRoute()
const router = useRouter()
const store = useAppStore()
const navStack = useNavigationStack()

const validCategories = new Set<string>(categories.map((c) => c.name))

function parseCategory(raw: unknown): CategoryFilter {
  return typeof raw === 'string' && validCategories.has(raw)
    ? (raw as CategoryName)
    : 'All Categories'
}

function parseCredentials(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((value): value is string => typeof value === 'string' && value.length > 0)
  }
  return typeof raw === 'string' && raw.length > 0 ? [raw] : []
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
const selectedCredentials = ref<string[]>(parseCredentials(route.query.credentials))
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

const listingsBeforePriceFilter = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return store.activeListings.value.filter((listing) => {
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
      matchesFreeQuote &&
      matchesVerified &&
      matchesCredentials
    )
  })
})

const sortedScopedPrices = computed(() =>
  listingsBeforePriceFilter.value
    .map((listing) => listing.priceValue)
    .filter((price) => price > 0)
    .sort((a, b) => a - b),
)

const actualPriceBounds = computed(() => {
  const prices = sortedScopedPrices.value
  if (prices.length === 0) return { min: 0, max: 0 }
  return {
    min: prices[0]!,
    max: prices[prices.length - 1]!,
  }
})

const priceScale = computed(() => {
  const { min, max } = actualPriceBounds.value
  const prices = sortedScopedPrices.value
  const isSinglePoint = min >= max

  if (isSinglePoint || prices.length < 3) {
    return {
      min,
      max,
      isSinglePoint,
      hasOutlier: false,
      pivotPrice: max,
    }
  }

  const p80Index = Math.min(prices.length - 1, Math.floor(0.8 * (prices.length - 1)))
  const p80 = prices[p80Index]!
  const hasOutlier = p80 > min && max > p80 * 2.5

  return {
    min,
    max,
    isSinglePoint: false,
    hasOutlier,
    pivotPrice: hasOutlier ? p80 : max,
  }
})

function priceToStep(price: number): number {
  const { min, max, isSinglePoint, hasOutlier, pivotPrice } = priceScale.value
  if (isSinglePoint) return SLIDER_STEPS
  const clamped = Math.min(max, Math.max(min, price))

  if (!hasOutlier) {
    return Math.round(((clamped - min) / (max - min)) * SLIDER_STEPS)
  }

  if (clamped <= pivotPrice) {
    return Math.round(((clamped - min) / (pivotPrice - min)) * PIVOT_STEP)
  }

  return Math.round(
    PIVOT_STEP + ((clamped - pivotPrice) / (max - pivotPrice)) * (SLIDER_STEPS - PIVOT_STEP),
  )
}

function roundToNiceStep(value: number, zoneSpan: number): number {
  let increment = 50
  if (zoneSpan >= 100000) increment = 1000
  else if (zoneSpan >= 20000) increment = 500
  else if (zoneSpan >= 3000) increment = 100
  else if (zoneSpan < 500) increment = 10
  return Math.round(value / increment) * increment
}

function stepToPrice(step: number): number {
  const { min, max, isSinglePoint, hasOutlier, pivotPrice } = priceScale.value
  if (isSinglePoint || step <= 0) return min
  if (step >= SLIDER_STEPS) return max

  if (!hasOutlier) {
    const raw = min + (step / SLIDER_STEPS) * (max - min)
    return Math.min(max, Math.max(min, roundToNiceStep(raw, max - min)))
  }

  if (step <= PIVOT_STEP) {
    const ratio = step / PIVOT_STEP
    const raw = min + ratio * (pivotPrice - min)
    return Math.min(pivotPrice, Math.max(min, roundToNiceStep(raw, pivotPrice - min)))
  }

  const tailRatio = (step - PIVOT_STEP) / (SLIDER_STEPS - PIVOT_STEP)
  const raw = pivotPrice + tailRatio * (max - pivotPrice)
  return Math.min(max, Math.max(pivotPrice, roundToNiceStep(raw, max - pivotPrice)))
}

function formatScalePeso(value: number): string {
  if (value >= 10000) {
    const compact = Number((value / 1000).toFixed(1))
    return `₱${compact}k`
  }
  return `₱${value.toLocaleString()}`
}

const minimumPrice = ref(
  typeof route.query.minPrice === 'string' && !Number.isNaN(Number(route.query.minPrice))
    ? Math.min(
        actualPriceBounds.value.max,
        Math.max(Number(route.query.minPrice), actualPriceBounds.value.min),
      )
    : actualPriceBounds.value.min,
)
const maximumPrice = ref(
  typeof route.query.maxPrice === 'string' && !Number.isNaN(Number(route.query.maxPrice))
    ? Math.max(
        minimumPrice.value,
        Math.min(Number(route.query.maxPrice), actualPriceBounds.value.max),
      )
    : actualPriceBounds.value.max,
)

watch(
  actualPriceBounds,
  (next, prev) => {
    const wasAtMin = !prev || minimumPrice.value <= prev.min || minimumPrice.value > next.max
    const wasAtMax = !prev || maximumPrice.value >= prev.max || maximumPrice.value < next.min

    const nextMin = wasAtMin ? next.min : Math.min(next.max, Math.max(next.min, minimumPrice.value))
    const nextMax = wasAtMax ? next.max : Math.max(nextMin, Math.min(next.max, maximumPrice.value))

    minimumPrice.value = nextMin
    maximumPrice.value = Math.max(nextMin, nextMax)
  },
  { flush: 'sync' },
)

const minStep = computed(() =>
  priceScale.value.isSinglePoint ? 0 : priceToStep(minimumPrice.value),
)
const maxStep = computed(() =>
  priceScale.value.isSinglePoint ? SLIDER_STEPS : priceToStep(maximumPrice.value),
)

const priceRangeStyle = computed(() => {
  const start = (minStep.value / SLIDER_STEPS) * 100
  const end = (maxStep.value / SLIDER_STEPS) * 100

  return {
    '--range-start': `${Math.min(start, end)}%`,
    '--range-end': `${Math.max(start, end)}%`,
  }
})

const minThumbInFront = computed(() => minStep.value > SLIDER_STEPS * 0.9)

const clusterTicks = computed(() => {
  if (priceScale.value.isSinglePoint) return []
  return sortedScopedPrices.value.map((price, index) => ({
    key: `${price}-${index}`,
    percent: (priceToStep(price) / SLIDER_STEPS) * 100,
    inRange: price >= minimumPrice.value && price <= maximumPrice.value,
  }))
})

const scaleMarkers = computed(() => {
  const { min, max, isSinglePoint, hasOutlier, pivotPrice } = priceScale.value
  if (isSinglePoint) return []

  if (hasOutlier) {
    return [
      { percent: 0, label: formatScalePeso(min), align: 'left' as const },
      { percent: (PIVOT_STEP / SLIDER_STEPS) * 100, label: formatScalePeso(pivotPrice), align: 'center' as const },
      { percent: 100, label: formatScalePeso(max), align: 'right' as const },
    ]
  }

  return [
    { percent: 0, label: formatScalePeso(min), align: 'left' as const },
    { percent: 100, label: formatScalePeso(max), align: 'right' as const },
  ]
})

function handleMinStepInput(event: Event) {
  if (priceScale.value.isSinglePoint) return
  const nextStep = Math.min(Number((event.target as HTMLInputElement).value), maxStep.value)
  minimumPrice.value = Math.min(stepToPrice(nextStep), maximumPrice.value)
}

function handleMaxStepInput(event: Event) {
  if (priceScale.value.isSinglePoint) return
  const nextStep = Math.max(Number((event.target as HTMLInputElement).value), minStep.value)
  maximumPrice.value = Math.max(stepToPrice(nextStep), minimumPrice.value)
}

function handleMinPriceInput() {
  const { min, max } = actualPriceBounds.value
  const clamped = Math.min(max, Math.max(min, Number(minimumPrice.value) || min))
  minimumPrice.value = Math.min(clamped, maximumPrice.value)
  updateRoute()
}

function handleMaxPriceInput() {
  const { min, max } = actualPriceBounds.value
  const clamped = Math.min(max, Math.max(min, Number(maximumPrice.value) || max))
  maximumPrice.value = Math.max(clamped, minimumPrice.value)
  updateRoute()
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
  const list = listingsBeforePriceFilter.value.filter(
    (listing) =>
      listing.priceValue === 0 ||
      (listing.priceValue >= minimumPrice.value && listing.priceValue <= maximumPrice.value),
  )

  return [...list].sort((a, b) => {
    if (sortBy.value === 'price-asc') return a.priceValue - b.priceValue
    if (sortBy.value === 'price-desc') return b.priceValue - a.priceValue
    if (sortBy.value === 'rating') return b.rating - a.rating || b.reviews - a.reviews
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
})

const activeFilterChips = computed(() => {
  const chips: Array<{ key: string; label: string; clear: () => void }> = []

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
    !priceScale.value.isSinglePoint &&
    (minimumPrice.value > actualPriceBounds.value.min ||
      maximumPrice.value < actualPriceBounds.value.max)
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

const hasActiveFilters = computed(
  () =>
    activeFilterChips.value.length > 0 ||
    selectedCategory.value !== 'All Categories' ||
    selectedSubcategory.value !== 'All' ||
    selectedLocation.value !== 'All Metro Manila',
)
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

function buildQuery(): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {}
  if (selectedCategory.value !== 'All Categories') query.category = selectedCategory.value
  if (selectedSubcategory.value !== 'All') query.subcategory = selectedSubcategory.value
  if (selectedLocation.value !== 'All Metro Manila') query.location = selectedLocation.value
  if (searchQuery.value.trim()) query.q = searchQuery.value.trim()
  if (freeQuoteOnly.value) query.freeQuote = 'true'
  if (verifiedOnly.value) query.verified = 'true'
  if (sortBy.value !== 'newest') query.sort = sortBy.value
  if (selectedCredentials.value.length > 0) {
    query.credentials = [...selectedCredentials.value]
  }
  if (minimumPrice.value > actualPriceBounds.value.min) {
    query.minPrice = String(minimumPrice.value)
  }
  if (maximumPrice.value < actualPriceBounds.value.max) {
    query.maxPrice = String(maximumPrice.value)
  }
  return query
}

function updateRoute() {
  if (route.path !== '/services') return
  const query = buildQuery()
  const resolved = router.resolve({ path: '/services', query })
  if (resolved.fullPath === route.fullPath) return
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

function handleSavePreset() {
  const label =
    presetLabelInput.value.trim() ||
    `${selectedCategory.value === 'All Categories' ? 'All' : selectedCategory.value} in ${selectedLocation.value}`

  store.saveFilterPreset({
    label,
    category: selectedCategory.value === 'All Categories' ? 'All' : selectedCategory.value,
    subcategory: selectedSubcategory.value,
    location: selectedLocation.value,
    query: searchQuery.value.trim(),
    minPrice: minimumPrice.value > actualPriceBounds.value.min ? minimumPrice.value : null,
    maxPrice: maximumPrice.value < actualPriceBounds.value.max ? maximumPrice.value : null,
    freeQuoteOnly: freeQuoteOnly.value,
    verifiedOnly: verifiedOnly.value,
    credentials: [...selectedCredentials.value],
    sortBy: sortBy.value,
  })
  presetLabelInput.value = ''
  showSavePresetInput.value = false
}

function applyPreset(preset: SavedFilterPreset) {
  selectedCategory.value = preset.category === 'All' ? 'All Categories' : preset.category
  selectedSubcategory.value = preset.subcategory ?? 'All'
  selectedLocation.value = preset.location
  store.state.selectedCity = preset.location
  searchQuery.value = preset.query ?? ''
  freeQuoteOnly.value = preset.freeQuoteOnly
  verifiedOnly.value = preset.verifiedOnly
  selectedCredentials.value = [...(preset.credentials ?? [])]
  sortBy.value = preset.sortBy ?? 'newest'
  syncBoundsToCategory()
  if (preset.minPrice !== null && preset.minPrice !== undefined) {
    minimumPrice.value = Math.min(
      Math.max(preset.minPrice, actualPriceBounds.value.min),
      actualPriceBounds.value.max,
    )
  }
  if (preset.maxPrice !== null) {
    maximumPrice.value = Math.max(
      Math.min(preset.maxPrice, actualPriceBounds.value.max),
      minimumPrice.value,
    )
  }
  updateRoute()
  store.showToast({ message: `Applied "${preset.label}"`, type: 'success' })
}

function handleResetShortcut() {
  if (hasActiveFilters.value) resetFilters()
}

function resetFilters() {
  const hadActiveFilters = hasActiveFilters.value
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
  if (hadActiveFilters) {
    store.showToast({ message: 'All filters reset', type: 'info' })
  }
}

let searchSyncTimer: number | undefined

onMounted(() => window.addEventListener('app:reset-filters', handleResetShortcut))
onBeforeUnmount(() => {
  if (searchSyncTimer !== undefined) window.clearTimeout(searchSyncTimer)
  window.removeEventListener('app:reset-filters', handleResetShortcut)
})

watch(searchQuery, () => {
  if (searchSyncTimer !== undefined) window.clearTimeout(searchSyncTimer)
  searchSyncTimer = window.setTimeout(() => {
    searchSyncTimer = undefined
    updateRoute()
  }, 200)
})

onBeforeRouteLeave(() => {
  if (searchSyncTimer !== undefined) {
    window.clearTimeout(searchSyncTimer)
    searchSyncTimer = undefined
  }
  const resolved = router.resolve({ path: '/services', query: buildQuery() })
  navStack.setEntryFullPath('/services', resolved.fullPath)
})

// Keep state in sync if navigated externally (e.g., top navbar search or category links)
watch(
  () => route.query,
  (query) => {
    if (route.path !== '/services') return

    const nextCat = parseCategory(query.category)
    const categoryChanged = nextCat !== selectedCategory.value
    selectedCategory.value = nextCat
    selectedSubcategory.value = typeof query.subcategory === 'string' ? query.subcategory : 'All'
    selectedLocation.value =
      typeof query.location === 'string' ? query.location : 'All Metro Manila'

    const nextQ = typeof query.q === 'string' ? query.q : ''
    if (nextQ !== searchQuery.value.trim()) {
      searchQuery.value = nextQ
    }

    freeQuoteOnly.value = query.freeQuote === 'true'
    verifiedOnly.value = query.verified === 'true'
    sortBy.value =
      query.sort === 'price-asc' ||
      query.sort === 'price-desc' ||
      query.sort === 'rating'
        ? query.sort
        : 'newest'

    const nextCreds = parseCredentials(query.credentials)
    if (
      nextCreds.length !== selectedCredentials.value.length ||
      nextCreds.some((cred, idx) => cred !== selectedCredentials.value[idx])
    ) {
      selectedCredentials.value = nextCreds
    }

    if (categoryChanged) {
      minimumPrice.value = actualPriceBounds.value.min
      maximumPrice.value = actualPriceBounds.value.max
    }
    if (typeof query.minPrice === 'string' && !Number.isNaN(Number(query.minPrice))) {
      minimumPrice.value = Math.min(
        actualPriceBounds.value.max,
        Math.max(Number(query.minPrice), actualPriceBounds.value.min),
      )
    } else {
      minimumPrice.value = actualPriceBounds.value.min
    }
    if (typeof query.maxPrice === 'string' && !Number.isNaN(Number(query.maxPrice))) {
      maximumPrice.value = Math.max(
        minimumPrice.value,
        Math.min(Number(query.maxPrice), actualPriceBounds.value.max),
      )
    } else {
      maximumPrice.value = actualPriceBounds.value.max
    }
  },
)

watch(
  [selectedLocation, freeQuoteOnly, verifiedOnly, sortBy, selectedCredentials],
  updateRoute,
  { deep: true },
)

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
  <div class="p-8 space-y-6 sm:space-y-6">
    <!-- Search & Category Bar -->
    <form
      class="card bg-base-100 border border-base-300 shadow-sm p-3 sm:p-4"
      @submit.prevent="handleSearchSubmit"
    >
      <div class="flex flex-col md:flex-row gap-2.5">
        <BaseSelect
          v-model="selectedCategory"
          :options="categoryNames"
          menu-title="Select category"
          class=""
          @change="handleCategoryChange"
        />

        <div class="input input-bordered flex flex-1 items-center gap-2">
          <span class="material-symbols-outlined text-base-content/50">search</span>
          <input
            v-model="searchQuery"
            type="search"
            class="grow"
            placeholder="Search listings, subtypes, or locations..."
            aria-label="Search listings"
            data-shortcut-search
          />
          <BaseTooltip v-if="searchQuery" text="Clear search" shortcut="Esc" position="bottom">
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-circle"
              aria-label="Clear search"
              @click="searchQuery = ''; updateRoute()"
            >
              <span class="material-symbols-outlined text-[16px]">close</span>
            </button>
          </BaseTooltip>
        </div>

        <button type="submit" class="btn btn-primary">Search</button>
      </div>
    </form>

    <section v-if="activeView === 'inquiries'" class="card bg-base-100 border border-base-300 shadow-sm">
      <div class="card-body p-5 sm:p-6 gap-2">
        <div>
          <h2 class="card-title">My service inquiries</h2>
          <p class="text-sm text-base-content/80">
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
                  <span class="text-xs text-base-content/80 shrink-0">{{ conversation.time }}</span>
                </div>
                <p class="mt-1 text-sm text-base-content/80 truncate">{{ conversation.preview }}</p>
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
    <TransitionGroup
      v-if="activeView === 'browse' && availableSubcategories.length > 0"
      name="list-item"
      tag="div"
      class="flex flex-wrap gap-2"
      aria-label="Subcategory filters"
    >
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
    </TransitionGroup>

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

      <BaseSelect
        id="desktop-sort"
        v-model="sortBy"
        size="sm"
        align="end"
        menu-title="Sort listings"
        :options="[
            { value: 'newest', label: 'Newest first' },
            { value: 'rating', label: 'Highest rated' },
            { value: 'price-asc', label: 'Price: Low to High' },
            { value: 'price-desc', label: 'Price: High to Low' },
        ]"
        class="w-44"
        />
    </div>

    <!-- Main Layout: Sidebar Filters + Results -->
    <div v-if="activeView === 'browse'" class="grid grid-cols-1 lg:grid-cols-[18.5rem_minmax(0,1fr)] gap-6">
      <Transition name="collapse-panel">
        <aside
        v-show="mobileFiltersOpen"
        class="card bg-base-100 border border-base-300 shadow-sm h-fit lg:sticky lg:top-20 lg:!flex lg:flex-col lg:max-h-[calc(100dvh-6.5rem)]"
      >
        <div class="card-body p-5 gap-2 flex flex-col min-h-0 flex-auto">
          <div class="flex items-center justify-between gap-2 shrink-0">
            <h2 class="card-title text-lg">Filters</h2>
            <BaseTooltip v-if="hasActiveFilters" text="Reset all active filters" shortcut="R" position="left">
              <button
                type="button"
                class="btn btn-ghost btn-xs text-primary"
                @click="resetFilters"
              >
                Reset all
              </button>
            </BaseTooltip>
          </div>

          <!-- Dual-Range Price Slider -->
          <fieldset class="fieldset shrink-0">
            <legend class="fieldset-legend text-xs uppercase tracking-wide text-base-content/80">
              Price range (PHP)
            </legend>
            <div class="grid grid-cols-2 gap-2.5">
              <BaseTooltip
                :text="priceScale.isSinglePoint ? 'Only one price point in this category' : ''"
                position="right"
                wrapper-class="w-full"
              >
                <label class="form-control">
                  <span class="label-text text-xs text-base-content/80 mb-1 block">Minimum</span>
                  <input
                    v-model.number="minimumPrice"
                    type="number"
                    class="input input-bordered input-sm w-full"
                    :min="actualPriceBounds.min"
                    :max="maximumPrice"
                    :disabled="priceScale.isSinglePoint"
                    @change="handleMinPriceInput"
                  />
                </label>
              </BaseTooltip>
              <BaseTooltip
                :text="priceScale.isSinglePoint ? 'Only one price point in this category' : ''"
                position="right"
                wrapper-class="w-full"
              >
                <label class="form-control">
                  <span class="label-text text-xs text-base-content/80 mb-1 block">Maximum</span>
                  <input
                    v-model.number="maximumPrice"
                    type="number"
                    class="input input-bordered input-sm w-full"
                    :min="minimumPrice"
                    :max="actualPriceBounds.max"
                    :disabled="priceScale.isSinglePoint"
                    @change="handleMaxPriceInput"
                  />
                </label>
              </BaseTooltip>
            </div>

            <BaseTooltip
              :text="priceScale.isSinglePoint ? 'Only one price point in this category' : ''"
              position="right"
              wrapper-class="w-full"
            >
              <div
                class="dual-range w-full"
                :class="{
                  'dual-range--locked': priceScale.isSinglePoint,
                  'dual-range--has-ticks': clusterTicks.length > 0,
                }"
                role="group"
                aria-label="Adjust minimum and maximum price"
                :style="priceRangeStyle"
              >
                <div class="dual-range__rail bg-base-content/15"></div>
                <div class="dual-range__track-wrap">
                  <span
                    v-for="tick in clusterTicks"
                    :key="tick.key"
                    class="dual-range__tick"
                    :class="tick.inRange ? 'bg-primary/75' : 'bg-base-content/20'"
                    :style="{ left: `${tick.percent}%` }"
                  ></span>
                  <span
                    v-if="priceScale.hasOutlier"
                    class="dual-range__pivot bg-base-content/45"
                    :style="{ left: `${(PIVOT_STEP / SLIDER_STEPS) * 100}%` }"
                  ></span>
                  <div class="dual-range__track bg-primary"></div>
                </div>
                <input
                  type="range"
                  class="dual-range__input"
                  :class="{ 'dual-range__input--front': minThumbInFront }"
                  :min="0"
                  :max="SLIDER_STEPS"
                  :value="minStep"
                  :disabled="priceScale.isSinglePoint"
                  aria-label="Minimum price"
                  @input="handleMinStepInput"
                  @change="updateRoute"
                />
                <input
                  type="range"
                  class="dual-range__input"
                  :min="0"
                  :max="SLIDER_STEPS"
                  :value="maxStep"
                  :disabled="priceScale.isSinglePoint"
                  aria-label="Maximum price"
                  @input="handleMaxStepInput"
                  @change="updateRoute"
                />
              </div>
            </BaseTooltip>

            <div
              v-if="priceScale.isSinglePoint"
              class="flex justify-between text-xs text-base-content/80"
            >
              <span>{{ sortedScopedPrices.length ? `₱${actualPriceBounds.min.toLocaleString()}` : '—' }}</span>
              <span>{{ sortedScopedPrices.length ? 'Single price point' : 'No priced listings' }}</span>
            </div>

            <div v-else class="dual-range__scale text-xs text-base-content/80">
              <div
                v-for="marker in scaleMarkers"
                :key="marker.label"
                class="dual-range__scale-item"
                :class="`dual-range__scale-item--${marker.align}`"
                :style="{ left: `${marker.percent}%` }"
              >
                <span class="dual-range__scale-mark bg-base-content/35"></span>
                <span class="tabular-nums">{{ marker.label }}</span>
              </div>
            </div>
          </fieldset>

          <!-- Trust & Availability -->
          <fieldset class="fieldset shrink-0">
            <legend class="fieldset-legend text-xs uppercase tracking-wide text-base-content/80">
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

          <!-- Credentials (Flexible height so Saved Presets stays in view) -->
          <div
            v-if="credentialOptions.length > 0"
            role="group"
            aria-labelledby="credentials-filter-heading"
            class="flex flex-col min-h-0 shrink"
          >
            <p
              id="credentials-filter-heading"
              class="fieldset-legend text-xs uppercase tracking-wide text-base-content/80 shrink-0"
            >
              Credentials
            </p>
            <div class="flex flex-col min-h-0 flex-auto max-h-60 lg:max-h-none overflow-y-auto space-y-1 pr-1">
              <label
                v-for="credential in credentialOptions"
                :key="credential"
                class="label cursor-pointer justify-start gap-3 py-1 shrink-0"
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
          </div>

          <!-- Save Current Filter Preset (Pinned in view at bottom of sidebar) -->
          <div class="border-t border-base-200 pt-3 space-y-3 shrink-0">
            <BaseTooltip
              v-if="!showSavePresetInput"
              text="Save current filters for quick reuse"
              position="right"
              wrapper-class="w-full"
            >
              <button
                type="button"
                class="btn btn-outline btn-xs w-full gap-1"
                @click="showSavePresetInput = true"
              >
                <span class="material-symbols-outlined text-[16px]">bookmark_add</span>
                Save current filter preset
              </button>
            </BaseTooltip>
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

            <div
              v-if="store.state.savedFilterPresets.length"
              class="space-y-1.5 border-t border-base-200 pt-3"
            >
              <p class="text-xs font-semibold text-base-content/80">Saved presets</p>
              <div class="max-h-32 overflow-y-auto space-y-1 pr-0.5">
                <div
                  v-for="preset in store.state.savedFilterPresets"
                  :key="preset.id"
                  class="flex items-center gap-1"
                >
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs min-w-0 flex-1 justify-start truncate"
                    @click="applyPreset(preset)"
                  >
                    {{ preset.label }}
                  </button>
                  <BaseTooltip text="Delete saved preset" position="left">
                    <button
                      type="button"
                      class="btn btn-ghost btn-xs btn-circle"
                      :aria-label="`Delete saved preset ${preset.label}`"
                      @click="store.deleteFilterPreset(preset.id)"
                    >
                      <span class="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </BaseTooltip>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
      </Transition>

      <!-- Results Column -->
      <div class="min-w-0 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-bold text-base">
              {{ filteredListings.length }}
              {{ filteredListings.length === 1 ? 'listing' : 'listings' }} found
            </p>
            <p class="text-xs text-base-content/80">
              Showing active posts in {{ selectedLocation }}
            </p>
          </div>

          <div class="hidden lg:flex items-center gap-2">
            <label for="desktop-sort" class="text-xs font-semibold text-base-content/80 text-nowrap">Sort by</label>
            <BaseSelect
            id="desktop-sort"
            v-model="sortBy"
            size="sm"
            align="end"
            menu-title="Sort listings"
            :options="[
                { value: 'newest', label: 'Newest first' },
                { value: 'rating', label: 'Highest rated' },
                { value: 'price-asc', label: 'Price: Low to High' },
                { value: 'price-desc', label: 'Price: High to Low' },
            ]"
            class="w-44"
            />
          </div>
        </div>

        <!-- Active Filter Chips (H1 Status + H3 Easy Undo/Clear) -->
        <TransitionGroup
          v-if="activeFilterChips.length > 0"
          name="list-item"
          tag="div"
          class="flex flex-wrap items-center gap-2"
        >
          <span
            v-for="chip in activeFilterChips"
            :key="chip.key"
            class="inline-flex"
          >
            <BaseTooltip text="Click to remove filter" position="top">
              <button
                type="button"
                :aria-label="`Remove filter ${chip.label}`"
                class="badge badge-outline gap-1.5 py-3 px-2.5 bg-base-100 hover:badge-error hover:text-error-content cursor-pointer transition-colors"
                @click="chip.clear"
              >
                <span>{{ chip.label }}</span>
                <span class="material-symbols-outlined text-[14px]">close</span>
              </button>
            </BaseTooltip>
          </span>
        </TransitionGroup>

        <div
          v-if="filteredListings.length > 0"
          class="grid grid-cols-1 xl:grid-cols-2 gap-5"
        >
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

.dual-range--has-ticks {
  margin-top: 12px;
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

.dual-range__tick {
  position: absolute;
  bottom: calc(100% + 3px);
  width: 2px;
  height: 7px;
  transform: translateX(-50%);
  border-radius: 9999px;
  transition: background-color 150ms ease;
}

.dual-range__pivot {
  position: absolute;
  top: -2px;
  bottom: -2px;
  width: 1.5px;
  transform: translateX(-50%);
  border-radius: 9999px;
  z-index: 1;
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

.dual-range--locked .dual-range__input::-webkit-slider-thumb {
  pointer-events: none;
  cursor: not-allowed;
  opacity: 0.75;
}

.dual-range--locked .dual-range__input::-moz-range-thumb {
  pointer-events: none;
  cursor: not-allowed;
  opacity: 0.75;
}

.dual-range__scale {
  --thumb-size: 16px;
  position: relative;
  height: 22px;
  margin-left: calc(var(--thumb-size) / 2);
  margin-right: calc(var(--thumb-size) / 2);
}

.dual-range__scale-item {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  white-space: nowrap;
}

.dual-range__scale-item--left {
  align-items: flex-start;
  transform: translateX(0);
}

.dual-range__scale-item--center {
  align-items: center;
  transform: translateX(-50%);
}

.dual-range__scale-item--right {
  align-items: flex-end;
  transform: translateX(-100%);
}

.dual-range__scale-mark {
  display: block;
  width: 1px;
  height: 5px;
}
</style>