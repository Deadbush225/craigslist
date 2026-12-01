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

const statusPillStyle = computed<{ pill: string; dot: string }>(() => {
  switch (props.listing.status) {
    case 'active':
      return {
        pill: 'border-emerald-500/30 bg-emerald-50/95 text-emerald-900',
        dot: 'bg-emerald-600',
      }
    case 'paused':
      return {
        pill: 'border-amber-500/35 bg-amber-50/95 text-amber-900',
        dot: 'bg-amber-600',
      }
    case 'draft':
      return {
        pill: 'border-base-300/90 bg-base-100/95 text-base-content/80',
        dot: 'bg-base-content/45',
      }
    default:
      return {
        pill: 'border-base-300/90 bg-base-100/95 text-base-content/80',
        dot: 'bg-base-content/40',
      }
  }
})

const isOwner = computed(() => {
  const user = store.currentUser.value
  if (!user) return false
  return (
    props.listing.ownerId === user.id ||
    (user.providerId !== undefined && props.listing.providerId === user.providerId)
  )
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
        <span
          class="inline-flex items-center rounded-full border border-base-300/80 bg-base-100/95 px-2.5 py-0.5 text-xs font-semibold text-base-content shadow-sm backdrop-blur-xs"
        >
          {{ listing.badge }}
        </span>
        <span
          v-if="showStatus"
          class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize shadow-sm backdrop-blur-xs"
          :class="statusPillStyle.pill"
        >
          <span class="h-1.5 w-1.5 rounded-full shrink-0" :class="statusPillStyle.dot"></span>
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
      <div class="flex items-center justify-between gap-2 text-xs font-semibold text-base-content/80">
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

      <p class="text-sm text-base-content/80 line-clamp-2">{{ listing.description }}</p>

      <div class="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <BaseTooltip
          v-if="listing.verified"
          text="Identity and credentials verified"
          position="top"
          wrapper-class="relative z-20"
        >
          <span
            class="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-900"
          >
            <span class="material-symbols-outlined material-symbols-filled text-[14px] text-emerald-600">
              verified
            </span>
            Verified
          </span>
        </BaseTooltip>
        <span
          v-if="listing.freeQuote"
          class="inline-flex items-center rounded-full border border-base-300 bg-base-200/80 px-2.5 py-0.5 font-medium text-base-content/80"
        >
          Free quote
        </span>
        <span class="ml-auto text-base-content/80">{{ relativeDate }}</span>
      </div>

      <div class="mt-auto flex items-center justify-between gap-3 border-t border-base-200 pt-3">
        <div v-if="listing.reviews > 0 && listing.rating > 0" class="flex items-center gap-1 text-sm">
          <span class="material-symbols-outlined material-symbols-filled text-[18px] text-warning">
            star
          </span>
          <strong class="text-base-content">{{ listing.rating.toFixed(1) }}</strong>
          <small class="text-gray-700">({{ listing.reviews }})</small>
        </div>
        <span v-else class="text-xs font-medium text-gray-500">No reviews yet</span>

        <div class="flex items-center gap-2">
          <div class="text-base font-extrabold text-primary">{{ listing.price }}</div>
          <BaseTooltip
            v-if="!isOwner"
            text="Start a conversation"
            position="left"
            wrapper-class="relative z-20"
          >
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