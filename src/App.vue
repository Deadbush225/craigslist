<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import craigslistLogo from './assets/logo.png'
import AppFooter from './components/AppFooter.vue'
import AppNavbar from './components/AppNavbar.vue'
import BrandLogo from './components/BrandLogo.vue'
import BaseTooltip from './components/BaseTooltip.vue'
import ConfirmModal from './components/ConfirmModal.vue'
import ToastContainer from './components/ToastContainer.vue'
import { providePageBreadcrumbs } from './composables/pageBreadcrumbs'
import { useKeyboardShortcuts } from './composables/useKeyboardShortcuts'
import { useAppStore } from './stores/useAppStore'

const route = useRoute()
const store = useAppStore()
const drawerOpen = ref(false)
const manualCollapsed = ref(false)
const sidebarCollapsed = ref(false)
const footerRef = ref<HTMLElement | null>(null)
const footerVisible = ref(false)
let footerObserver: IntersectionObserver | null = null

providePageBreadcrumbs()
useKeyboardShortcuts(toggleSidebar)

function handleEscape() {
  drawerOpen.value = false
}

onMounted(() => window.addEventListener('app:escape', handleEscape))

const isAuthRoute = computed(() => {
  const path = route.path.toLowerCase()
  const name = String(route.name ?? '').toLowerCase()
  return (
    ['/login', '/signin', '/sign-in', '/signup', '/sign-up', '/register'].includes(path) ||
    ['login', 'signin', 'signup', 'register'].includes(name)
  )
})

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  if (!isAuthRoute.value) {
    manualCollapsed.value = sidebarCollapsed.value
  }
}

watch(
  isAuthRoute,
  (onAuth) => {
    sidebarCollapsed.value = onAuth ? true : manualCollapsed.value
  },
  { immediate: true },
)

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
  window.removeEventListener('app:escape', handleEscape)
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
      <div
        class="flex min-h-full flex-col border-r border-base-300 bg-base-100 px-3 py-4 transition-[width] duration-300 ease-out"
        :class="sidebarCollapsed ? 'w-64 lg:w-20' : 'w-64'"
      >
        <!-- Vertical Scroll Logo Transition -->
        <RouterLink
          to="/"
          class="relative mb-4 mt-2 block h-11 w-full overflow-hidden shrink-0"
          aria-label="Go to home page"
        >
          <!-- Full BrandLogo: swipes up on collapse, scrolls down on expand -->
          <div
            class="absolute inset-0 flex items-center px-2 transition-all duration-300 ease-out motion-reduce:transition-none"
            :class="
              sidebarCollapsed
                ? 'lg:-translate-y-full lg:opacity-0 lg:pointer-events-none'
                : 'translate-y-0 opacity-100'
            "
          >
            <BrandLogo subtitle="Metro Manila" class="whitespace-nowrap" />
          </div>

          <!-- Compact Icon Logo: scrolls into view on collapse, rolls down on expand -->
          <div
            class="absolute inset-0 hidden lg:flex items-center justify-center transition-all duration-300 ease-out motion-reduce:transition-none"
            :class="
              sidebarCollapsed
                ? 'translate-y-0 opacity-100'
                : 'translate-y-full opacity-0 pointer-events-none'
            "
          >
            <img
              :src="craigslistLogo"
              alt="Craigslist"
              class="h-9 w-9 object-contain shrink-0"
            />
          </div>
        </RouterLink>

        <!-- Navigation Menu (constrained with min-w-0 so active pills and titles never clip) -->
        <ul class="menu p-0 w-full min-w-0 gap-1 flex-1 *:w-full *:min-w-0">
          <li
            class="menu-title whitespace-nowrap px-4 transition-[padding,font-size] duration-300 ease-out"
            :class="{ 'lg:px-1 lg:text-[11px]': sidebarCollapsed }"
            >
            Browse
          </li>
          <BaseTooltip wrapper-tag="li" wrapper-class="w-full min-w-0" text="Home" position="right" :disabled="!sidebarCollapsed">
            <RouterLink
              to="/"
              exact-active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="material-symbols-outlined shrink-0 text-[24px] leading-none">home</span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Home
              </span>
            </RouterLink>
          </BaseTooltip>
          <BaseTooltip wrapper-tag="li" wrapper-class="w-full min-w-0" text="Browse Listings" position="right" :disabled="!sidebarCollapsed">
            <RouterLink
              to="/services"
              active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="material-symbols-outlined shrink-0 text-[24px] leading-none">explore</span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Browse Listings
              </span>
            </RouterLink>
          </BaseTooltip>
          <BaseTooltip
            v-if="store.isAuthenticated.value"
            wrapper-tag="li"
            wrapper-class="w-full min-w-0"
            text="Messages"
            position="right"
            :disabled="!sidebarCollapsed"
          >
            <RouterLink
              to="/messaging"
              active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="relative inline-flex shrink-0">
                <span class="material-symbols-outlined text-[24px] leading-none">chat_bubble</span>
                <span
                  v-if="sidebarCollapsed && store.totalUnreadMessages.value > 0"
                  class="hidden lg:block absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary"
                ></span>
              </span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Messages
              </span>
              <span
                v-if="store.totalUnreadMessages.value > 0"
                class="badge badge-primary badge-sm font-bold ml-auto shrink-0 transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                {{ store.totalUnreadMessages.value }}
              </span>
            </RouterLink>
          </BaseTooltip>

          <li
            v-if="store.isAuthenticated.value"
            class="menu-title mt-4 whitespace-nowrap px-4 transition-[padding,font-size] duration-300 ease-out"
            :class="{ 'lg:px-1 lg:text-[11px]': sidebarCollapsed }"
            >
            Account
            </li>
          <BaseTooltip
            v-if="store.isAuthenticated.value"
            wrapper-tag="li"
            wrapper-class="w-full min-w-0"
            text="Dashboard"
            position="right"
            :disabled="!sidebarCollapsed"
          >
            <RouterLink
              to="/dashboard"
              active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="material-symbols-outlined shrink-0 text-[24px] leading-none">dashboard</span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Dashboard
              </span>
              <span
                v-if="store.savedListings.value.length > 0"
                class="badge badge-ghost badge-sm ml-auto shrink-0 transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
                title="Saved listings"
              >
                {{ store.savedListings.value.length }}
              </span>
            </RouterLink>
          </BaseTooltip>
          <BaseTooltip
            v-if="store.isAuthenticated.value && store.currentUser.value?.role !== 'buyer'"
            wrapper-tag="li"
            wrapper-class="w-full min-w-0"
            text="Post an Ad"
            shortcut="N"
            position="right"
            :disabled="!sidebarCollapsed"
          >
            <RouterLink
              to="/new-listing"
              active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="material-symbols-outlined shrink-0 text-[24px] leading-none">add_box</span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Post an Ad
              </span>
              <span
                v-if="store.hasSavedDraft.value"
                class="badge badge-warning badge-xs ml-auto shrink-0 transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Draft
              </span>
            </RouterLink>
          </BaseTooltip>
          <BaseTooltip
            v-if="store.isAuthenticated.value"
            wrapper-tag="li"
            wrapper-class="w-full min-w-0"
            text="Account Settings"
            position="right"
            :disabled="!sidebarCollapsed"
          >
            <RouterLink
              to="/settings"
              active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="material-symbols-outlined shrink-0 text-[24px] leading-none">settings</span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Account Settings
              </span>
            </RouterLink>
          </BaseTooltip>

          <li
            class="menu-title mt-4 whitespace-nowrap px-4 transition-[padding,font-size] duration-300 ease-out"
            :class="{ 'lg:px-1 lg:text-[11px]': sidebarCollapsed }"
            >
            Support
            </li>
          <BaseTooltip wrapper-tag="li" wrapper-class="w-full min-w-0" text="Help & Safety" shortcut="?" position="right" :disabled="!sidebarCollapsed">
            <RouterLink
              to="/help"
              active-class="menu-active"
              class="flex w-full min-w-0 items-center gap-3 whitespace-nowrap px-4"
            >
              <span class="material-symbols-outlined shrink-0 text-[24px] leading-none">shield</span>
              <span
                class="transition-opacity duration-150"
                :class="sidebarCollapsed ? 'lg:opacity-0 lg:pointer-events-none' : 'opacity-100'"
              >
                Help & Safety
              </span>
            </RouterLink>
          </BaseTooltip>
        </ul>

        <!-- Bottom-right desktop sidebar toggle -->
        <div class="mt-auto pt-3 border-t border-base-200 hidden lg:flex justify-end px-3">
          <BaseTooltip
            :text="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            shortcut="["
            position="left"
          >
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-square text-base-content/70 hover:text-base-content"
              :aria-label="sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'"
              :aria-expanded="!sidebarCollapsed"
              @click="toggleSidebar"
            >
              <span class="material-symbols-outlined text-[20px]">
                {{ sidebarCollapsed ? 'chevron_right' : 'chevron_left' }}
              </span>
            </button>
          </BaseTooltip>
        </div>
      </div>
    </aside>

    <!-- Global Feedback & Guardrails -->
    <ToastContainer />
    <ConfirmModal />
  </div>
</template>