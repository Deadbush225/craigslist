<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from './BrandLogo.vue'
import Breadcrumbs from './Breadcrumbs.vue'
import { metroCities } from '../data/mockData'
import { pageBreadcrumbsKey } from '../composables/pageBreadcrumbs'
import { useAppStore } from '../stores/useAppStore'

const route = useRoute()
const router = useRouter()
const store = useAppStore()
const pageBreadcrumbs = inject(pageBreadcrumbsKey)
const breadcrumbItems = computed(() => pageBreadcrumbs?.items.value ?? [])

const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const searchFocused = ref(false)
const searchInputRef = ref<HTMLInputElement | null>(null)

watch(
  () => route.query.q,
  (val) => {
    searchQuery.value = typeof val === 'string' ? val : ''
  },
)

const userInitials = computed(() => {
  const name = store.currentUser.value?.name ?? 'Guest'
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

function submitSearch(term?: string) {
  const query = (term ?? searchQuery.value).trim()
  searchQuery.value = query
  searchFocused.value = false
  if (query) {
    store.addRecentSearch(query)
  }
  router.push({
    path: '/services',
    query: {
      ...(query ? { q: query } : {}),
      ...(store.state.selectedCity !== 'All Metro Manila'
        ? { location: store.state.selectedCity }
        : {}),
    },
  })
}

function clearSearch() {
  searchQuery.value = ''
  searchInputRef.value?.focus()
}

function handleSearchBlur() {
  window.setTimeout(() => (searchFocused.value = false), 160)
}

function handleCitySelect(city: string) {
  store.setSelectedCity(city)
  if (route.path === '/services') {
    router.replace({
      path: '/services',
      query: {
        ...route.query,
        location: city === 'All Metro Manila' ? undefined : city,
      },
    })
  }
  closeActiveDropdown()
}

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

function handleGlobalKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  const isTyping =
    target?.tagName === 'INPUT' ||
    target?.tagName === 'TEXTAREA' ||
    target?.tagName === 'SELECT' ||
    target?.isContentEditable

  if (e.key === '/' && !isTyping) {
    e.preventDefault()
    searchInputRef.value?.focus()
  } else if (e.key === 'Escape' && searchFocused.value) {
    searchFocused.value = false
    searchInputRef.value?.blur()
  }
}

onMounted(() => window.addEventListener('keydown', handleGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleGlobalKeydown))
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
        v-if="breadcrumbItems.length"
        :items="breadcrumbItems"
        class="min-w-0 flex-1 overflow-x-auto"
      />
    </div>

    <!-- Right: Location, Post Ad, Unread Messages, Account / Demo Switcher -->
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
      <!-- City Selector -->
      <div class="dropdown dropdown-end hidden md:block">
        <button
          type="button"
          tabindex="0"
          class="btn btn-ghost btn-sm gap-1 font-medium"
          aria-label="Choose location"
        >
          <span class="material-symbols-outlined text-[18px] text-primary">location_on</span>
          <span class="max-w-27.5 truncate">{{ store.state.selectedCity }}</span>
          <span class="material-symbols-outlined text-[16px]">expand_more</span>
        </button>
        <ul
          tabindex="0"
          class="menu dropdown-content mt-2 max-h-72 w-52 flex-nowrap overflow-y-auto rounded-box border border-base-300 bg-base-100 p-2 shadow-lg z-40"
        >
          <li class="menu-title text-xs">Metro Manila area</li>
          <li v-for="city in metroCities" :key="city">
            <button
              type="button"
              :class="{ 'menu-active': store.state.selectedCity === city }"
              @click="handleCitySelect(city)"
            >
              {{ city }}
            </button>
          </li>
        </ul>
      </div>

      <!-- Post an Ad CTA (shows draft status indicator for H1/H3) -->
      <RouterLink
        v-if="store.isAuthenticated.value"
        to="/new-listing"
        class="btn btn-primary btn-sm hidden sm:inline-flex gap-1"
      >
        <span class="material-symbols-outlined text-[18px]">add</span>
        <span>{{ store.hasSavedDraft.value ? 'Resume Draft' : 'Post an Ad' }}</span>
      </RouterLink>

      <!-- Authenticated members see messages; guests use the login action -->
      <RouterLink
        v-if="store.isAuthenticated.value"
        to="/messaging"
        class="btn btn-ghost btn-circle btn-sm indicator"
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
      <RouterLink
        v-else
        to="/login"
        class="btn btn-ghost btn-sm gap-1.5 font-semibold"
      >
        <span class="material-symbols-outlined text-[18px]">login</span>
        <span class="hidden sm:inline">Log in / Sign up</span>
        <span class="sm:hidden">Log in</span>
      </RouterLink>

      <!-- Account & Demo Persona Menu (H7) -->
      <div v-if="store.isAuthenticated.value" class="dropdown dropdown-end">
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
                    ? `${store.currentUser.value.role === 'provider' ? 'Provider' : 'Buyer'} · ${store.currentUser.value.city}`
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
          <li v-if="store.currentUser.value?.providerId">
            <RouterLink
              :to="`/provider/${store.currentUser.value.providerId}`"
              @click="closeActiveDropdown"
            >
              <span class="material-symbols-outlined text-[18px]">badge</span>
              Public Provider Profile
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/settings" @click="closeActiveDropdown">
              <span class="material-symbols-outlined text-[18px]">settings</span>
              Account Settings
            </RouterLink>
          </li>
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