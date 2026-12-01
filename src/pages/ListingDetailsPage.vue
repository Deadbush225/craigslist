<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { BreadcrumbItem } from '../components/Breadcrumbs.vue'
import BaseTooltip from '../components/BaseTooltip.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import ReportModal from '../components/ReportModal.vue'
import SafetyNotice from '../components/SafetyNotice.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { useAppStore } from '../stores/useAppStore'
import { usePublicProfile } from '../composables/usePublicProfile'

const props = defineProps<{ id: string }>()

const router = useRouter()
const store = useAppStore()

const activeImage = ref(0)
const galleryDirection = ref<'next' | 'prev'>('next')
const reportOpen = ref(false)

const listingId = computed(() => Number(props.id))
const listing = computed(() => store.getListingById(listingId.value))

const { resolveProfileForListing } = usePublicProfile()

const poster = computed(() => resolveProfileForListing(listing.value))

const isSaved = computed(() =>
  listing.value ? store.isListingSaved(listing.value.id) : false,
)

const isOwner = computed(() => {
  if (!listing.value || !store.currentUser.value) return false
  return (
    listing.value.ownerId === store.currentUser.value.id ||
    (store.currentUser.value.providerId !== undefined &&
      listing.value.providerId === store.currentUser.value.providerId)
  )
})

const gallery = computed(() => {
  if (!listing.value) return []
  return listing.value.gallery?.length ? listing.value.gallery : [listing.value.image]
})

const currentPhoto = computed(() => gallery.value[activeImage.value] ?? listing.value?.image ?? '')

const relativeDate = computed(() => {
  if (!listing.value?.createdAt) return 'Listed recently'
  const diffMs = Date.now() - new Date(listing.value.createdAt).getTime()
  const hours = Math.max(1, Math.floor(diffMs / 3_600_000))
  if (hours < 24) return `Listed ${hours}h ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'Listed yesterday' : `Listed ${days} days ago`
})

const detailLabels = computed(() => {
  const category = listing.value?.category
  if (category === 'Jobs') {
    return { primary: 'Job category', secondary: 'Compensation', tertiary: 'Application status' }
  }
  if (category === 'Housing') {
    return { primary: 'Property type', secondary: 'Monthly rent', tertiary: 'Availability' }
  }
  if (category === 'For Sale') {
    return { primary: 'Item category', secondary: 'Selling price', tertiary: 'Handover' }
  }
  if (category === 'Gigs') {
    return { primary: 'Project type', secondary: 'Project fee', tertiary: 'Availability' }
  }
  return { primary: 'Service category', secondary: 'Starting rate', tertiary: 'Response time' }
})

const breadcrumbItems = computed<BreadcrumbItem[]>(() => {
  if (!listing.value) {
    return [
      { label: 'Home', to: '/' },
      { label: 'Browse', to: '/services' },
      { label: 'Listing not found' },
    ]
  }
  return [
    { label: 'Home', to: '/' },
    { label: 'Browse', to: '/services' },
    {
      label: listing.value.category,
      to: { path: '/services', query: { category: listing.value.category } },
    },
    {
      label: listing.value.subcategory,
      to: {
        path: '/services',
        query: { category: listing.value.category, subcategory: listing.value.subcategory },
      },
    },
    { label: listing.value.title },
  ]
})
usePageBreadcrumbs(breadcrumbItems)

const relatedListings = computed(() => {
  if (!listing.value) return []
  return store.activeListings.value
    .filter((item) => item.id !== listing.value!.id && item.category === listing.value!.category)
    .slice(0, 3)
})

function moveGallery(step: number) {
  if (gallery.value.length <= 1) return
  galleryDirection.value = step > 0 ? 'next' : 'prev'
  activeImage.value = (activeImage.value + step + gallery.value.length) % gallery.value.length
}

function selectGalleryImage(index: number) {
  galleryDirection.value = index >= activeImage.value ? 'next' : 'prev'
  activeImage.value = index
}

function handleGalleryShortcut(event: Event) {
  const step = (event as CustomEvent<{ step: number }>).detail.step
  moveGallery(step)
}

function handleSaveShortcut() {
  if (listing.value) store.toggleSaveListing(listing.value.id)
}

function handleMessageSeller() {
  if (!listing.value) return
  const conv = store.openOrCreateConversationForListing(listing.value.id)
  router.push({
    path: '/messaging',
    query: {
      listing: String(listing.value.id),
      ...(conv ? { conversation: String(conv.id) } : {}),
    },
  })
}

async function shareListing() {
  if (!listing.value) return
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({
        title: listing.value.title,
        text: listing.value.description,
        url,
      })
      store.showToast({ message: 'Listing shared', type: 'success' })
    } else {
      await navigator.clipboard.writeText(url)
      store.showToast({ message: 'Listing link copied to clipboard', type: 'success' })
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    store.showToast({ message: 'Unable to share listing link', type: 'error' })
  }
}

watch(
  listingId,
  (id) => {
    activeImage.value = 0
    if (!Number.isNaN(id) && store.getListingById(id)) {
      store.recordListingView(id)
    }
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('app:gallery-step', handleGalleryShortcut)
  window.addEventListener('app:listing-save', handleSaveShortcut)
})
onBeforeUnmount(() => {
  window.removeEventListener('app:gallery-step', handleGalleryShortcut)
  window.removeEventListener('app:listing-save', handleSaveShortcut)
})
</script>

<template>
  <div class="page-container">
    <!-- Not Found Recovery (H9) -->
    <EmptyState
      v-if="!listing"
      icon="inventory_2"
      title="This listing is no longer available"
      description="It may have been deleted or archived by the poster. Explore similar listings across Metro Manila instead."
      action-label="Browse all listings"
      @action="router.push('/services')"
    >
      <RouterLink to="/" class="btn btn-outline btn-sm">Back to Home</RouterLink>
    </EmptyState>

    <template v-else>
      <!-- Paused / Draft Status Banner (H1) -->
      <div v-if="listing.status !== 'active'" class="alert alert-warning text-sm">
        <span class="material-symbols-outlined">visibility_off</span>
        <span>
          This listing is currently marked as <strong class="capitalize">{{ listing.status }}</strong>
          and is hidden from public browse results.
        </span>
        <RouterLink
          v-if="isOwner"
          :to="{ name: 'edit-listing', params: { id: String(listing.id) } }"
          class="btn btn-xs btn-neutral"
        >
          Edit listing
        </RouterLink>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.45fr)] gap-6">
        <div class="space-y-6 min-w-0">
          <!-- Photo Carousel & Header Card -->
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <figure class="relative h-80 sm:h-100 bg-base-200 overflow-visible">
              <Transition :name="`photo-${galleryDirection}`" mode="out-in">
                <img
                  :key="activeImage"
                  :src="currentPhoto"
                  :alt="listing.title"
                  class="h-full w-full object-cover rounded-t-box"
                />
              </Transition>

              <div
                v-if="gallery.length > 1"
                class="absolute inset-x-4 bottom-4 flex items-center justify-between"
              >
                <BaseTooltip text="Previous photo" shortcut="←" position="right">
                  <button
                    type="button"
                    class="btn btn-circle btn-sm bg-base-100/90 border-0 shadow"
                    aria-label="Previous photo"
                    @click="moveGallery(-1)"
                  >
                    <span class="material-symbols-outlined">chevron_left</span>
                  </button>
                </BaseTooltip>
                <span
                  class="inline-flex items-center rounded-full border border-base-300/80 bg-base-100/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur-xs tabular-nums"
                >
                  {{ activeImage + 1 }} / {{ gallery.length }}
                </span>
                <BaseTooltip text="Next photo" shortcut="→" position="left">
                  <button
                    type="button"
                    class="btn btn-circle btn-sm bg-base-100/90 border-0 shadow"
                    aria-label="Next photo"
                    @click="moveGallery(1)"
                  >
                    <span class="material-symbols-outlined">chevron_right</span>
                  </button>
                </BaseTooltip>
              </div>
            </figure>

            <!-- Thumbnail Strip -->
            <div v-if="gallery.length > 1" class="flex gap-2 p-3 bg-base-200/50 border-b border-base-200 overflow-x-auto">
                <BaseTooltip
                    v-for="(photo, index) in gallery"
                    :key="`${photo}-${index}`"
                    :text="`View photo ${index + 1}`"
                    position="top"
                >
                    <button
                    type="button"
                    class="h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer"
                    :class="
                        index === activeImage
                        ? 'border-primary opacity-100'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    "
                    :aria-label="`View photo ${index + 1}`"
                    @click="selectGalleryImage(index)"
                    >
                    <img :src="photo" :alt="`${listing.title} thumbnail ${index + 1}`" class="h-full w-full object-cover" />
                    </button>
                </BaseTooltip>
            </div>

            <div class="card-body p-5 sm:p-7 gap-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
                  >
                    {{ listing.category }} · {{ listing.subcategory }}
                  </span>
                  <span
                    class="inline-flex items-center rounded-full border border-base-300 bg-base-200/80 px-2.5 py-0.5 text-xs font-medium text-gray-700"
                  >
                    {{ listing.badge }}
                  </span>
                </div>
                <span class="text-xs text-gray-700 inline-flex items-center gap-1">
                  <span class="material-symbols-outlined text-[16px]">visibility</span>
                  {{ listing.views }} views
                </span>
              </div>

              <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">{{ listing.title }}</h1>

              <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-700">
                <span class="inline-flex items-center gap-1">
                  <span class="material-symbols-outlined text-[18px] text-primary">location_on</span>
                  {{ listing.location }}
                </span>
                <span class="inline-flex items-center gap-1">
                  <span class="material-symbols-outlined text-[18px]">schedule</span>
                  {{ relativeDate }}
                </span>
                <span class="inline-flex items-center gap-1">
                  <span class="material-symbols-outlined material-symbols-filled text-[18px] text-warning">star</span>
                  <strong class="text-base-content">{{ listing.rating.toFixed(1) }}</strong>
                  ({{ listing.reviews }} reviews)
                </span>
              </div>

              <p class="leading-7 text-gray-700 pt-1">{{ listing.description }}</p>

              <div v-if="listing.credentials.length > 0" class="flex flex-wrap gap-2 pt-2">
                <BaseTooltip
                  v-for="credential in listing.credentials"
                  :key="credential"
                  text="Verified credential submitted by poster"
                  position="top"
                >
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-900"
                  >
                    <span class="material-symbols-outlined material-symbols-filled text-[15px] text-emerald-600">
                      verified
                    </span>
                    {{ credential }}
                  </span>
                </BaseTooltip>
              </div>
            </div>
          </section>

          <!-- Key Specifications -->
          <section
            v-if="listing.specs?.length"
            class="card bg-base-100 border border-base-300 shadow-sm"
            >
            <div class="card-body p-5 sm:p-7">
                <h2 class="card-title text-lg">Listing overview</h2>
                <dl class="mt-2 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-base-200">
                <div
                    v-for="spec in listing.specs"
                    :key="spec.label"
                    class="py-3 sm:px-4 sm:py-0 first:pl-0"
                >
                    <dt class="text-xs font-semibold uppercase text-gray-700">{{ spec.label }}</dt>
                    <dd class="mt-1 font-semibold text-base-content">{{ spec.value }}</dd>
                </div>
                </dl>
            </div>
          </section>

          <!-- FAQ Accordion -->
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 sm:p-7">
              <h2 class="card-title text-lg">Frequently asked questions</h2>
              <div class="mt-2 join join-vertical w-full">
                <div class="collapse collapse-arrow join-item border border-base-300">
                  <input type="radio" name="listing-faq" checked />
                  <div class="collapse-title font-semibold text-sm">What is included in the listed rate?</div>
                  <div class="collapse-content text-sm text-gray-700">
                    Scope, materials, and exact inclusions can be confirmed in chat before you book or meet up.
                  </div>
                </div>
                <div class="collapse collapse-arrow join-item border border-base-300">
                  <input type="radio" name="listing-faq" />
                  <div class="collapse-title font-semibold text-sm">Can I reschedule or request an ocular visit?</div>
                  <div class="collapse-content text-sm text-gray-700">
                    Yes. Use the direct message button to agree on a time window and confirm whether a free quote visit is offered.
                  </div>
                </div>
                <div class="collapse collapse-arrow join-item border border-base-300">
                  <input type="radio" name="listing-faq" />
                  <div class="collapse-title font-semibold text-sm">What is the safest way to pay?</div>
                  <div class="collapse-content text-sm text-gray-700">
                    Inspect the item or verify the service provider in person first. Avoid advance deposits or wire transfers to unverified accounts.
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Sticky Action Sidebar -->
        <aside class="space-y-4">
          <div class="flex flex-col lg:sticky lg:top-20 gap-4">
            <section class="card bg-base-100 border border-base-300 shadow-sm">
                <div class="card-body p-5 gap-3">
                <div>
                    <p class="text-xs font-semibold uppercase text-gray-700">{{ detailLabels.secondary }}</p>
                    <p class="text-3xl font-extrabold text-primary">{{ listing.price }}</p>
                </div>

                <BaseTooltip
                    :text="listing.category === 'Jobs' ? 'Start a conversation with this recruiter' : 'Start a conversation with this provider'"
                    position="left"
                    wrapper-class="w-full"
                    >
                    <button
                        type="button"
                        class="btn btn-primary w-full gap-2"
                        @click="handleMessageSeller"
                    >
                        <span class="material-symbols-outlined text-[20px]">chat</span>
                        {{ listing.category === 'Jobs' ? 'Message Recruiter' : 'Message Provider Now' }}
                    </button>
                </BaseTooltip>

                <BaseTooltip
                  :text="isSaved ? 'Remove from favorites' : 'Save listing'"
                  shortcut="S"
                  position="left"
                  wrapper-class="w-full"
                >
                  <button
                      type="button"
                      class="btn btn-outline w-full gap-2"
                      :class="isSaved ? 'btn-error btn-soft' : ''"
                      :aria-pressed="isSaved"
                      @click="store.toggleSaveListing(listing.id)"
                  >
                      <span
                      class="material-symbols-outlined text-[20px]"
                      :class="{ 'material-symbols-filled animate-heart-pop': isSaved }"
                      >
                      favorite
                      </span>
                      {{ isSaved ? 'Saved to Favorites' : 'Save Listing' }}
                  </button>
                </BaseTooltip>

                <BaseTooltip
                    v-if="isOwner"
                    text="Edit listing details, photos, or status"
                    position="left"
                    wrapper-class="w-full"
                    >
                    <RouterLink
                        :to="{ name: 'edit-listing', params: { id: String(listing.id) } }"
                        class="btn btn-soft btn-sm w-full gap-1.5"
                    >
                        <span class="material-symbols-outlined text-[18px]">edit</span>
                        Edit Your Listing
                    </RouterLink>
                </BaseTooltip>

                <BaseTooltip text="Copy listing link to clipboard" position="left" wrapper-class="w-full">
                  <button type="button" class="btn btn-ghost btn-sm w-full gap-1.5" @click="shareListing">
                      <span class="material-symbols-outlined text-[18px]">share</span>
                      Share Listing
                  </button>
                </BaseTooltip>

                <!-- Poster Profile Group -->
                <template v-if="poster">
                  <div class="mt-1 border-t border-base-200 pt-4 space-y-2.5">
                    <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      {{ listing.category === 'Services' ? 'Service provider' : 'Listed by' }}
                    </p>

                    <BaseTooltip position="left" text="View profile and active listings" wrapper-class="w-full">
                        <RouterLink
                          :to="{ name: 'provider', params: { id: String(poster.id) } }"
                          class="group flex w-full items-center gap-3 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                        >
                          <div class="avatar shrink-0">
                            <div class="w-11 rounded-full border border-base-300 group-hover:border-primary/50 overflow-hidden bg-base-200 transition-colors">
                              <img v-if="poster.avatar" :src="poster.avatar" :alt="poster.name" />
                              <span
                                v-else
                                class="grid h-full w-full place-items-center bg-primary text-sm font-bold text-primary-content"
                              >
                                {{ poster.name.slice(0, 1).toUpperCase() }}
                              </span>
                            </div>
                          </div>
                          <div class="min-w-0 flex-1">
                            <div class="font-bold text-sm text-base-content group-hover:text-primary transition-colors inline-flex items-center gap-1 max-w-full">
                              <span class="truncate">{{ poster.name }}</span>
                              <span
                                v-if="poster.verified"
                                class="material-symbols-outlined material-symbols-filled text-[16px] text-emerald-600 shrink-0"
                                aria-label="Verified account"
                              >
                                verified
                              </span>
                            </div>
                            <p class="text-xs text-gray-700 truncate">
                              {{ poster.roleLabel }} · {{ poster.city }}
                            </p>
                            <p v-if="poster.rating !== null" class="mt-0.5 flex items-center gap-1 text-xs">
                              <span class="material-symbols-outlined material-symbols-filled text-[14px] text-warning">
                                star
                              </span>
                              <strong class="text-base-content">{{ poster.rating.toFixed(1) }}</strong>
                              <span class="text-gray-700">({{ poster.reviews }} reviews)</span>
                            </p>
                          </div>
                          <span
                            class="material-symbols-outlined text-[20px] text-base-content/40 group-hover:text-primary group-hover:translate-x-0.5 transition shrink-0"
                            aria-hidden="true"
                          >
                            chevron_right
                          </span>
                        </RouterLink>
                    </BaseTooltip>

                    <p class="flex items-center gap-1.5 text-xs text-gray-700 justify-center">
                      <span class="status status-success shrink-0"></span>
                      <span class="truncate">{{ poster.responseTime }}</span>
                    </p>
                  </div>
                </template>
                </div>
            </section>

            <!-- Safety Notice & Report Action (H5 / H10) -->
            <div class="space-y-2">
              <SafetyNotice
                v-if="listing.category === 'For Sale'"
                message="Never wire money before seeing the item or verifying its authenticity."
              />
              <SafetyNotice
                v-else-if="listing.category === 'Services'"
                message="Never wire money before meeting the provider in person, or verifying their credentials."
              />
              <SafetyNotice
                v-else
                message="Check the listing's details before making any transactions."
              />

              <BaseTooltip
                v-if="!isOwner"
                text="Flag a suspicious or inaccurate listing"
                position="left"
                wrapper-class="w-full"
              >
                <button
                  type="button"
                  class="btn btn-ghost btn-sm w-full gap-1.5 text-error hover:bg-error/10 font-medium"
                  @click="reportOpen = true"
                >
                  <span class="material-symbols-outlined text-[18px]">flag</span>
                  Report this listing
                </button>
              </BaseTooltip>
            </div>
            
            <!-- Safety Notice (H5 / H10) -->
            <SafetyNotice v-if="listing.category === 'For Sale'" message="Never wire money before seeing the item or verifying its authenticity." />
            <SafetyNotice v-if="listing.category === 'Services'" message="Never wire money before meeting the provider in person, or verifying their credentials." />
            <SafetyNotice v-else message="Check the listing's details before making any transactions." />
          </div>
        </aside>
      </div>

      <!-- Similar Listings (reusing ListingCard for H4 Consistency) -->
      <section v-if="relatedListings.length > 0" class="space-y-4 pt-4">
        <div class="flex items-end justify-between gap-3">
          <div>
            <p class="text-xs font-bold uppercase tracking-wide text-primary">
              More in {{ listing.category }}
            </p>
            <h2 class="text-2xl font-bold tracking-tight">Similar listings</h2>
          </div>
          <BaseTooltip :text="`Browse all ${listing.category.toLowerCase()} listings`" position="left">
            <RouterLink
                :to="{ path: '/services', query: { category: listing.category } }"
                class="btn btn-ghost btn-sm"
            >
                View all
            </RouterLink>
          </BaseTooltip>
        </div>
        <div v-reveal class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <ListingCard v-for="item in relatedListings" :key="item.id" :listing="item" />
        </div>
      </section>

      <ReportModal
        :open="reportOpen"
        target-type="listing"
        :target-id="listing.id"
        :target-title="listing.title"
        @close="reportOpen = false"
      />
    </template>
  </div>
</template>