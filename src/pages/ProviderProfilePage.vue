<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BaseSelect from '../components/BaseSelect.vue'
import BaseTooltip from '../components/BaseTooltip.vue'
import type { BreadcrumbItem } from '../components/Breadcrumbs.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import ReportModal from '../components/ReportModal.vue'
import SafetyNotice from '../components/SafetyNotice.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { usePublicProfile } from '../composables/usePublicProfile'
import { useAppStore } from '../stores/useAppStore'
import type { Review } from '../types/models'

type ReviewFilter = 'all' | 5 | 4 | 'low'
type ReviewSort = 'helpful' | 'newest' | 'highest' | 'lowest'

const props = defineProps<{ id?: string }>()

const router = useRouter()
const store = useAppStore()
const { resolveProfileById } = usePublicProfile()

const reportOpen = ref(false)
const selectedCategory = ref('All')
const selectedRatingFilter = ref<ReviewFilter>('all')
const reviewSort = ref<ReviewSort>('helpful')
const showAllReviews = ref(false)
const helpfulReviewIds = ref<number[]>([])
const coverFailed = ref(false)

const cityCoordinates: Record<string, [number, number]> = {
  makati: [121.0244, 14.5547],
  taguig: [121.0509, 14.5176],
  bgc: [121.0509, 14.5176],
  'quezon city': [121.0437, 14.676],
  manila: [120.9842, 14.5995],
  pasig: [121.0851, 14.5764],
  mandaluyong: [121.0359, 14.5794],
  'san juan': [121.0355, 14.6019],
  paranaque: [121.0198, 14.4793],
  'parañaque': [121.0198, 14.4793],
  'las pinas': [120.9828, 14.4445],
  'las piñas': [120.9828, 14.4445],
  muntinlupa: [121.0415, 14.4081],
  pasay: [120.9999, 14.5378],
  marikina: [121.1029, 14.6507],
  caloocan: [120.983, 14.657],
  valenzuela: [120.983, 14.7011],
  malabon: [120.9567, 14.6681],
  navotas: [120.941, 14.6667],
  pateros: [121.0687, 14.5454],
}

const profile = computed(() => resolveProfileById(props.id ? Number(props.id) : undefined))

const isOwnProfile = computed(() => {
  const current = store.currentUser.value
  if (!current || !profile.value) return false
  return (
    (profile.value.userId !== undefined && current.id === profile.value.userId) ||
    (profile.value.providerId !== undefined && current.providerId === profile.value.providerId)
  )
})

const listingCategories = computed(() => {
  if (!profile.value) return []
  const unique = [...new Set(profile.value.listings.map((item) => item.category))]
  return unique.length > 1 ? ['All', ...unique] : []
})

const visibleListings = computed(() => {
  if (!profile.value) return []
  if (selectedCategory.value === 'All') return profile.value.listings
  return profile.value.listings.filter((item) => item.category === selectedCategory.value)
})

const initials = computed(() =>
  (profile.value?.name ?? 'M')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)

const profileReviews = computed<Review[]>(() => profile.value?.reviewList ?? [])

const ratingFilterCounts = computed(() => {
  const all = profileReviews.value
  return {
    all: all.length,
    5: all.filter((r) => r.rating === 5).length,
    4: all.filter((r) => r.rating === 4).length,
    low: all.filter((r) => r.rating <= 3).length,
  }
})

const filteredReviews = computed(() => {
  const list = profileReviews.value.filter((review) => {
    if (selectedRatingFilter.value === 'all') return true
    if (selectedRatingFilter.value === 'low') return review.rating <= 3
    return review.rating === selectedRatingFilter.value
  })

  return [...list].sort((a, b) => {
    if (reviewSort.value === 'newest') return a.daysAgo - b.daysAgo
    if (reviewSort.value === 'highest') return b.rating - a.rating || b.helpfulCount - a.helpfulCount
    if (reviewSort.value === 'lowest') return a.rating - b.rating || a.daysAgo - b.daysAgo
    return b.helpfulCount - a.helpfulCount || a.daysAgo - b.daysAgo
  })
})

const visibleReviews = computed(() =>
  showAllReviews.value ? filteredReviews.value : filteredReviews.value.slice(0, 3),
)

function toggleHelpful(reviewId: number) {
  if (helpfulReviewIds.value.includes(reviewId)) {
    helpfulReviewIds.value = helpfulReviewIds.value.filter((id) => id !== reviewId)
  } else {
    helpfulReviewIds.value = [...helpfulReviewIds.value, reviewId]
  }
}

function getHelpfulCount(review: Review) {
  return review.helpfulCount + (helpfulReviewIds.value.includes(review.id) ? 1 : 0)
}

const mapEmbedUrl = computed(() => {
  const rawCity = profile.value?.city.toLowerCase().trim() ?? ''
  const matchedEntry = Object.entries(cityCoordinates).find(([key]) => rawCity.includes(key))
  const [lon, lat] = matchedEntry?.[1] ?? [121.0223, 14.5995]
  const lonDelta = 0.022
  const latDelta = 0.014
  const bbox = [
    (lon - lonDelta).toFixed(4),
    (lat - latDelta).toFixed(4),
    (lon + lonDelta).toFixed(4),
    (lat + latDelta).toFixed(4),
  ].join('%2C')

  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`
})

const breadcrumbItems = computed<BreadcrumbItem[]>(() => [
  { label: 'Home', to: '/' },
  { label: 'Browse', to: '/services' },
  { label: profile.value?.name ?? 'Profile Not Found' },
])
usePageBreadcrumbs(breadcrumbItems)

function handleMessageMember() {
  if (!profile.value) return
  const firstListing = profile.value.listings[0]
  if (firstListing) {
    const conv = store.openOrCreateConversationForListing(firstListing.id)
    router.push({
      path: '/messaging',
      query: {
        ...(profile.value.providerId ? { provider: String(profile.value.providerId) } : {}),
        listing: String(firstListing.id),
        ...(conv ? { conversation: String(conv.id) } : {}),
      },
    })
    return
  }

  if (profile.value.providerId) {
    router.push({ path: '/messaging', query: { provider: String(profile.value.providerId) } })
    return
  }

  router.push('/messaging')
}

async function shareProfile() {
  if (!profile.value) return
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({
        title: `${profile.value.name} · ${profile.value.roleLabel}`,
        text: profile.value.bio,
        url,
      })
      store.showToast({ message: 'Profile shared', type: 'success' })
    } else {
      await navigator.clipboard.writeText(url)
      store.showToast({ message: 'Profile link copied to clipboard', type: 'success' })
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    store.showToast({ message: 'Unable to share profile link', type: 'error' })
  }
}

watch(
  () => props.id,
  () => {
    selectedCategory.value = 'All'
    selectedRatingFilter.value = 'all'
    reviewSort.value = 'helpful'
    showAllReviews.value = false
    coverFailed.value = false
  },
)
</script>

<template>
  <div class="page-container">
    <EmptyState
      v-if="!profile"
      icon="person_off"
      title="Profile not found"
      description="We couldn't locate that member profile. Browse active listings across Metro Manila instead."
      action-label="Browse listings"
      @action="router.push('/services')"
    >
      <RouterLink to="/" class="btn btn-outline btn-sm">Back to Home</RouterLink>
    </EmptyState>

    <template v-else>
      <!-- Hero Identity Card -->
      <section class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
        <div
          class="relative h-24 sm:h-32 overflow-hidden bg-linear-to-r from-primary/15 via-primary/5 to-base-200 border-b border-base-200"
        >
          <img
            v-if="profile.coverImage && !coverFailed"
            :src="profile.coverImage"
            :alt="`${profile.name} cover photo`"
            class="h-full w-full object-cover"
            @error="coverFailed = true"
          />
          <div
            v-if="profile.coverImage && !coverFailed"
            class="absolute inset-0 bg-linear-to-t from-black/20 via-transparent to-black/10 pointer-events-none"
          ></div>
        </div>

        <div class="card-body px-5 sm:px-7 pt-4 sm:pt-5 pb-6 gap-4">
          <div class="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div class="flex flex-col sm:flex-row sm:items-start gap-4">
              <div class="avatar -mt-14 sm:-mt-16 shrink-0">
                <div class="w-24 sm:w-28 rounded-full ring-4 ring-base-100 bg-base-200 shadow-md overflow-hidden">
                  <img v-if="profile.avatar" :src="profile.avatar" :alt="profile.name" />
                  <span
                    v-else
                    class="grid h-full w-full place-items-center bg-primary text-2xl font-bold text-primary-content"
                  >
                    {{ initials }}
                  </span>
                </div>
              </div>

              <div class="space-y-2 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
                  >
                    {{ profile.roleLabel }}
                  </span>
                  <span
                    class="inline-flex items-center rounded-full border border-base-300 bg-base-200/80 px-2.5 py-0.5 text-xs font-medium text-base-content/75"
                  >
                    Member since {{ profile.memberSince }}
                  </span>
                </div>

                <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight inline-flex items-center gap-2">
                  <span>{{ profile.name }}</span>
                  <BaseTooltip v-if="profile.verified" text="Verified community account" position="right">
                    <span class="material-symbols-outlined material-symbols-filled text-2xl text-emerald-600">
                      verified
                    </span>
                  </BaseTooltip>
                </h1>

                <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-base-content/70">
                  <span class="inline-flex items-center gap-1">
                    <span class="material-symbols-outlined text-[18px] text-primary">location_on</span>
                    {{ profile.city }}
                    <span v-if="profile.showApproximateLocation" class="text-xs text-base-content/50">
                      (approximate)
                    </span>
                  </span>
                  <span v-if="profile.rating !== null" class="inline-flex items-center gap-1">
                    <span class="material-symbols-outlined material-symbols-filled text-[18px] text-warning">
                      star
                    </span>
                    <strong class="text-base-content">{{ profile.rating.toFixed(1) }}</strong>
                    ({{ profile.reviews }} reviews)
                  </span>
                  <span class="inline-flex items-center gap-1">
                    <span class="material-symbols-outlined text-[18px]">storefront</span>
                    {{ profile.listings.length }}
                    {{ profile.listings.length === 1 ? 'active listing' : 'active listings' }}
                  </span>
                  <span v-if="profile.completedJobs !== null" class="inline-flex items-center gap-1">
                    <span class="material-symbols-outlined text-[18px]">task_alt</span>
                    {{ profile.completedJobs }} completed jobs
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 md:pt-1 shrink-0">
              <BaseTooltip
                v-if="isOwnProfile"
                text="Update your bio, city, and privacy settings"
                position="top"
              >
                <RouterLink to="/settings" class="btn btn-primary gap-2">
                  <span class="material-symbols-outlined text-[19px]">manage_accounts</span>
                  Edit Profile
                </RouterLink>
              </BaseTooltip>

              <BaseTooltip
                v-else
                :text="`Start a conversation with ${profile.name}`"
                position="top"
              >
                <button type="button" class="btn btn-primary gap-2" @click="handleMessageMember">
                  <span class="material-symbols-outlined text-[19px]">chat</span>
                  Message
                </button>
              </BaseTooltip>

              <BaseTooltip text="Browse all active listings" position="top">
                <RouterLink to="/services" class="btn btn-outline">
                  Browse Listings
                </RouterLink>
              </BaseTooltip>
            </div>
          </div>

          <div v-if="profile.credentials.length > 0" class="flex flex-wrap gap-2 pt-1">
            <BaseTooltip
              v-for="cred in profile.credentials"
              :key="cred"
              text="Verified credential on file"
              position="top"
            >
              <span
                class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-900"
              >
                <span class="material-symbols-outlined material-symbols-filled text-[15px] text-emerald-600">
                  verified
                </span>
                {{ cred }}
              </span>
            </BaseTooltip>
          </div>
        </div>
      </section>

      <!-- Main Profile Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.45fr)] gap-6">
        <div class="space-y-6 min-w-0">
          <!-- About & Top Reviews -->
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 sm:p-7 gap-4">
              <h2 class="card-title text-lg">About {{ profile.name }}</h2>
              <p class="leading-7 text-base-content/80">{{ profile.bio }}</p>

              <div v-if="profile.specialties.length > 0" class="flex flex-wrap gap-2">
                <span
                  v-for="specialty in profile.specialties"
                  :key="specialty"
                  class="badge badge-soft badge-primary font-semibold py-3"
                >
                  {{ specialty }}
                </span>
              </div>

              <!-- Top Reviews (Filterable) -->
              <div class="divider my-1"></div>

              <div class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 class="text-base font-bold tracking-tight">Top reviews</h3>
                    <p class="text-xs text-base-content/60">
                        {{
                        profile.reviews > profileReviews.length
                            ? `Showing ${profileReviews.length} recent highlights from ${profile.reviews} total reviews`
                            : 'Feedback from recent Metro Manila transactions'
                        }}
                    </p>
                  </div>

                  <BaseSelect
                    v-if="profileReviews.length > 0"
                    v-model="reviewSort"
                    size="sm"
                    align="end"
                    menu-title="Sort reviews"
                    aria-label="Sort reviews"
                    class="w-40"
                    :options="[
                      { value: 'helpful', label: 'Most helpful' },
                      { value: 'newest', label: 'Newest first' },
                      { value: 'highest', label: 'Highest rated' },
                      { value: 'lowest', label: 'Lowest rated' },
                    ]"
                  />
                </div>

                <!-- Star Filter Pills -->
                <div
                  v-if="profileReviews.length > 0"
                  class="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Filter reviews by rating"
                >
                  <button
                    type="button"
                    class="btn btn-xs rounded-full"
                    :class="
                      selectedRatingFilter === 'all'
                        ? 'btn-primary'
                        : 'btn-outline border-base-300 bg-base-100'
                    "
                    @click="selectedRatingFilter = 'all'"
                  >
                    All ({{ ratingFilterCounts.all }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs rounded-full gap-1"
                    :class="
                      selectedRatingFilter === 5
                        ? 'btn-primary'
                        : 'btn-outline border-base-300 bg-base-100'
                    "
                    @click="selectedRatingFilter = 5"
                  >
                    <span class="material-symbols-outlined material-symbols-filled text-[14px] text-warning">
                      star
                    </span>
                    5 ({{ ratingFilterCounts[5] }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs rounded-full gap-1"
                    :class="
                      selectedRatingFilter === 4
                        ? 'btn-primary'
                        : 'btn-outline border-base-300 bg-base-100'
                    "
                    @click="selectedRatingFilter = 4"
                  >
                    <span class="material-symbols-outlined material-symbols-filled text-[14px] text-warning">
                      star
                    </span>
                    4 ({{ ratingFilterCounts[4] }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs rounded-full gap-1"
                    :class="
                      selectedRatingFilter === 'low'
                        ? 'btn-primary'
                        : 'btn-outline border-base-300 bg-base-100'
                    "
                    @click="selectedRatingFilter = 'low'"
                  >
                    <span class="material-symbols-outlined material-symbols-filled text-[14px] text-warning">
                      star
                    </span>
                    3 &amp; below ({{ ratingFilterCounts.low }})
                  </button>
                </div>

                <!-- Review List -->
                <div v-if="visibleReviews.length > 0" class="divide-y divide-base-200">
                  <article
                    v-for="review in visibleReviews"
                    :key="review.id"
                    class="py-3.5 first:pt-1 last:pb-0 space-y-2"
                  >
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div class="flex flex-wrap items-center gap-2">
                          <strong class="text-sm">{{ review.author }}</strong>
                          <span
                            v-if="review.verifiedTransaction"
                            class="badge badge-xs bg-success/10 text-success border-0 font-semibold gap-0.5"
                          >
                            <span class="material-symbols-outlined material-symbols-filled text-[12px]">
                              verified
                            </span>
                            Verified
                          </span>
                        </div>
                        <p class="text-xs text-base-content/55">
                          {{ review.city }} · {{ review.dateLabel }} · {{ review.context }}
                        </p>
                      </div>

                      <div
                        class="flex items-center gap-0.5 shrink-0"
                        :aria-label="`${review.rating} out of 5 stars`"
                      >
                        <span
                          v-for="star in 5"
                          :key="star"
                          class="material-symbols-outlined text-[16px]"
                          :class="
                            star <= review.rating
                              ? 'material-symbols-filled text-warning'
                              : 'text-base-content/20'
                          "
                        >
                          star
                        </span>
                      </div>
                    </div>

                    <p class="text-sm leading-relaxed text-base-content/80">
                      {{ review.comment }}
                    </p>

                    <div class="flex items-center justify-end">
                      <BaseTooltip
                        :text="
                          helpfulReviewIds.includes(review.id)
                            ? 'Remove helpful vote'
                            : 'Mark review as helpful'
                        "
                        position="left"
                      >
                        <button
                          type="button"
                          class="btn btn-ghost btn-xs gap-1"
                          :class="
                            helpfulReviewIds.includes(review.id)
                              ? 'text-primary'
                              : 'text-base-content/60'
                          "
                          :aria-pressed="helpfulReviewIds.includes(review.id)"
                          @click="toggleHelpful(review.id)"
                        >
                          <span
                            class="material-symbols-outlined text-[15px]"
                            :class="{ 'material-symbols-filled': helpfulReviewIds.includes(review.id) }"
                          >
                            thumb_up
                          </span>
                          Helpful ({{ getHelpfulCount(review) }})
                        </button>
                      </BaseTooltip>
                    </div>
                  </article>
                </div>

                <!-- Filtered Empty State -->
                <div
                  v-else-if="profileReviews.length > 0"
                  class="rounded-box border border-base-200 bg-base-200/40 p-5 text-center space-y-2"
                >
                  <p class="text-sm font-medium text-base-content/75">
                    No reviews match this rating filter.
                  </p>
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs text-primary"
                    @click="selectedRatingFilter = 'all'"
                  >
                    Show all reviews
                  </button>
                </div>

                <!-- No Reviews Yet -->
                <div
                  v-else
                  class="rounded-box border border-base-200 bg-base-200/40 p-5 text-center text-sm text-base-content/65"
                >
                  No community reviews yet for {{ profile.name }}.
                </div>

                <div v-if="filteredReviews.length > 3" class="pt-1">
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs text-primary gap-1"
                    @click="showAllReviews = !showAllReviews"
                  >
                    {{
                      showAllReviews
                        ? 'Show fewer reviews'
                        : `View all ${filteredReviews.length} matching reviews`
                    }}
                    <span class="material-symbols-outlined text-[16px]">
                      {{ showAllReviews ? 'expand_less' : 'expand_more' }}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- Active Listings (Single Source of Truth for Rates, Photos & Specs) -->
          <section class="space-y-4">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-primary">
                  Rates, photos &amp; details
                </p>
                <h2 class="text-2xl font-bold tracking-tight">
                  Active listings by {{ profile.name }}
                </h2>
              </div>

              <div v-if="listingCategories.length > 0" class="flex flex-wrap gap-1.5">
                <button
                  v-for="cat in listingCategories"
                  :key="cat"
                  type="button"
                  class="btn btn-xs rounded-full"
                  :class="
                    selectedCategory === cat
                      ? 'btn-primary'
                      : 'btn-outline border-base-300 bg-base-100'
                  "
                  @click="selectedCategory = cat"
                >
                  {{ cat }}
                </button>
              </div>
            </div>

            <div
              v-if="visibleListings.length > 0"
              class="grid grid-cols-1 sm:grid-cols-2 gap-5"
            >
              <ListingCard v-for="item in visibleListings" :key="item.id" :listing="item" />
            </div>

            <EmptyState
              v-else
              icon="storefront"
              title="No active listings right now"
              :description="
                isOwnProfile
                  ? 'Post a service, item, or rental and it will appear here automatically.'
                  : `${profile.name} does not have any active public listings at the moment.`
              "
              :action-label="isOwnProfile ? 'Post an Ad' : 'Browse all listings'"
              @action="router.push(isOwnProfile ? '/new-listing' : '/services')"
            />
          </section>
        </div>

        <!-- Sticky Sidebar -->
        <aside class="space-y-4">
          <div class="flex flex-col lg:sticky lg:top-20 gap-4">
            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 gap-3">
                <h3 class="card-title text-base">Member details</h3>

                <BaseTooltip
                  v-if="isOwnProfile"
                  text="Manage your account settings"
                  position="left"
                  wrapper-class="w-full"
                >
                  <RouterLink to="/settings" class="btn btn-primary w-full gap-2">
                    <span class="material-symbols-outlined text-[20px]">manage_accounts</span>
                    Account Settings
                  </RouterLink>
                </BaseTooltip>

                <BaseTooltip
                  v-else
                  :text="`Start a conversation with ${profile.name}`"
                  position="left"
                  wrapper-class="w-full"
                >
                  <button
                    type="button"
                    class="btn btn-primary w-full gap-2"
                    @click="handleMessageMember"
                  >
                    <span class="material-symbols-outlined text-[20px]">chat</span>
                    Message {{ profile.name.split(' ')[0] }}
                  </button>
                </BaseTooltip>

                <BaseTooltip text="Copy profile link to clipboard" position="left" wrapper-class="w-full">
                  <button type="button" class="btn btn-ghost btn-sm w-full gap-1.5" @click="shareProfile">
                    <span class="material-symbols-outlined text-[18px]">share</span>
                    Share Profile
                  </button>
                </BaseTooltip>

                <div class="divider my-1"></div>

                <dl class="space-y-2.5 text-sm">
                  <div class="flex justify-between gap-2">
                    <dt class="text-base-content/60">Primary area</dt>
                    <dd class="font-semibold text-right">{{ profile.city }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-base-content/60">Response time</dt>
                    <dd class="font-semibold text-right">
                      {{ profile.responseTime.replace('Replies in ', '') }}
                    </dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-base-content/60">Contact phone</dt>
                    <dd class="font-semibold text-right">
                      {{ profile.phone ?? 'In-app chat only' }}
                    </dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-base-content/60">Member since</dt>
                    <dd class="font-semibold text-right">{{ profile.memberSince }}</dd>
                  </div>
                </dl>

                <template v-if="!isOwnProfile">
                  <div class="divider my-1"></div>
                  <BaseTooltip text="Report suspicious or inaccurate profile" position="left" wrapper-class="w-full">
                    <button
                      type="button"
                      class="btn btn-ghost btn-xs text-error justify-start gap-1.5 w-full"
                      @click="reportOpen = true"
                    >
                      <span class="material-symbols-outlined text-[16px]">flag</span>
                      Report profile
                    </button>
                  </BaseTooltip>
                </template>
              </div>
            </section>

            <!-- Service Coverage (Rendered Only for Members with Active Services/Gigs) -->
            <section
              v-if="profile.hasServiceListings"
              class="card bg-base-100 border border-base-300 shadow-sm"
            >
              <div class="card-body p-5 gap-3">
                <div class="flex items-center justify-between">
                  <h3 class="font-bold text-base">Service area</h3>
                  <span class="badge badge-primary badge-soft badge-xs font-semibold">NCR</span>
                </div>

                <div
                  class="relative grid h-44 place-items-center overflow-hidden rounded-box border border-base-300 bg-base-200 select-none pointer-events-none"
                  role="img"
                  :aria-label="`Map background showing ${profile.city} service area`"
                >
                  <iframe
                    :src="mapEmbedUrl"
                    title=""
                    tabindex="-1"
                    aria-hidden="true"
                    loading="lazy"
                    class="absolute left-1/2 top-1/2 h-[calc(100%+10rem)] w-[calc(100%+14rem)] -translate-x-1/2 -translate-y-1/2 border-0 opacity-85 saturate-90 contrast-95 pointer-events-none"
                  ></iframe>

                  <div
                    class="absolute inset-0 bg-linear-to-t from-base-100/75 via-base-100/15 to-base-100/25 pointer-events-none"
                  ></div>

                  <div
                    class="relative z-10 flex items-center gap-2.5 rounded-box border border-base-300 bg-base-100/95 px-3.5 py-2 shadow-md backdrop-blur-xs"
                  >
                    <span class="material-symbols-outlined text-primary text-2xl">location_on</span>
                    <div class="leading-tight">
                      <strong class="block text-xs text-base-content">{{ profile.city }}</strong>
                      <span class="text-[11px] font-semibold text-primary">Metro Manila coverage</span>
                    </div>
                  </div>
                </div>

                <div class="flex flex-wrap gap-1.5 pt-1">
                  <span
                    v-for="area in profile.coverageAreas"
                    :key="area"
                    class="badge badge-ghost badge-sm font-semibold"
                  >
                    {{ area }}
                  </span>
                </div>
              </div>
            </section>

            <SafetyNotice
              message="Keep agreements in chat and inspect items or verify credentials in person before sending payment."
            />
          </div>
        </aside>
      </div>

      <ReportModal
        :open="reportOpen"
        target-type="provider"
        :target-id="profile.id"
        :target-title="profile.name"
        @close="reportOpen = false"
      />
    </template>
  </div>
</template>