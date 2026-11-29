<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/AppFooter.vue'
import AppNavbar from './components/AppNavbar.vue'
import BrandLogo from './components/BrandLogo.vue'
import ConfirmModal from './components/ConfirmModal.vue'
import ToastContainer from './components/ToastContainer.vue'
import { providePageBreadcrumbs } from './composables/pageBreadcrumbs'
import { useAppStore } from './stores/useAppStore'

const route = useRoute()
const store = useAppStore()
const drawerOpen = ref(false)
const footerRef = ref<HTMLElement | null>(null)
const footerVisible = ref(false)
let footerObserver: IntersectionObserver | null = null

providePageBreadcrumbs()

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
  },
)

// Observe the footer wrapper whenever it mounts/unmounts across routes
watch(
  footerRef,
  (el) => {
    footerObserver?.disconnect()
    footerObserver = null
    footerVisible.value = false

    if (!el) return

    footerObserver = new IntersectionObserver(
      ([entry]) => {
        footerVisible.value = Boolean(entry?.isIntersecting)
      },
      { threshold: 0.15 },
    )
    footerObserver.observe(el)
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  footerObserver?.disconnect()
})
</script>

<template>
  <div class="drawer lg:drawer-open min-h-screen bg-base-200" data-theme="light">
    <input
      id="app-drawer"
      v-model="drawerOpen"
      type="checkbox"
      class="drawer-toggle"
      aria-label="Toggle navigation"
    />

    <div class="drawer-content page-shell flex flex-col min-h-dvh w-full">
      <AppNavbar />

      <main class="main-content min-h-[calc(100dvh-4rem)]">
        <RouterView />
      </main>

      <div
        ref="footerRef"
        class="transition-all duration-300 ease-out motion-reduce:transition-none motion-reduce:transform-none"
        :class="
          footerVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-3 pointer-events-none'
        "
      >
        <AppFooter />
      </div>
    </div>

    <aside class="drawer-side z-40">
      <label for="app-drawer" aria-label="Close navigation" class="drawer-overlay"></label>
      <div class="flex w-64 min-h-full flex-col border-r border-base-300 bg-base-100 p-4">
        <RouterLink to="/" class="mb-4 mt-2 flex items-center gap-2 px-2" aria-label="Go to home page">
          <BrandLogo subtitle="Metro Manila" />
        </RouterLink>

        <ul class="menu w-full gap-1 flex-1">
          <li class="menu-title">Browse</li>
          <li>
            <RouterLink to="/" exact-active-class="menu-active">
              <span class="material-symbols-outlined">home</span>
              Home
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/services" active-class="menu-active">
              <span class="material-symbols-outlined">explore</span>
              Browse Listings
            </RouterLink>
          </li>
          <li v-if="store.isAuthenticated.value">
            <RouterLink to="/messaging" active-class="menu-active" class="justify-between">
              <span class="flex items-center gap-2">
                <span class="material-symbols-outlined">chat_bubble</span>
                Messages
              </span>
              <span
                v-if="store.totalUnreadMessages.value > 0"
                class="badge badge-primary badge-sm font-bold"
              >
                {{ store.totalUnreadMessages.value }}
              </span>
            </RouterLink>
          </li>

          <li v-if="store.isAuthenticated.value" class="menu-title mt-4">Account</li>
          <li v-if="store.isAuthenticated.value">
            <RouterLink to="/dashboard" active-class="menu-active" class="justify-between">
              <span class="flex items-center gap-2">
                <span class="material-symbols-outlined">dashboard</span>
                Dashboard
              </span>
              <span
                v-if="store.savedListings.value.length > 0"
                class="badge badge-ghost badge-sm"
                title="Saved listings"
              >
                {{ store.savedListings.value.length }}
              </span>
            </RouterLink>
          </li>
          <li v-if="store.isAuthenticated.value">
            <RouterLink to="/new-listing" active-class="menu-active" class="justify-between">
              <span class="flex items-center gap-2">
                <span class="material-symbols-outlined">add_box</span>
                Post an Ad
              </span>
              <span v-if="store.hasSavedDraft.value" class="badge badge-warning badge-xs">
                Draft
              </span>
            </RouterLink>
          </li>
          <li v-if="store.isAuthenticated.value">
            <RouterLink to="/settings" active-class="menu-active">
              <span class="material-symbols-outlined">settings</span>
              Account Settings
            </RouterLink>
          </li>

          <li class="menu-title mt-4">Support</li>
          <li>
            <RouterLink to="/help" active-class="menu-active">
              <span class="material-symbols-outlined">shield</span>
              Help & Safety
            </RouterLink>
          </li>
        </ul>
      </div>
    </aside>

    <!-- Global Feedback & Guardrails -->
    <ToastContainer />
    <ConfirmModal />
  </div>
</template>