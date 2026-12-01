<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseTooltip from './BaseTooltip.vue'
import BrandLogo from './BrandLogo.vue'
import Breadcrumbs from './Breadcrumbs.vue'
import { pageBreadcrumbsKey } from '../composables/pageBreadcrumbs'
import { useAppStore } from '../stores/useAppStore'
import CityDropdown from './CityDropdown.vue'

const route = useRoute()
const router = useRouter()
const store = useAppStore()
const pageBreadcrumbs = inject(pageBreadcrumbsKey)
const breadcrumbItems = computed(() => pageBreadcrumbs?.items.value ?? [])

const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')

watch(
  () => route.query.q,
  (val) => {
    searchQuery.value = typeof val === 'string' ? val : ''
  },
)

const isProvider = computed(() => store.currentUser.value?.role === 'provider')

function handleQuickRoleSwitch() {
  const user = store.currentUser.value
  if (!user) return

  const nextRole = user.role === 'provider' ? 'buyer' : 'provider'
  store.setCurrentUserRole(nextRole)
  closeActiveDropdown()

  if (nextRole === 'buyer' && (route.name === 'new-listing' || route.name === 'edit-listing')) {
    router.push('/dashboard')
  }
}

const userInitials = computed(() => {
  const name = store.currentUser.value?.name ?? 'Guest'
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

function handleSignOut() {
  store.logout()
  closeActiveDropdown()
  router.push('/login')
}

function closeActiveDropdown() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
}

</script>

<template>
  <header class="navbar sticky top-0 z-30 gap-2 border-b border-base-300 bg-base-100/95 backdrop-blur px-3 sm:px-6">
    <!-- Left: Mobile drawer trigger & logo -->
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <label
        for="app-drawer"
        class="btn btn-ghost btn-circle btn-sm lg:hidden"
        aria-label="Open navigation menu"
      >
        <span class="material-symbols-outlined">menu</span>
      </label>
      <RouterLink to="/" class="flex items-center lg:hidden" aria-label="Go to home page">
        <BrandLogo />
      </RouterLink>
      <Breadcrumbs
        :items="breadcrumbItems"
        class="min-w-0 flex-1 overflow-hidden"
      />
    </div>

    <!-- Right: Location, Post Ad, Unread Messages, Account / Demo Switcher -->
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
      <!-- City Selector -->
      <CityDropdown class="hidden md:block" />

      <!-- Accessibility Quick-Toggle -->
      <div class="dropdown dropdown-end">
        <button
          type="button"
          tabindex="0"
          class="btn btn-ghost btn-circle btn-sm"
          aria-label="Accessibility options"
          title="Accessibility options"
        >
          <span class="material-symbols-outlined text-[20px]">accessibility_new</span>
        </button>

        <div
          tabindex="0"
          class="dropdown-content mt-2 w-72 rounded-box border border-base-300 bg-base-100 p-3 shadow-lg z-40"
        >
          <p class="px-1 pb-2 text-xs font-bold uppercase tracking-wide text-base-content/70">
            Accessibility
          </p>
          <div class="divide-y divide-base-200">
            <label class="flex items-center justify-between gap-3 py-2.5 px-1 cursor-pointer">
              <span>
                <strong class="block text-sm">High-contrast mode</strong>
                <small class="block text-xs text-base-content/65">Stronger borders &amp; AAA contrast</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                class="toggle toggle-primary toggle-sm"
                aria-label="Toggle high-contrast mode"
                :aria-checked="store.state.accessibility.highContrast"
                :checked="store.state.accessibility.highContrast"
                @change="store.toggleHighContrast()"
              />
            </label>
            <label class="flex items-center justify-between gap-3 py-2.5 px-1 cursor-pointer">
              <span>
                <strong class="block text-sm">OpenDyslexic font</strong>
                <small class="block text-xs text-base-content/65">Weighted letters for easier reading</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                class="toggle toggle-primary toggle-sm"
                aria-label="Toggle OpenDyslexic font"
                :aria-checked="store.state.accessibility.dyslexicFont"
                :checked="store.state.accessibility.dyslexicFont"
                @change="store.toggleDyslexicFont()"
              />
            </label>
          </div>
        </div>
      </div>

      <!-- Post an Ad CTA (shows draft status indicator for H1/H3) -->
      <!-- <RouterLink
        v-if="store.isAuthenticated.value"
        to="/new-listing"
        class="btn btn-primary btn-sm hidden sm:inline-flex gap-1"
      >
        <span class="material-symbols-outlined text-[18px]">add</span>
        <span>{{ store.hasSavedDraft.value ? 'Resume Draft' : 'Post an Ad' }}</span>
      </RouterLink> -->

      <!-- Authenticated members see messages; guests use the login action -->
      <BaseTooltip v-if="store.isAuthenticated.value" text="Messages" position="bottom">
        <RouterLink
          to="/messaging"
          class="btn btn-ghost btn-circle indicator"
          aria-label="Messages"
        >
          <span
            v-if="store.totalUnreadMessages.value > 0"
            class="indicator-item badge badge-primary badge-xs font-bold"
          >
            {{ store.totalUnreadMessages.value }}
          </span>
          <span class="material-symbols-outlined text-[22px]">chat_bubble_outline</span>
        </RouterLink>
      </BaseTooltip>
      <BaseTooltip v-else text="Log in or create an account" position="bottom">
        <RouterLink
          to="/login"
          class="btn btn-ghost btn-sm gap-1.5 font-semibold"
        >
          <span class="material-symbols-outlined text-[18px]">login</span>
          <span class="hidden sm:inline">Log in / Sign up</span>
          <span class="sm:hidden">Log in</span>
        </RouterLink>
      </BaseTooltip>

      <!-- Account & Demo Persona Menu (H7) -->
      <div v-if="store.isAuthenticated.value" class="dropdown dropdown-end">
        <BaseTooltip text="Open profile and account menu" position="bottom">
          <button
            type="button"
            tabindex="0"
            class="btn btn-ghost btn-sm gap-2 px-1.5 rounded-full"
            aria-label="Open account menu"
          >
            <div class="avatar">
              <div class="w-8 rounded-full ring ring-base-300 ring-offset-1 overflow-hidden">
                <img
                  v-if="store.currentUser.value?.avatar"
                  :src="store.currentUser.value.avatar"
                  :alt="store.currentUser.value.name"
                />
                <span
                  v-else
                  class="grid h-full w-full place-items-center bg-primary text-xs font-bold text-primary-content"
                >
                  {{ userInitials }}
                </span>
              </div>
            </div>
            <span class="hidden xl:inline max-w-27.5 truncate text-sm font-semibold">
              {{ store.currentUser.value?.name ?? 'Guest' }}
            </span>
          </button>
        </BaseTooltip>

        <ul
          tabindex="0"
          class="menu dropdown-content mt-2 w-64 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg z-40"
        >
          <li class="px-3 py-2 pointer-events-none">
            <div class="flex flex-col items-start gap-0.5 p-0">
              <span class="font-bold text-sm">
                {{ store.currentUser.value?.name ?? 'Browsing as Guest' }}
              </span>
              <span class="text-xs text-base-content/60">
                {{
                  store.currentUser.value
                    ? `${store.currentUser.value.role === 'provider' ? 'Provider' : 'Buyer'} at ${store.currentUser.value.city}`
                    : 'Sign in to post or save preferences'
                }}
              </span>
            </div>
          </li>
          <div class="divider my-1"></div>

          <li>
            <RouterLink to="/dashboard" @click="closeActiveDropdown">
              <span class="material-symbols-outlined text-[18px]">dashboard</span>
              Dashboard & Saved ({{ store.savedListings.value.length }})
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/settings" @click="closeActiveDropdown">
              <span class="material-symbols-outlined text-[18px]">settings</span>
              Account Settings
            </RouterLink>
          </li>
          <li>
            <button type="button" class="font-medium" @click="handleQuickRoleSwitch">
              <span class="material-symbols-outlined text-[18px]">swap_horiz</span>
              {{ isProvider ? 'Switch to Buyer view' : 'Switch to Provider view' }}
            </button>
          </li>
          <li v-if="store.currentUser.value?.role === 'provider'">
            <RouterLink
              :to="{
                name: 'provider',
                params: {
                  id: String(store.currentUser.value.providerId ?? store.currentUser.value.id),
                },
              }"
              @click="closeActiveDropdown"
            >
              <span class="material-symbols-outlined text-[18px]">badge</span>
              Public Profile
            </RouterLink>
          </li>
          <div class="divider my-1"></div>
          <li>
            <RouterLink to="/help" @click="closeActiveDropdown">
              <span class="material-symbols-outlined text-[18px]">shield</span>
              Help & Safety Center
            </RouterLink>
          </li>

          <div class="divider my-1"></div>
          <li v-if="store.isAuthenticated.value">
            <button type="button" class="text-error" @click="handleSignOut">
              <span class="material-symbols-outlined text-[18px]">logout</span>
              Sign out
            </button>
          </li>
          <li v-else>
            <RouterLink to="/login" class="text-primary font-semibold" @click="closeActiveDropdown">
              <span class="material-symbols-outlined text-[18px]">login</span>
              Sign in / Create account
            </RouterLink>
          </li>
        </ul>
      </div>
    </div>
  </header>
</template>