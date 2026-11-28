<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/AppFooter.vue'
import AppNavbar from './components/AppNavbar.vue'
import BrandLogo from './components/BrandLogo.vue'
import ConfirmModal from './components/ConfirmModal.vue'
import ToastContainer from './components/ToastContainer.vue'
import { useAppStore } from './stores/useAppStore'

const route = useRoute()
const store = useAppStore()
const drawerOpen = ref(false)

// Auto-close mobile drawer on route change (H3/H4)
watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
  },
)

async function handleResetDemo() {
  const confirmed = await store.askConfirm({
    title: 'Reset demo data?',
    message:
      'Restore default listings, chats, drafts, and accounts to their clean starting state?',
    confirmText: 'Reset Now',
    cancelText: 'Cancel',
    tone: 'warning',
  })

  if (confirmed) {
    store.resetDemoData()
    drawerOpen.value = false
  }
}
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

    <div class="drawer-content page-shell flex flex-col min-h-screen w-full">
      <AppNavbar />

      <main class="main-content flex-1">
        <RouterView />
      </main>

      <AppFooter />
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
          <li>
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

          <li class="menu-title mt-4">Account</li>
          <li>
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
          <li>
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
          <li>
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

        <!-- Demo Persistence Status Footer -->
        <div class="mt-4 rounded-box border border-base-300 bg-base-200/70 p-3 text-xs space-y-2">
          <div class="flex items-center justify-between font-semibold">
            <span class="inline-flex items-center gap-1 text-success">
              <span class="material-symbols-outlined text-[15px]">cloud_done</span>
              Local state active
            </span>
            <span class="text-base-content/50">{{ store.state.listings.length }} ads</span>
          </div>
          <button
            type="button"
            class="btn btn-outline btn-xs w-full gap-1"
            @click="handleResetDemo"
          >
            <span class="material-symbols-outlined text-[15px]">restart_alt</span>
            Reset Demo Data
          </button>
        </div>
      </div>
    </aside>

    <!-- Global Feedback & Guardrails -->
    <ToastContainer />
    <ConfirmModal />
  </div>
</template>