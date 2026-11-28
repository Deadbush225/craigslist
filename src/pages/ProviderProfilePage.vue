<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '../components/BaseButton.vue'
import Breadcrumbs, { type BreadcrumbItem } from '../components/Breadcrumbs.vue'
import EmptyState from '../components/EmptyState.vue'
import ListingCard from '../components/ListingCard.vue'
import ReportModal from '../components/ReportModal.vue'
import { useAppStore } from '../stores/useAppStore'

const props = defineProps<{ id?: string }>()

const router = useRouter()
const store = useAppStore()

const activeGalleryIndex = ref(0)
const reportOpen = ref(false)

const provider = computed(() => {
  if (!props.id) return store.state.providers[0]
  return store.getProviderById(Number(props.id))
})

const providerListings = computed(() => {
  if (!provider.value) return []
  return store.activeListings.value.filter((item) => item.providerId === provider.value!.id)
})

const providerCredentials = computed(() => {
  if (!provider.value) return []
  const fromListings = [...new Set(providerListings.value.flatMap((l) => l.credentials))]
  if (fromListings.length > 0) return fromListings.slice(0, 4)
  return provider.value.verified ? ['Identity Verified', 'Background Checked'] : ['New Member']
})

const galleryItems = computed(() => {
  const fromListings = providerListings.value.slice(0, 4).map((l) => ({
    image: l.image,
    label: l.subcategory,
    caption: `${l.title} — ${l.location} (${l.price})`,
  }))

  if (fromListings.length >= 2) return fromListings

  return [
    {
      image: 'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=1200&q=80',
      label: 'Featured project',
      caption: 'Completed residential work across Metro Manila with documented finish quality.',
    },
    {
      image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
      label: 'Client delivery',
      caption: 'Delivered on schedule with transparent scoping and itemized billing.',
    },
    {
      image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
      label: 'Workspace setup',
      caption: 'Tailored around space constraints, lighting, and practical everyday use.',
    },
  ]
})

const activeGalleryItem = computed(() => galleryItems.value[activeGalleryIndex.value] ?? galleryItems.value[0]!)

const rateCard = computed(() => {
  if (!provider.value) return []
  if (providerListings.value.length > 0) {
    return providerListings.value.slice(0, 4).map((l) => ({
      service: l.title,
      scope: `${l.subcategory} · ${l.location}`,
      price: l.price,
      note: l.freeQuote ? 'Free quote available' : 'Upfront fixed rate',
    }))
  }
  return [
    { service: 'Initial consultation', scope: 'First 60 minutes', price: '₱550', note: 'Waived when booked' },
    { service: 'Standard service package', scope: 'Core scope', price: provider.value.price, note: 'Confirmed in chat' },
  ]
})

const coverageAreas = computed(() => {
  const listingCities = providerListings.value.map((l) => l.location)
  return [...new Set([provider.value?.city ?? 'Metro Manila', ...listingCities, 'Makati', 'Taguig / BGC', 'Quezon City'])].slice(0, 6)
})

const breadcrumbItems = computed<BreadcrumbItem[]>(() => [
  { label: 'Home', to: '/' },
  { label: 'Browse', to: '/services' },
  { label: provider.value?.name ?? 'Provider Not Found' },
])

function moveGallery(direction: number) {
  const len = galleryItems.value.length
  if (len <= 1) return
  activeGalleryIndex.value = (activeGalleryIndex.value + direction + len) % len
}

function handleMessageProvider() {
  if (!provider.value) return
  const firstListing = providerListings.value[0]
  if (firstListing) {
    const conv = store.openOrCreateConversationForListing(firstListing.id)
    router.push({
      path: '/messaging',
      query: {
        provider: String(provider.value.id),
        ...(conv ? { conversation: String(conv.id) } : {}),
      },
    })
  } else {
    router.push({ path: '/messaging', query: { provider: String(provider.value.id) } })
  }
}

watch(
  () => props.id,
  () => {
    activeGalleryIndex.value = 0
  },
)
</script>

<template>
  <div class="page-container">
    <Breadcrumbs :items="breadcrumbItems" />

    <EmptyState
      v-if="!provider"
      icon="person_off"
      title="Provider profile not found"
      description="We couldn't locate that provider. Browse active listings to discover verified pros near you."
      action-label="Browse listings"
      @action="router.push('/services')"
    />

    <template v-else>
      <!-- Hero Banner Card -->
      <section class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
        <div class="h-32 sm:h-40 bg-gradient-to-r from-primary/20 via-secondary/15 to-accent/15"></div>
        <div class="card-body pt-0 px-5 sm:px-7 pb-6">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-12">
            <div class="flex flex-col sm:flex-row sm:items-end gap-4">
              <div class="avatar">
                <div class="w-24 sm:w-28 rounded-full ring-4 ring-base-100 bg-base-200 shadow-md">
                  <img :src="provider.image" :alt="provider.name" />
                </div>
              </div>

              <div class="space-y-1.5 pb-1">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="cred in providerCredentials"
                    :key="cred"
                    class="badge badge-sm bg-success/10 text-success border-0 font-bold gap-1"
                  >
                    <span class="material-symbols-outlined material-symbols-filled text-[13px]">verified</span>
                    {{ cred }}
                  </span>
                </div>
                <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">{{ provider.name }}</h1>
                <p class="text-sm text-base-content/70">
                  {{ provider.role }} · {{ provider.city }} · Member since {{ provider.memberSince }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              <BaseButton @click="handleMessageProvider">
                <span class="material-symbols-outlined text-[18px]">chat</span>
                Message Provider
              </BaseButton>
              <BaseButton variant="secondary" to="/services">Back to listings</BaseButton>
            </div>
          </div>
        </div>
      </section>

      <!-- Main Profile Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)] gap-6">
        <div class="space-y-6 min-w-0">
          <!-- Verified Work Gallery -->
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 sm:p-6 gap-4">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <h2 class="card-title text-lg">Verified work gallery</h2>
                  <p class="text-sm text-base-content/65">Recent projects documented across Metro Manila</p>
                </div>
                <span class="badge badge-ghost font-semibold">
                  {{ activeGalleryIndex + 1 }} / {{ galleryItems.length }}
                </span>
              </div>

              <div class="relative h-72 sm:h-80 overflow-hidden rounded-box bg-base-200">
                <img
                  :src="activeGalleryItem.image"
                  :alt="activeGalleryItem.caption"
                  class="h-full w-full object-cover"
                />
                <div
                  class="absolute inset-x-3 bottom-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3 rounded-xl bg-neutral/85 p-3.5 text-neutral-content backdrop-blur-sm"
                >
                  <div>
                    <strong class="text-xs uppercase tracking-wider text-success">
                      {{ activeGalleryItem.label }}
                    </strong>
                    <p class="text-sm mt-0.5">{{ activeGalleryItem.caption }}</p>
                  </div>
                  <div v-if="galleryItems.length > 1" class="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      class="btn btn-circle btn-xs bg-base-100 text-base-content border-0"
                      aria-label="Previous gallery image"
                      @click="moveGallery(-1)"
                    >
                      <span class="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <button
                      type="button"
                      class="btn btn-circle btn-xs bg-base-100 text-base-content border-0"
                      aria-label="Next gallery image"
                      @click="moveGallery(1)"
                    >
                      <span class="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>
              </div>

              <div v-if="galleryItems.length > 1" class="grid grid-cols-4 gap-2">
                <button
                  v-for="(item, index) in galleryItems"
                  :key="`${item.image}-${index}`"
                  type="button"
                  class="h-16 overflow-hidden rounded-lg border-2 transition"
                  :class="
                    index === activeGalleryIndex
                      ? 'border-primary opacity-100'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  "
                  :aria-label="`Show gallery image ${index + 1}`"
                  @click="activeGalleryIndex = index"
                >
                  <img :src="item.image" :alt="item.label" class="h-full w-full object-cover" />
                </button>
              </div>
            </div>
          </section>

          <!-- Upfront Rate Card -->
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 sm:p-6 gap-4">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 class="card-title text-lg">Standard rate card & upfront pricing</h2>
                  <p class="text-sm text-base-content/65">Transparent Philippine Peso rates before work begins.</p>
                </div>
                <span class="badge bg-success/10 text-success border-0 font-bold">
                  Transparent PHP rates
                </span>
              </div>

              <div class="overflow-x-auto">
                <table class="table table-zebra text-sm">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Scope</th>
                      <th class="text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="rate in rateCard" :key="rate.service">
                      <td>
                        <div class="font-bold">{{ rate.service }}</div>
                        <div class="text-xs text-base-content/60">{{ rate.note }}</div>
                      </td>
                      <td class="text-base-content/75">{{ rate.scope }}</td>
                      <td class="text-right font-extrabold text-primary whitespace-nowrap">{{ rate.price }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p class="text-xs font-semibold text-success">
                Free quote consultation available. Senior citizen and PWD discounts honored on standard labor.
              </p>
            </div>
          </section>

          <!-- About & Stats -->
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 sm:p-6 gap-4">
              <h2 class="card-title text-lg">About {{ provider.name }}</h2>
              <p class="leading-7 text-base-content/75">{{ provider.bio }}</p>

              <div class="flex flex-wrap gap-2">
                <span
                  v-for="specialty in provider.specialties"
                  :key="specialty"
                  class="badge badge-primary badge-soft font-semibold py-3"
                >
                  {{ specialty }}
                </span>
              </div>

              <div class="stats stats-vertical sm:stats-horizontal border border-base-200 bg-base-200/40 w-full">
                <div class="stat py-3">
                  <div class="stat-title text-xs">Rating</div>
                  <div class="stat-value text-2xl flex items-center gap-1">
                    {{ provider.rating.toFixed(1) }}
                    <span class="material-symbols-outlined material-symbols-filled text-warning text-xl">star</span>
                  </div>
                </div>
                <div class="stat py-3">
                  <div class="stat-title text-xs">Verified Reviews</div>
                  <div class="stat-value text-2xl">{{ provider.reviews }}</div>
                </div>
                <div class="stat py-3">
                  <div class="stat-title text-xs">Completed Jobs</div>
                  <div class="stat-value text-2xl">{{ provider.completedJobs }}</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Sidebar -->
        <aside class="space-y-5">
          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 gap-4">
              <h3 class="card-title text-lg">Service details</h3>

              <dl class="space-y-3 text-sm">
                <div class="flex justify-between gap-2">
                  <dt class="text-base-content/60">Average response</dt>
                  <dd class="font-semibold text-right">{{ provider.responseTime.replace('Usually replies in ', '') }}</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-base-content/60">Operating hours</dt>
                  <dd class="font-semibold text-right">Mon–Sat, 8 AM–7 PM</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-base-content/60">Payments</dt>
                  <dd class="font-semibold text-right">Cash, GCash, Maya, Bank</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-base-content/60">Primary base</dt>
                  <dd class="font-semibold text-right">{{ provider.city }}</dd>
                </div>
              </dl>

              <div class="flex items-baseline justify-between border-t border-base-200 pt-3">
                <span class="text-xs font-semibold uppercase text-base-content/60">Starting rate</span>
                <strong class="text-2xl font-extrabold text-primary">{{ provider.price }}</strong>
              </div>

              <button
                type="button"
                class="btn btn-ghost btn-xs text-error justify-start gap-1"
                @click="reportOpen = true"
              >
                <span class="material-symbols-outlined text-[16px]">flag</span>
                Report provider profile
              </button>
            </div>
          </section>

          <section class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 gap-3">
              <div class="flex items-center justify-between">
                <h3 class="font-bold text-base">Service coverage</h3>
                <span class="badge badge-ghost badge-xs">NCR</span>
              </div>

              <div
                class="relative grid h-40 place-items-center overflow-hidden rounded-box border border-base-300 bg-primary/10"
                role="img"
                aria-label="Provider Metro Manila service coverage"
              >
                <div
                  class="absolute inset-0 opacity-40"
                  style="background-image: linear-gradient(32deg, transparent 47%, rgba(91,100,140,.22) 48%, rgba(91,100,140,.22) 52%, transparent 53%), linear-gradient(90deg, transparent 47%, rgba(91,100,140,.16) 48%, rgba(91,100,140,.16) 52%, transparent 53%); background-size: 64px 64px;"
                ></div>
                <div class="relative z-10 flex items-center gap-2 rounded-xl bg-base-100 px-3.5 py-2 shadow-md">
                  <span class="material-symbols-outlined text-primary text-2xl">location_on</span>
                  <div class="leading-tight">
                    <strong class="block text-xs">{{ provider.city }} Dispatch</strong>
                    <span class="text-[11px] font-bold text-success">Avg. 20–40 min arrival</span>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-1.5 pt-1">
                <span
                  v-for="area in coverageAreas"
                  :key="area"
                  class="badge badge-ghost badge-sm font-semibold"
                >
                  {{ area }}
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <!-- Provider's Active Listings -->
      <section v-if="providerListings.length > 0" class="space-y-4 pt-2">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">Active listings by {{ provider.name }}</h2>
          <p class="text-sm text-base-content/65">
            {{ providerListings.length }} verified {{ providerListings.length === 1 ? 'listing' : 'listings' }} available now.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <ListingCard v-for="item in providerListings" :key="item.id" :listing="item" />
        </div>
      </section>

      <ReportModal
        :open="reportOpen"
        target-type="provider"
        :target-id="provider.id"
        :target-title="provider.name"
        @close="reportOpen = false"
      />
    </template>
  </div>
</template>

<style scoped>
.profile-layout {
  max-width: 1200px;
}

.profile-hero {
  overflow: hidden;
  padding: 0;
}

.profile-cover {
  height: 160px;
  background: linear-gradient(135deg, #e8e3ff, #f3e6ff);
}

.profile-body {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 18px;
  padding: 0 24px 24px;
  margin-top: -34px;
}

.profile-summary {
  display: flex;
  align-items: end;
  gap: 18px;
}

.profile-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.status-chip {
  display: inline-flex;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(25, 176, 120, 0.1);
  color: #0c8d5b;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.status-chip--secondary {
  background: rgba(77, 70, 231, 0.08);
  color: var(--primary);
}

.profile-header__top {
  display: flex;
  align-items: center;
  gap: 18px;
}

.profile-avatar {
  width: 110px;
  height: 110px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid rgba(77, 70, 231, 0.1);
}

.profile-header__top h1 {
  margin: 6px 0 4px;
  font-size: clamp(2rem, 3vw, 3.1rem);
  letter-spacing: -0.06em;
}

.profile-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 18px;
}

.profile-content {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(280px, 0.55fr);
  gap: 20px;
  margin-top: 22px;
}

.profile-main {
  display: grid;
  gap: 20px;
}

.profile-section,
.profile-side,
.coverage-card {
  padding: 24px;
}

.profile-section > p {
  line-height: 1.8;
  color: var(--muted);
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}

.section-heading h2,
.section-heading h3 {
  margin: 0;
}

.section-heading p {
  margin: 6px 0 0;
  color: var(--muted);
  font-size: 0.86rem;
}

.counter,
.verified-label {
  padding: 6px 9px;
  border-radius: 6px;
  background: var(--surface-strong);
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 800;
  white-space: nowrap;
}

.verified-label {
  background: rgba(25, 176, 120, 0.12);
  color: #0c8d5b;
}

.gallery-feature {
  position: relative;
  height: 360px;
  overflow: hidden;
  border-radius: 10px;
  background: var(--surface-strong);
}

.gallery-feature > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery-caption {
  position: absolute;
  right: 16px;
  bottom: 16px;
  left: 16px;
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  border-radius: 8px;
  color: white;
  background: rgba(19, 27, 46, 0.88);
}

.gallery-caption strong {
  color: #6cf8bb;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.gallery-caption p {
  margin: 4px 0 0;
  font-size: 0.86rem;
}

.gallery-controls {
  display: flex;
  gap: 6px;
}

.gallery-controls button {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 6px;
  color: var(--ink);
  background: white;
  cursor: pointer;
  font-size: 1.1rem;
}

.gallery-thumbnails {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-top: 8px;
}

.gallery-thumbnails button {
  height: 68px;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 7px;
  opacity: 0.7;
  cursor: pointer;
}

.gallery-thumbnails button.is-active {
  border-color: var(--primary);
  opacity: 1;
}

.gallery-thumbnails img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.rate-table {
  display: grid;
  gap: 4px;
}

.rate-row {
  display: grid;
  grid-template-columns: 1.4fr 0.8fr 0.7fr;
  align-items: center;
  gap: 12px;
  padding: 13px 12px;
  border-radius: 7px;
  background: var(--surface);
}

.rate-row:nth-child(even) {
  background: var(--surface-strong);
}

.rate-row--header {
  color: var(--muted);
  background: var(--surface-strong) !important;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.rate-row strong {
  display: block;
}

.rate-row small {
  display: block;
  margin-top: 3px;
  color: var(--muted);
}

.rate-row > span {
  color: var(--muted);
  font-size: 0.82rem;
}

.rate-price {
  text-align: right;
  font-size: 1.05rem;
}

.rate-footnote {
  margin: 14px 0 0;
  color: #0c8d5b;
  font-size: 0.78rem;
  font-weight: 700;
}

.profile-sidebar {
  display: grid;
  align-content: start;
  gap: 20px;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 22px 0;
}

.tag {
  padding: 8px 12px;
  border-radius: 999px;
  background: var(--surface-strong);
  color: var(--primary);
  font-weight: 700;
  font-size: 0.8rem;
}

.stat-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  padding-top: 8px;
}

.stat-row strong {
  display: block;
  font-size: 1.5rem;
  letter-spacing: -0.04em;
}

.stat-row small {
  color: var(--muted);
}

.profile-side h3 {
  margin: 0;
  font-size: 1.4rem;
}

.detail-list {
  display: grid;
  gap: 14px;
  margin-top: 20px;
}

.detail-list div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.8rem;
}

.detail-list span {
  color: var(--muted);
}

.detail-list strong {
  text-align: right;
  font-size: 0.78rem;
}

.price-summary {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
}

.price-summary span {
  color: var(--muted);
  font-size: 0.8rem;
}

.price-summary strong {
  color: var(--primary);
  font-size: 1.55rem;
  letter-spacing: -0.05em;
}

.meta-list {
  list-style: none;
  padding: 0;
  margin: 16px 0 0;
  display: grid;
  gap: 10px;
  line-height: 1.7;
  color: var(--muted);
}

.coverage-card .section-heading {
  align-items: center;
}

.coverage-card h3 {
  font-size: 1.05rem;
}

.coverage-map {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  height: 175px;
  overflow: hidden;
  border-radius: 8px;
  background-color: #e8ecdf;
  background-image:
    linear-gradient(32deg, transparent 47%, rgba(255,255,255,.95) 48%, rgba(255,255,255,.95) 52%, transparent 53%),
    linear-gradient(145deg, transparent 42%, rgba(255,255,255,.9) 43%, rgba(255,255,255,.9) 47%, transparent 48%),
    repeating-linear-gradient(0deg, transparent 0 28px, rgba(166,185,153,.28) 29px 31px);
}

.coverage-map__marker {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid rgba(19, 27, 46, 0.08);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 20px rgba(19, 27, 46, 0.18);
}

.coverage-map__pin {
  color: oklch(var(--p));
  font-size: 28px;
}

.coverage-map > div {
  padding: 10px 14px;
  border-radius: 7px;
  text-align: center;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 3px 12px rgba(19, 27, 46, 0.16);
}

.coverage-map strong,
.coverage-map span {
  display: block;
}

.coverage-map strong {
  font-size: 0.78rem;
}

.coverage-map span {
  margin-top: 4px;
  color: #0c8d5b;
  font-size: 0.8rem;
  font-weight: 800;
}

.coverage-label {
  display: block;
  margin-top: 16px;
  color: var(--muted);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.coverage-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.coverage-tags span {
  padding: 6px 8px;
  border-radius: 5px;
  background: var(--surface-strong);
  color: var(--ink);
  font-size: 0.72rem;
  font-weight: 700;
}

@media (max-width: 980px) {
  .profile-content {
    grid-template-columns: 1fr;
  }

  .profile-body {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 620px) {
  .profile-section,
  .profile-side,
  .coverage-card {
    padding: 18px;
  }

  .gallery-feature {
    height: 300px;
  }

  .gallery-caption {
    align-items: flex-start;
    flex-direction: column;
  }

  .rate-row {
    grid-template-columns: 1fr 1fr;
  }

  .rate-row--header {
    display: none;
  }

  .rate-price {
    text-align: left;
  }
}
</style>
