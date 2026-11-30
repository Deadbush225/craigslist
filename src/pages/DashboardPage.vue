<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BaseTooltip from '../components/BaseTooltip.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import { useAppStore } from '../stores/useAppStore'
import type { Listing, ListingStatus } from '../types/models'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'

usePageBreadcrumbs([{ label: 'Home', to: '/' }, { label: 'Dashboard' }])

const router = useRouter()
const store = useAppStore()

const isBuyer = computed(() => store.currentUser.value?.role === 'buyer')
const activeTab = ref<'listings' | 'saved' | 'activity'>(isBuyer.value ? 'saved' : 'listings')
const statusFilter = ref<'all' | ListingStatus>('all')

watch(isBuyer, (buyer) => {
  if (buyer && activeTab.value === 'listings') activeTab.value = 'saved'
})

const activeMyListingsCount = computed(
  () => store.myListings.value.filter((l) => l.status === 'active').length,
)

const totalViews = computed(() =>
  store.myListings.value.reduce((sum, l) => sum + (l.views ?? 0), 0),
)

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

function statusBadgeClass(status: ListingStatus): string {
  switch (status) {
    case 'active':
      return 'badge-success'
    case 'paused':
      return 'badge-warning'
    case 'draft':
      return 'badge-ghost'
    default:
      return 'badge-neutral'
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
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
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
  <div class="p-8 space-y-8 sm:space-y-8">
    <!-- Guest Gate -->
    <EmptyState
      v-if="!store.isAuthenticated.value"
      icon="account_circle"
      title="Sign in to view your Dashboard"
      description="Manage your published listings, saved drafts, and favorites from one place."
      action-label="Sign in as Demo Provider (Angela)"
      @action="store.switchDemoUser(store.state.users[0]?.id ?? null)"
    >
      <RouterLink to="/login?redirect=/dashboard" class="btn btn-outline btn-sm">
        Open Sign In Page
      </RouterLink>
    </EmptyState>

    <template v-else>
      <!-- Header -->
      <section class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span class="text-xs font-bold uppercase tracking-wide text-primary">
            {{ store.currentUser.value?.role === 'provider' ? 'Provider Dashboard' : 'Member Dashboard' }}
          </span>
          <h1 class="mt-1 text-2xl sm:text-4xl font-extrabold tracking-tight">
            Hello, {{ store.currentUser.value?.name }}
          </h1>
          <p class="text-sm text-base-content/65 mt-0.5">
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
      <section v-if="!isBuyer && activeTab === 'listings'" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="status in (['all', 'active', 'paused', 'draft'] as const)"
              :key="status"
              type="button"
              class="btn btn-xs rounded-full capitalize"
              :class="statusFilter === status ? 'btn-primary' : 'btn-outline border-base-300 bg-base-100'"
              @click="statusFilter = status"
            >
              {{ status }}
            </button>
          </div>
          <span class="text-xs text-base-content/60">
            Showing {{ filteredMyListings.length }} of {{ store.myListings.value.length }} listings
          </span>
        </div>

        <EmptyState
          v-if="filteredMyListings.length === 0"
          icon="post_add"
          :title="statusFilter === 'all' ? 'No listings posted yet' : `No ${statusFilter} listings`"
          description="Post your first service, item, or apartment rental and manage visibility anytime."
          action-label="Post an Ad"
          @action="router.push('/new-listing')"
        />

        <div v-else class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="table table-zebra">
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Status</th>
                  <th>Views</th>
                  <th class="text-right">Price</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <TransitionGroup name="list-item" tag="tbody">
                <tr v-for="listing in filteredMyListings" :key="listing.id">
                  <td>
                    <div class="flex items-center gap-3 min-w-55">
                      <img
                        :src="listing.image"
                        :alt="listing.title"
                        class="h-12 w-12 rounded-lg object-cover shrink-0 bg-base-200"
                      />
                      <div class="min-w-0">
                        <RouterLink
                          :to="{ name: 'listing-details', params: { id: String(listing.id) } }"
                          class="font-bold hover:text-primary line-clamp-1"
                        >
                          {{ listing.title }}
                        </RouterLink>
                        <div class="text-xs text-base-content/60">
                          {{ listing.category }} · {{ listing.location }}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span class="badge badge-sm capitalize font-semibold" :class="statusBadgeClass(listing.status)">
                      {{ listing.status }}
                    </span>
                  </td>
                  <td class="text-sm font-medium">{{ listing.views }}</td>
                  <td class="text-right font-bold text-primary whitespace-nowrap">
                    {{ listing.price }}
                  </td>
                  <td>
                    <div class="flex items-center justify-end gap-1">
                      <BaseTooltip text="Edit listing details" position="top">
                        <RouterLink
                          :to="{ name: 'edit-listing', params: { id: String(listing.id) } }"
                          class="btn btn-ghost btn-xs"
                        >
                          <span class="material-symbols-outlined text-[17px]">edit</span>
                          Edit
                        </RouterLink>
                      </BaseTooltip>
                      <BaseTooltip
                        :text="listing.status === 'active' ? 'Hide from public browse' : 'Make listing visible again'"
                        position="top"
                      >
                        <button
                          type="button"
                          class="btn btn-ghost btn-xs"
                          @click="togglePause(listing)"
                        >
                          <span class="material-symbols-outlined text-[17px]">
                            {{ listing.status === 'active' ? 'pause_circle' : 'play_circle' }}
                          </span>
                          {{ listing.status === 'active' ? 'Pause' : 'Publish' }}
                        </button>
                      </BaseTooltip>
                      <BaseTooltip text="Delete listing" position="top">
                        <button
                          type="button"
                          class="btn btn-ghost btn-xs text-error"
                          aria-label="Delete listing"
                          @click="handleDelete(listing)"
                        >
                          <span class="material-symbols-outlined text-[17px]">delete</span>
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
                      <img :src="conv.image" :alt="conv.name" />
                    </div>
                  </div>
                  <div class="min-w-0">
                    <p class="font-bold text-sm truncate">{{ conv.name }}</p>
                    <p class="text-xs text-base-content/65 truncate">{{ conv.preview }}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span v-if="conv.unread > 0" class="badge badge-primary badge-xs font-bold">
                    {{ conv.unread }}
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