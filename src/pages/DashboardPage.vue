<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BaseTooltip from '../components/BaseTooltip.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { useAppStore } from '../stores/useAppStore'
import type { Listing, ListingStatus } from '../types/models'

usePageBreadcrumbs([{ label: 'Home', to: '/' }, { label: 'Dashboard' }])

const router = useRouter()
const store = useAppStore()

const isBuyer = computed(() => store.currentUser.value?.role === 'buyer')
const activeTab = ref<'listings' | 'saved' | 'activity'>(isBuyer.value ? 'saved' : 'listings')
const statusFilter = ref<'all' | ListingStatus>('all')

watch(isBuyer, (buyer) => {
  if (buyer && activeTab.value === 'listings') activeTab.value = 'saved'
  else if (!buyer && activeTab.value === 'saved') activeTab.value = 'listings'
})

const activeMyListingsCount = computed(
  () => store.myListings.value.filter((l) => l.status === 'active').length,
)

const totalViews = computed(() =>
  store.myListings.value.reduce((sum, l) => sum + (l.views ?? 0), 0),
)

const statusCounts = computed(() => ({
  all: store.myListings.value.length,
  active: store.myListings.value.filter((l) => l.status === 'active').length,
  paused: store.myListings.value.filter((l) => l.status === 'paused').length,
  draft: store.myListings.value.filter((l) => l.status === 'draft').length,
}))

const filteredMyListings = computed(() => {
  if (statusFilter.value === 'all') return store.myListings.value
  return store.myListings.value.filter((l) => l.status === statusFilter.value)
})

const stats = computed(() => [
  ...(!isBuyer.value
    ? [
        {
          label: 'Active listings',
          value: String(activeMyListingsCount.value),
          desc: `${store.myListings.value.length} total managed`,
          icon: 'storefront',
        },
        {
          label: 'Total listing views',
          value: totalViews.value.toLocaleString(),
          desc: 'Across your ads',
          icon: 'visibility',
        },
      ]
    : []),
  {
    label: 'Unread messages',
    value: String(store.totalUnreadMessages.value),
    desc: `${store.myConversations.value.length} active threads`,
    icon: 'chat_bubble',
  },
  {
    label: 'Saved favorites',
    value: String(store.savedListings.value.length),
    desc: 'Synced in this browser',
    icon: 'favorite',
  },
])

function statusPillStyle(status: ListingStatus): { pill: string; dot: string } {
  switch (status) {
    case 'active':
      return {
        pill: 'bg-emerald-500/12 text-emerald-800 border-emerald-500/25',
        dot: 'bg-emerald-600',
      }
    case 'paused':
      return {
        pill: 'bg-amber-500/15 text-amber-800 border-amber-500/30',
        dot: 'bg-amber-600',
      }
    case 'draft':
      return {
        pill: 'bg-base-200 text-base-content/75 border-base-300',
        dot: 'bg-base-content/45',
      }
    default:
      return {
        pill: 'bg-base-200 text-base-content/70 border-base-300',
        dot: 'bg-base-content/40',
      }
  }
}

function togglePause(listing: Listing) {
  const nextStatus: ListingStatus = listing.status === 'active' ? 'paused' : 'active'
  store.setListingStatus(listing.id, nextStatus)
}

async function handleDelete(listing: Listing) {
  const confirmed = await store.askConfirm({
    title: `Delete "${listing.title}"?`,
    message:
      'This removes the listing from browse results. You can still click Undo right after deleting.',
    confirmText: 'Delete Listing',
    cancelText: 'Keep Listing',
    tone: 'danger',
  })

  if (confirmed) {
    store.deleteListing(listing.id)
  }
}

function exportCsvReport() {
  const rows = [
    ['ID', 'Title', 'Category', 'Location', 'Price', 'Status', 'Views'],
    ...store.myListings.value.map((l) => [
      String(l.id),
      `"${l.title.replace(/"/g, '""')}"`,
      l.category,
      l.location,
      `"${l.price}"`,
      l.status,
      String(l.views ?? 0),
    ]),
  ]

  const csv = rows.map((r) => r.join(',')).join('\n')
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'craigslist-listings-report.csv'
  link.click()
  URL.revokeObjectURL(url)
  store.showToast({ message: 'Exported listings report (CSV)', type: 'success' })
}
</script>

<template>
  <div class="p-8 pt-4! space-y-8 sm:space-y-8">
    <!-- Guest Gate -->
    <EmptyState
      v-if="!store.isAuthenticated.value"
      icon="account_circle"
      title="Sign in to view your Dashboard"
      description="Manage your published listings, saved drafts, and favorites from one place."
      action-label="Sign in as Demo Provider (Mike)"
      @action="store.switchDemoUser(store.state.users.find((u) => u.role === 'provider')?.id ?? null)"
    >
      <RouterLink to="/login?redirect=/dashboard" class="btn btn-outline btn-sm">
        Open Sign In Page
      </RouterLink>
    </EmptyState>

    <template v-else>
      <!-- Header -->
      <section class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 class="mt-1 text-2xl sm:text-4xl font-extrabold tracking-tight">
            Hello, {{ store.currentUser.value?.name }}
          </h1>
          <p class="text-sm text-base-content/65 mt-1.5">
            Track your ads, jump back into saved items, and stay on top of replies.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            v-if="store.myListings.value.length > 0"
            type="button"
            class="btn btn-outline btn-sm gap-1.5"
            @click="exportCsvReport"
          >
            <span class="material-symbols-outlined text-[18px]">download</span>
            Export CSV
          </button>
          <RouterLink v-if="!isBuyer" to="/new-listing" class="btn btn-primary btn-sm gap-1.5">
            <span class="material-symbols-outlined text-[18px]">add</span>
            {{ store.hasSavedDraft.value ? 'Resume Draft' : 'Post an Ad' }}
          </RouterLink>
        </div>
      </section>

      <!-- Unsaved Form Draft Reminder (H1 / H3) -->
      <div v-if="store.hasSavedDraft.value" class="alert alert-warning alert-soft text-sm">
        <span class="material-symbols-outlined">edit_note</span>
        <span>
          You have an unfinished ad draft
          <strong v-if="store.state.listingDraft.title">"{{ store.state.listingDraft.title }}"</strong>
          saved locally.
        </span>
        <RouterLink to="/new-listing" class="btn btn-xs btn-neutral">Continue editing</RouterLink>
      </div>

      <!-- Live Stat Cards -->
      <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          v-for="(stat, index) in stats"
          :key="stat.label"
          v-reveal="{ delay: index * 45 }"
          class="card bg-base-100 border border-base-300 shadow-sm"
        >
          <div class="card-body p-4 flex-row items-center justify-between gap-3">
            <div>
              <p class="text-xs font-semibold text-base-content/60">{{ stat.label }}</p>
              <p class="text-3xl font-extrabold mt-0.5">{{ stat.value }}</p>
              <p class="text-xs text-base-content/60 mt-0.5">{{ stat.desc }}</p>
            </div>
            <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <span class="material-symbols-outlined">{{ stat.icon }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Workspace Tabs -->
      <div role="tablist" class="tabs tabs-border border-b border-base-300">
        <button
          v-if="!isBuyer"
          type="button"
          role="tab"
          class="tab font-semibold gap-2"
          :class="{ 'tab-active text-primary': activeTab === 'listings' }"
          @click="activeTab = 'listings'"
        >
          <span class="material-symbols-outlined text-[18px]">inventory_2</span>
          My Listings ({{ store.myListings.value.length }})
        </button>
        <button
          type="button"
          role="tab"
          class="tab font-semibold gap-2"
          :class="{ 'tab-active text-primary': activeTab === 'saved' }"
          @click="activeTab = 'saved'"
        >
          <span class="material-symbols-outlined text-[18px]">favorite</span>
          Saved Favorites ({{ store.savedListings.value.length }})
        </button>
        <button
          type="button"
          role="tab"
          class="tab font-semibold gap-2"
          :class="{ 'tab-active text-primary': activeTab === 'activity' }"
          @click="activeTab = 'activity'"
        >
          <span class="material-symbols-outlined text-[18px]">notifications</span>
          Recent Activity
        </button>
      </div>

      <!-- Tab 1: My Listings -->
      <section v-if="!isBuyer && activeTab === 'listings'">
        <EmptyState
          v-if="store.myListings.value.length === 0"
          icon="post_add"
          title="No listings posted yet"
          description="Post your first service, item, or apartment rental and manage visibility anytime."
          action-label="Post an Ad"
          @action="router.push('/new-listing')"
        />

        <div v-else class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
          <!-- Integrated Filter Toolbar -->
          <div
            class="flex flex-wrap items-center justify-between gap-3 border-b border-base-200 bg-base-100 px-5 py-3.5"
          >
            <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter listings by status">
              <button
                v-for="status in (['all', 'active', 'paused', 'draft'] as const)"
                :key="status"
                type="button"
                class="btn btn-xs rounded-full capitalize gap-1"
                :class="
                  statusFilter === status
                    ? 'btn-primary'
                    : 'btn-outline border-base-300 bg-base-100 text-base-content/75'
                "
                @click="statusFilter = status"
              >
                <span>{{ status }}</span>
                <span class="opacity-70 tabular-nums">({{ statusCounts[status] }})</span>
              </button>
            </div>

            <span class="text-xs font-medium text-base-content/60 tabular-nums">
              Showing {{ filteredMyListings.length }} of {{ store.myListings.value.length }}
              {{ store.myListings.value.length === 1 ? 'listing' : 'listings' }}
            </span>
          </div>

          <!-- Filtered Empty State -->
          <div
            v-if="filteredMyListings.length === 0"
            class="px-6 py-12 text-center space-y-2.5"
          >
            <p class="text-sm font-semibold text-base-content/80">
              No {{ statusFilter }} listings found.
            </p>
            <p class="text-xs text-base-content/60">
              Switch back to view all of your managed ads or post a new listing.
            </p>
            <div class="pt-1">
              <button
                type="button"
                class="btn btn-ghost btn-xs text-primary"
                @click="statusFilter = 'all'"
              >
                Show all listings
              </button>
            </div>
          </div>

          <!-- Listings Table -->
          <div v-else class="overflow-x-auto">
            <table class="table w-full">
              <thead class="bg-base-200/60 border-b border-base-200">
                <tr class="text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  <th class="py-3.5 pl-5 pr-4 text-left">Listing</th>
                  <th class="w-36 px-3 py-3.5 text-center">Status</th>
                  <th class="w-28 px-3 py-3.5 text-center">Views</th>
                  <th class="w-36 px-3 py-3.5 text-center">Price</th>
                  <th class="w-52 pl-3 pr-5 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <TransitionGroup name="list-item" tag="tbody" class="divide-y divide-base-200">
                <tr
                  v-for="listing in filteredMyListings"
                  :key="listing.id"
                  class="hover:bg-base-200/40 transition-colors"
                >
                  <td class="py-3.5 pl-5 pr-4">
                    <div class="flex items-center gap-3.5 min-w-64">
                      <img
                        :src="listing.image"
                        :alt="listing.title"
                        class="h-12 w-16 rounded-lg border border-base-200 object-cover shrink-0 bg-base-200"
                      />
                      <div class="min-w-0 space-y-0.5">
                        <RouterLink
                          :to="{ name: 'listing-details', params: { id: String(listing.id) } }"
                          class="font-bold text-sm text-base-content hover:text-primary line-clamp-1 transition-colors"
                        >
                          {{ listing.title }}
                        </RouterLink>
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-base-content/60">
                          <span>{{ listing.category }} · {{ listing.location }}</span>
                          <span
                            v-if="listing.reviews > 0 && listing.rating > 0"
                            class="inline-flex items-center gap-0.5 font-medium text-base-content/75"
                          >
                            <span class="material-symbols-outlined material-symbols-filled text-[13px] text-warning">
                              star
                            </span>
                            {{ listing.rating.toFixed(1) }}
                            <span class="text-base-content/55 font-normal">({{ listing.reviews }})</span>
                          </span>
                          <span v-else class="text-base-content/50">· No reviews yet</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td class="px-3 py-3.5 text-center align-middle">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold capitalize whitespace-nowrap"
                      :class="statusPillStyle(listing.status).pill"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full shrink-0"
                        :class="statusPillStyle(listing.status).dot"
                      ></span>
                      {{ listing.status }}
                    </span>
                  </td>

                  <td class="px-3 py-3.5 text-center align-middle">
                    <span class="inline-flex items-center justify-center gap-1 text-sm font-medium text-base-content/80 tabular-nums">
                      <span class="material-symbols-outlined text-[15px] text-base-content/45">
                        visibility
                      </span>
                      {{ listing.views.toLocaleString() }}
                    </span>
                  </td>

                  <td class="px-3 py-3.5 text-center align-middle">
                    <span class="font-bold text-sm text-primary tabular-nums whitespace-nowrap">
                      {{ listing.price }}
                    </span>
                  </td>

                  <td class="pl-3 pr-5 py-3.5 text-center align-middle">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <BaseTooltip text="Edit listing details" position="top">
                        <RouterLink
                          :to="{ name: 'edit-listing', params: { id: String(listing.id) } }"
                          class="btn btn-ghost btn-xs gap-1"
                        >
                          <span class="material-symbols-outlined text-[16px]">edit</span>
                          Edit
                        </RouterLink>
                      </BaseTooltip>

                      <BaseTooltip
                        :text="listing.status === 'active' ? 'Hide from public browse' : 'Make listing visible again'"
                        position="top"
                      >
                        <button
                          type="button"
                          class="btn btn-ghost btn-xs gap-1"
                          @click="togglePause(listing)"
                        >
                          <span class="material-symbols-outlined text-[16px]">
                            {{ listing.status === 'active' ? 'pause_circle' : 'play_circle' }}
                          </span>
                          {{ listing.status === 'active' ? 'Pause' : 'Publish' }}
                        </button>
                      </BaseTooltip>

                      <BaseTooltip text="Delete listing" position="top">
                        <button
                          type="button"
                          class="btn btn-ghost btn-xs btn-square text-error hover:bg-error/10"
                          aria-label="Delete listing"
                          @click="handleDelete(listing)"
                        >
                          <span class="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </BaseTooltip>
                    </div>
                  </td>
                </tr>
              </TransitionGroup>
            </table>
          </div>
        </div>
      </section>

      <!-- Tab 2: Saved Favorites -->
      <section v-else-if="activeTab === 'saved'">
        <EmptyState
          v-if="store.savedListings.value.length === 0"
          icon="favorite_border"
          title="No saved listings yet"
          description="Tap the heart icon on any listing to keep track of items or pros you want to compare later."
          action-label="Browse listings"
          @action="router.push('/services')"
        />

        <TransitionGroup v-else name="list-item" tag="div" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <ListingCard
            v-for="listing in store.savedListings.value"
            :key="listing.id"
            :listing="listing"
          />
        </TransitionGroup>
      </section>

      <!-- Tab 3: Live Activity -->
      <section v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-5 gap-3">
            <div class="flex items-center justify-between">
              <h2 class="card-title text-lg">Recent messages</h2>
              <RouterLink to="/messaging" class="link link-primary text-xs font-semibold">
                Open Inbox
              </RouterLink>
            </div>

            <ul class="divide-y divide-base-200">
              <li
                v-for="conv in store.myConversations.value.slice(0, 5)"
                :key="conv.id"
                class="py-3 flex items-center justify-between gap-3"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <div class="avatar">
                    <div class="w-10 rounded-full">
                      <img
                        :src="store.getConversationPeer(conv).image"
                        :alt="store.getConversationPeer(conv).name"
                      />
                    </div>
                  </div>
                  <div class="min-w-0">
                    <p class="font-bold text-sm truncate">
                      {{ store.getConversationPeer(conv).name }}
                    </p>
                    <p class="text-xs text-base-content/65 truncate">{{ conv.preview }}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span
                    v-if="store.getUnreadCountForUser(conv) > 0"
                    class="badge badge-primary badge-xs font-bold"
                  >
                    {{ store.getUnreadCountForUser(conv) }}
                  </span>
                  <RouterLink
                    :to="{ path: '/messaging', query: { conversation: String(conv.id) } }"
                    class="btn btn-ghost btn-xs"
                  >
                    Reply
                  </RouterLink>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-5 gap-3">
            <div class="flex items-center justify-between">
              <h2 class="card-title text-lg">Safety reports submitted</h2>
              <RouterLink to="/help" class="link link-primary text-xs font-semibold">
                Safety Center
              </RouterLink>
            </div>

            <p v-if="store.state.reports.length === 0" class="text-sm text-base-content/60 py-6 text-center">
              No safety reports submitted from this browser.
            </p>
            <ul v-else class="divide-y divide-base-200">
              <li v-for="report in store.state.reports" :key="report.id" class="py-3 text-sm">
                <div class="flex items-center justify-between gap-2">
                  <strong class="truncate">{{ report.targetTitle }}</strong>
                  <span class="badge badge-warning badge-xs capitalize">{{ report.targetType }}</span>
                </div>
                <p class="text-xs text-base-content/70 mt-0.5">{{ report.reason }}</p>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>