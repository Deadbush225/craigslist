<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from './BrandLogo.vue'
import { metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'

const route = useRoute()
const router = useRouter()
const store = useAppStore()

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

function handleSwitchUser(userId: number | null) {
  store.switchDemoUser(userId)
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
    <div class="flex items-center gap-2 shrink-0">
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
    </div>

    <!-- Center: Global Search (H6 Recognition + H7 Shortcut '/') -->
    <div class="relative flex-1 max-w-xl">
      <form class="relative flex items-center" @submit.prevent="submitSearch()">
        <span
          class="material-symbols-outlined pointer-events-none absolute left-3 text-[20px] text-base-content/50"
        >
          search
        </span>
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="search"
          placeholder="Search services, apartments, items, or jobs..."
          class="input input-bordered input-sm sm:input-md w-full pl-10 pr-16 bg-base-200/60 focus:bg-base-100"
          aria-label="Search listings"
          @focus="searchFocused = true"
          @blur="handleSearchBlur"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="btn btn-ghost btn-xs btn-circle absolute right-10"
          aria-label="Clear search"
          @mousedown.prevent="clearSearch"
        >
          <span class="material-symbols-outlined text-[16px]">close</span>
        </button>
        <kbd
          v-else
          class="kbd kbd-xs pointer-events-none absolute right-3 hidden sm:inline-flex text-base-content/50"
          title="Press / to search"
        >
          /
        </kbd>
      </form>

      <!-- Recent Searches Dropdown (H6) -->
      <div
        v-if="searchFocused && store.state.recentSearches.length > 0"
        class="absolute left-0 right-0 top-full mt-1.5 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg z-40"
      >
        <div class="flex items-center justify-between px-2 py-1 text-xs font-semibold text-base-content/60">
          <span>Recent searches</span>
          <button
            type="button"
            class="link link-hover text-xs"
            @mousedown.prevent="store.clearRecentSearches()"
          >
            Clear all
          </button>
        </div>
        <ul class="menu menu-sm p-0">
          <li v-for="term in store.state.recentSearches" :key="term">
            <div class="flex items-center justify-between gap-2 py-1.5">
              <button
                type="button"
                class="flex flex-1 items-center gap-2 text-left"
                @mousedown.prevent="submitSearch(term)"
              >
                <span class="material-symbols-outlined text-[16px] text-base-content/50">history</span>
                <span>{{ term }}</span>
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs btn-circle"
                :aria-label="`Remove ${term} from recent searches`"
                @mousedown.prevent="store.removeRecentSearch(term)"
              >
                <span class="material-symbols-outlined text-[14px]">close</span>
              </button>
            </div>
          </li>
        </ul>
      </div>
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
          <span class="max-w-[110px] truncate">{{ store.state.selectedCity }}</span>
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
      <RouterLink to="/new-listing" class="btn btn-primary btn-sm hidden sm:inline-flex gap-1">
        <span class="material-symbols-outlined text-[18px]">add</span>
        <span>{{ store.hasSavedDraft.value ? 'Resume Draft' : 'Post an Ad' }}</span>
      </RouterLink>

      <!-- Messages Icon with Live Unread Count (H1) -->
      <RouterLink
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

      <!-- Account & Demo Persona Menu (H7) -->
      <div class="dropdown dropdown-end">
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
          <span class="hidden xl:inline max-w-[110px] truncate text-sm font-semibold">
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
          <li class="menu-title text-[11px]">Quick Demo Persona (HCI Testing)</li>
          <li v-for="user in store.state.users.slice(0, 2)" :key="user.id">
            <button
              type="button"
              :class="{ 'menu-active': store.state.currentUserId === user.id }"
              @click="handleSwitchUser(user.id)"
            >
              <span class="material-symbols-outlined text-[18px]">
                {{ user.role === 'provider' ? 'engineering' : 'person' }}
              </span>
              <span class="truncate">{{ user.name }} ({{ user.role }})</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              :class="{ 'menu-active': store.state.currentUserId === null }"
              @click="handleSwitchUser(null)"
            >
              <span class="material-symbols-outlined text-[18px]">person_off</span>
              Browse as Guest
            </button>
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