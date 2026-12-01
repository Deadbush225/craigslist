<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import BaseTooltip from './BaseTooltip.vue'
import type { Listing } from '../types/models'
import { useAppStore } from '../stores/useAppStore'

const props = withDefaults(
  defineProps<{
    listing: Listing
    showStatus?: boolean
  }>(),
  {
    showStatus: false,
  },
)

const router = useRouter()
const store = useAppStore()

const isSaved = computed(() => store.isListingSaved(props.listing.id))

const relativeDate = computed(() => {
  if (!props.listing.createdAt) return 'Recently'
  const diffMs = Date.now() - new Date(props.listing.createdAt).getTime()
  const hours = Math.max(1, Math.floor(diffMs / 3_600_000))
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Yesterday'
  return `${days}d ago`
})

const statusBadgeClass = computed(() => {
  switch (props.listing.status) {
    case 'active':
      return 'badge-success'
    case 'paused':
      return 'badge-warning'
    case 'draft':
      return 'badge-ghost'
    default:
      return 'badge-neutral'
  }
})

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'

function handleImageError(event: Event) {
  const img = event.target as HTMLImageElement | null
  if (!img || img.dataset.fallbackApplied === 'true') return
  img.dataset.fallbackApplied = 'true'
  img.src = FALLBACK_IMAGE
}

function handleToggleSave() {
  store.toggleSaveListing(props.listing.id)
}

function handleMessage() {
  const conv = store.openOrCreateConversationForListing(props.listing.id)
  router.push({
    path: '/messaging',
    query: {
      listing: String(props.listing.id),
      ...(conv ? { conversation: String(conv.id) } : {}),
    },
  })
}
</script>

<template>
  <article
    class="card relative group bg-base-100 border border-base-300/70 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-primary/35 flex flex-col"
  >
    <figure class="relative h-52 bg-base-200">
      <div class="h-full w-full overflow-hidden rounded-t-box">
        <img
          :src="listing.image"
          :alt="listing.title"
          loading="lazy"
          class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          @error="handleImageError"
        />
      </div>

      <div class="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 pointer-events-none">
        <span class="badge badge-neutral badge-sm font-semibold shadow-sm">{{ listing.badge }}</span>
        <span
          v-if="showStatus"
          class="badge badge-sm capitalize font-semibold shadow-sm"
          :class="statusBadgeClass"
        >
          {{ listing.status }}
        </span>
      </div>

      <BaseTooltip
        :text="isSaved ? 'Remove from favorites' : 'Save to favorites'"
        position="bottom"
        wrapper-class="absolute right-3 top-3 z-20"
      >
        <button
          type="button"
          class="btn btn-circle btn-sm bg-base-100/90 hover:bg-base-100 border-0 shadow-sm"
          :class="isSaved ? 'text-error' : 'text-base-content/70'"
          :aria-label="isSaved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`"
          :aria-pressed="isSaved"
          @click="handleToggleSave"
        >
          <span
            class="material-symbols-outlined text-[20px]"
            :class="{ 'material-symbols-filled animate-heart-pop': isSaved }"
          >
            favorite
          </span>
        </button>
      </BaseTooltip>
    </figure>

    <div class="card-body flex-1 gap-2.5 p-4">
      <div class="flex items-center justify-between gap-2 text-xs font-semibold text-base-content/60">
        <span class="uppercase tracking-wide">{{ listing.category }}</span>
        <span class="inline-flex items-center gap-1 truncate">
          <span class="material-symbols-outlined text-[14px]">location_on</span>
          {{ listing.location }}
        </span>
      </div>

      <h3 class="card-title text-base leading-snug">
        <RouterLink
          :to="{ name: 'listing-details', params: { id: String(listing.id) } }"
          class="group-hover:text-primary transition-colors after:absolute after:inset-0 after:z-10 after:rounded-box after:content-['']"
        >
          <span class="line-clamp-2">{{ listing.title }}</span>
        </RouterLink>
      </h3>

      <p class="text-sm text-base-content/70 line-clamp-2">{{ listing.description }}</p>

      <div class="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <BaseTooltip
          v-if="listing.verified"
          text="Identity and credentials verified"
          position="top"
          wrapper-class="relative z-20"
        >
          <span class="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 font-semibold text-success">
            <span class="material-symbols-outlined text-[14px] material-symbols-filled">verified</span>
            Verified
          </span>
        </BaseTooltip>
        <span
          v-if="listing.freeQuote"
          class="inline-flex items-center gap-1 rounded-full bg-base-200 px-2 py-0.5 font-medium text-base-content/75"
        >
          Free quote
        </span>
        <span class="ml-auto text-base-content/50">{{ relativeDate }}</span>
      </div>

      <div class="mt-auto flex items-center justify-between gap-3 border-t border-base-200 pt-3">
        <div class="flex items-center gap-1 text-sm">
          <span class="material-symbols-outlined material-symbols-filled text-[18px] text-warning">
            star
          </span>
          <strong class="text-base-content">{{ listing.rating.toFixed(1) }}</strong>
          <small class="text-base-content/60">({{ listing.reviews }})</small>
        </div>

        <div class="flex items-center gap-2">
          <div class="text-base font-extrabold text-primary">{{ listing.price }}</div>
          <BaseTooltip text="Start a conversation" position="left" wrapper-class="relative z-20">
            <button
              type="button"
              class="btn btn-primary btn-sm btn-circle"
              :aria-label="
                listing.category === 'Jobs'
                  ? `Message recruiter about ${listing.title}`
                  : `Message seller about ${listing.title}`
              "
              @click="handleMessage"
            >
              <span class="material-symbols-outlined text-[18px]">chat</span>
            </button>
          </BaseTooltip>
        </div>
      </div>
    </div>
  </article>
</template>