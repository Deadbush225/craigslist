import { computed, reactive, ref, watch } from 'vue'
import {
  defaultFilterPresets,
  defaultUsers,
  emptyListingDraft,
  listings as seedListings,
  messages as seedConversations,
  providers as seedProviders,
} from '../data/mockData'
import type {
  CategoryName,
  ConfirmOptions,
  Conversation,
  ChatMessage,
  Listing,
  ListingDraft,
  ListingStatus,
  PersistedAppState,
  Provider,
  SafetyReport,
  SavedFilterPreset,
  ToastItem,
  ToastType,
  UserAccount,
} from '../types/models'

const STORAGE_KEY = 'craigslist_hci_state_v1'
const STATE_VERSION = 5
const PREVIOUS_STATE_VERSION = 2
const ADDED_LISTING_IDS = new Set([27, 28])
const ADDED_PROVIDER_IDS = new Set([4, 5])

const BROKEN_IMAGE_REPLACEMENTS: Record<string, string> = {
  'https://images.unsplash.com/photo-1600518464441-9306b1c0bd5c?auto=format&fit=crop&w=900&q=80':
    'https://images.unsplash.com/photo-1620455800201-7f00aeef12ed?auto=format&fit=crop&w=900&q=80',
}

function repairKnownBrokenImageUrl(url: string): string {
  return BROKEN_IMAGE_REPLACEMENTS[url] ?? url
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function createInitialState(): PersistedAppState {
  return {
    version: STATE_VERSION,
    currentUserId: null,
    users: deepClone(defaultUsers),
    selectedCity: 'All Metro Manila',
    accessibility: {
      highContrast: false,
      dyslexicFont: false,
    },
    listings: deepClone(seedListings),
    providers: deepClone(seedProviders),
    conversations: deepClone(seedConversations),
    savedListingIds: [1, 11, 15],
    recentlyViewedIds: [1, 2, 15],
    recentSearches: ['electrical repair', 'studio apartment', 'macbook'],
    savedFilterPresets: deepClone(defaultFilterPresets),
    listingDraft: deepClone(emptyListingDraft),
    reports: [],
    lastSavedAt: null,
  }
}

function loadStateFromStorage(): PersistedAppState {
  const fallback = createInitialState()
  if (typeof window === 'undefined') return fallback

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback

    const parsed = JSON.parse(raw) as Partial<PersistedAppState>
    if (parsed.version === PREVIOUS_STATE_VERSION) {
      const storedListings = parsed.listings ?? fallback.listings
      const storedProviders = parsed.providers ?? fallback.providers

      return {
        ...fallback,
        ...parsed,
        version: STATE_VERSION,
        listings: [
          ...storedListings,
          ...fallback.listings.filter(
            (listing) =>
              ADDED_LISTING_IDS.has(listing.id) &&
              !storedListings.some((stored) => stored.id === listing.id),
          ),
        ],
        providers: [
          ...storedProviders,
          ...fallback.providers.filter(
            (provider) =>
              ADDED_PROVIDER_IDS.has(provider.id) &&
              !storedProviders.some((stored) => stored.id === provider.id),
          ),
        ],
        listingDraft: {
          ...fallback.listingDraft,
          ...(parsed.listingDraft ?? {}),
        },
        accessibility: {
          ...fallback.accessibility,
          ...(parsed.accessibility ?? {}),
        },
      }
    }

    if (parsed.version !== STATE_VERSION) return fallback

    const repairedListings = (parsed.listings ?? fallback.listings).map((listing) => ({
      ...listing,
      image: repairKnownBrokenImageUrl(listing.image),
      gallery: listing.gallery?.map(repairKnownBrokenImageUrl),
    }))

    return {
      ...fallback,
      ...parsed,
      listings: repairedListings,
      listingDraft: {
        ...fallback.listingDraft,
        ...(parsed.listingDraft ?? {}),
      },
      accessibility: {
        ...fallback.accessibility,
        ...(parsed.accessibility ?? {}),
      },
    }
  } catch {
    return fallback
  }
}

const state = reactive<PersistedAppState>(loadStateFromStorage())

watch(
  () => state.accessibility,
  (accessibility) => {
    if (typeof document === 'undefined') return
    document.documentElement.setAttribute(
      'data-theme',
      accessibility.highContrast ? 'high-contrast' : 'light',
    )
    document.documentElement.classList.toggle('a11y-dyslexic', accessibility.dyslexicFont)
  },
  { immediate: true, deep: true },
)

// Transient UI feedback state (not persisted to localStorage)
const toasts = ref<ToastItem[]>([])
let nextToastId = 1
const toastTimers = new Map<number, number>()

const confirmState = reactive<{
  open: boolean
  options: ConfirmOptions
  resolve: ((result: boolean) => void) | null
}>({
  open: false,
  options: {
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    tone: 'primary',
  },
  resolve: null,
})

// Persist state changes to localStorage with safe error handling (H9)
let persistTimer: number | null = null
let suppressPersist = false

function flushStateToStorage() {
  if (typeof window === 'undefined' || suppressPersist) return
  try {
    state.lastSavedAt = new Date().toISOString()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    showToast({
      message: 'Browser storage is full. Try clearing old demo data or using smaller images.',
      type: 'error',
    })
  }
}

watch(
  () => state,
  () => {
    if (suppressPersist || typeof window === 'undefined') return
    if (persistTimer !== null) window.clearTimeout(persistTimer)
    persistTimer = window.setTimeout(flushStateToStorage, 120)
  },
  { deep: true },
)

function showToast(options: {
  message: string
  type?: ToastType
  actionLabel?: string
  onAction?: () => void
  duration?: number
}) {
  const duration = options.duration ?? (options.onAction ? 5500 : 3500)
  const duplicate = toasts.value.find((toast) => toast.message === options.message)
  if (duplicate) {
    duplicate.type = options.type ?? 'info'
    duplicate.actionLabel = options.actionLabel
    duplicate.onAction = options.onAction
    scheduleToastDismiss(duplicate.id, duration)
    return
  }
  const id = nextToastId++
  toasts.value.push({
    id,
    message: options.message,
    type: options.type ?? 'info',
    actionLabel: options.actionLabel,
    onAction: options.onAction,
  })
  if (toasts.value.length > 4) dismissToast(toasts.value[0]!.id)

  scheduleToastDismiss(id, duration)
}

function scheduleToastDismiss(id: number, duration: number) {
  if (typeof window === 'undefined') return
  const existingTimer = toastTimers.get(id)
  if (existingTimer !== undefined) window.clearTimeout(existingTimer)
  const timer = window.setTimeout(() => dismissToast(id), duration)
  toastTimers.set(id, timer)
}

function dismissToast(id: number) {
  const timer = toastTimers.get(id)
  if (timer !== undefined && typeof window !== 'undefined') {
    window.clearTimeout(timer)
    toastTimers.delete(id)
  }
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

function askConfirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    confirmState.options = {
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      tone: 'primary',
      ...options,
    }
    confirmState.resolve = resolve
    confirmState.open = true
  })
}

function resolveConfirm(accepted: boolean) {
  const resolver = confirmState.resolve
  confirmState.open = false
  confirmState.resolve = null
  if (resolver) resolver(accepted)
}

function formatPriceLabel(priceValue: number, unit: ListingDraft['priceUnit']): string {
  if (unit === 'negotiable' || priceValue <= 0) return 'Negotiable'
  const formatted = `₱${Math.round(priceValue).toLocaleString('en-PH')}`
  if (unit === '/h') return `${formatted}/h`
  if (unit === '/mo') return `${formatted}/mo`
  return formatted
}

function currentTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function useAppStore() {
  const currentUser = computed<UserAccount | null>(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
  )

  const isAuthenticated = computed(() => currentUser.value !== null)

  const activeListings = computed(() =>
    state.listings.filter((item) => item.status === 'active'),
  )

  const myListings = computed(() => {
    if (!currentUser.value) return []
    return state.listings.filter(
      (item) =>
        item.ownerId === currentUser.value!.id ||
        (currentUser.value!.providerId !== undefined &&
          item.providerId === currentUser.value!.providerId),
    )
  })

  const savedListings = computed(() =>
    state.savedListingIds
      .map((id) => state.listings.find((item) => item.id === id))
      .filter((item): item is Listing => Boolean(item)),
  )

  const recentlyViewedListings = computed(() =>
    state.recentlyViewedIds
      .map((id) => state.listings.find((item) => item.id === id))
      .filter((item): item is Listing => Boolean(item)),
  )

  const myConversations = computed(() => {
    const user = currentUser.value
    if (!user) return []
    return state.conversations.filter((conv) => {
        if (conv.ownerId === user.id) return true
        if (user.providerId !== undefined && conv.providerId === user.providerId) {
        // Show buyer-initiated threads to the provider only after the buyer sends a message
        return conv.thread.length > 0
        }
        return conv.ownerId === undefined && user.id !== 103 && user.id !== 104
    })
  })

    function getUnreadCountForUser(conv: Conversation, userId = currentUser.value?.id): number {
    if (!userId || conv.blocked || conv.unread <= 0) return 0
    if (conv.lastSenderId !== undefined && conv.lastSenderId === userId) return 0
    return conv.unread
    }

    const totalUnreadMessages = computed(() =>
    myConversations.value.reduce((sum, conv) => sum + getUnreadCountForUser(conv), 0),
    )

    function getConversationPeer(conv: Conversation) {
    const user = currentUser.value
    const isProviderSide =
        user?.providerId !== undefined &&
        conv.providerId === user.providerId &&
        conv.ownerId !== undefined &&
        conv.ownerId !== user.id

    if (isProviderSide) {
        const buyer = state.users.find((u) => u.id === conv.ownerId)
        if (buyer) {
        return {
            name: buyer.name,
            role: `Homeowner · ${buyer.city}`,
            image: buyer.avatar,
            profileId: buyer.id,
        }
        }
    }

    return {
        name: conv.name,
        role: conv.role,
        image: conv.image,
        profileId: conv.providerId ?? conv.ownerId,
    }
    }

    function isOwnMessage(message: ChatMessage, conv: Conversation): boolean {
    const user = currentUser.value
    if (!user) return message.from === 'me'
    if (message.senderId !== undefined) return message.senderId === user.id

    const isProviderSide =
        user.providerId !== undefined &&
        conv.providerId === user.providerId &&
        conv.ownerId !== undefined &&
        conv.ownerId !== user.id

    return isProviderSide ? message.from === 'them' : message.from === 'me'
    }

    const hasSavedDraft = computed(() =>
    Boolean(
      state.listingDraft.title.trim() ||
        state.listingDraft.description.trim() ||
        state.listingDraft.priceValue !== null,
    ),
  )

  function getListingById(id: number): Listing | undefined {
    return state.listings.find((l) => l.id === id)
  }

  function getProviderById(id: number): Provider | undefined {
    return state.providers.find((p) => p.id === id)
  }

  function isListingSaved(id: number): boolean {
    return state.savedListingIds.includes(id)
  }

  // Location & Accessibility
  function setSelectedCity(city: string) {
    state.selectedCity = city
    if (city !== 'All Metro Manila' && currentUser.value) {
      currentUser.value.city = city
      if (currentUser.value.providerId) {
        const provider = state.providers.find((p) => p.id === currentUser.value!.providerId)
        if (provider) provider.city = city
      }
    }
    showToast({ message: `Location set to ${city}`, type: 'info' })
  }

  function toggleHighContrast() {
    state.accessibility.highContrast = !state.accessibility.highContrast
    showToast({
      message: state.accessibility.highContrast
        ? 'High-contrast mode enabled'
        : 'High-contrast mode disabled',
      type: 'info',
    })
  }

  function toggleDyslexicFont() {
    state.accessibility.dyslexicFont = !state.accessibility.dyslexicFont
    showToast({
      message: state.accessibility.dyslexicFont
        ? 'OpenDyslexic font enabled'
        : 'OpenDyslexic font disabled',
      type: 'info',
    })
  }

  function resetAccessibility() {
    state.accessibility.highContrast = false
    state.accessibility.dyslexicFont = false
    showToast({ message: 'Accessibility settings reset to default', type: 'info' })
  }

  // Auth & Demo Personas
  function switchDemoUser(userId: number | null) {
    state.currentUserId = userId
    if (userId === null) {
      showToast({ message: 'Signed out', type: 'info' })
      return
    }
    const target = state.users.find((u) => u.id === userId)
    if (target) {
      showToast({ message: `Signed in as ${target.name}`, type: 'success' })
    }
  }

  function login(email: string, password: string): { ok: boolean; error?: string } {
    const normalized = email.trim().toLowerCase()
    const match = state.users.find((u) => u.email.toLowerCase() === normalized)
    if (!match) {
      return {
        ok: false,
        error: 'No account found with that email. Try a demo account below or create a new one.',
      }
    }
    if (match.password && match.password !== password) {
      return { ok: false, error: 'The password is incorrect. Please try again.' }
    }
    state.currentUserId = match.id
    showToast({ message: `Signed in as ${match.name}`, type: 'success' })
    return { ok: true }
  }

  function register(payload: {
    name: string
    email: string
    password: string
    city: string
    role: 'provider' | 'buyer'
  }): { ok: boolean; error?: string } {
    const normalizedEmail = payload.email.trim().toLowerCase()
    if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'An account with this email already exists. Try signing in instead.' }
    }

    const nextId = Math.max(100, ...state.users.map((u) => u.id)) + 1
    let newProviderId: number | undefined

    if (payload.role === 'provider') {
      newProviderId = Math.max(0, ...state.providers.map((p) => p.id)) + 1
      state.providers.push({
        id: newProviderId,
        name: payload.name.trim(),
        role: 'Local service provider',
        city: payload.city || 'Quezon City',
        rating: 5.0,
        reviews: 0,
        responseTime: 'Usually replies in 1 hour',
        completedJobs: 0,
        price: 'Flexible rates',
        bio: 'New local member on Craigslist HCI.',
        specialties: ['Local Services'],
        image: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
        verified: false,
        memberSince: String(new Date().getFullYear()),
      })
    }

    const newUser: UserAccount = {
      id: nextId,
      name: payload.name.trim(),
      email: normalizedEmail,
      password: payload.password,
      phone: '+63 917 000 0000',
      city: payload.city || 'Quezon City',
      role: payload.role,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      bio: '',
      verified: false,
      providerId: newProviderId,
      notifications: { messages: true, listingAlerts: true, safetyTips: true },
      privacy: { showPhone: false, showApproximateLocation: true },
    }

    state.users.push(newUser)
    state.currentUserId = newUser.id
    showToast({ message: `Signed in as ${newUser.name}`, type: 'success' })
    return { ok: true }
  }

  function logout() {
    state.currentUserId = null
    showToast({ message: 'Signed out', type: 'info' })
  }

  function updateCurrentUser(updates: Partial<UserAccount>) {
    const user = state.users.find((u) => u.id === state.currentUserId)
    if (!user) return
    Object.assign(user, updates)

    if (updates.city) {
      state.selectedCity = updates.city
    }

    // Keep linked provider card in sync
    if (user.providerId) {
      const provider = state.providers.find((p) => p.id === user.providerId)
      if (provider) {
        if (updates.name) provider.name = updates.name
        if (updates.city) provider.city = updates.city
        if (updates.bio !== undefined) provider.bio = updates.bio
        if (updates.avatar) provider.image = updates.avatar
      }
    }

    showToast({ message: 'Account settings saved', type: 'success' })
  }

  // Discovery: Saves, History, Recent Searches, Presets
  function toggleSaveListing(listingId: number) {
    const listing = getListingById(listingId)
    if (!listing) return

    const idx = state.savedListingIds.indexOf(listingId)
    if (idx >= 0) {
      state.savedListingIds.splice(idx, 1)
      showToast({
        message: 'Removed from favorites',
        type: 'info',
        actionLabel: 'Undo',
        onAction: () => {
          if (!state.savedListingIds.includes(listingId)) {
            state.savedListingIds.unshift(listingId)
          }
        },
      })
    } else {
      state.savedListingIds.unshift(listingId)
      showToast({ message: 'Saved to favorites', type: 'success' })
    }
  }

  function recordListingView(listingId: number) {
    const listing = getListingById(listingId)
    if (!listing) return
    listing.views = (listing.views ?? 0) + 1
    state.recentlyViewedIds = [
      listingId,
      ...state.recentlyViewedIds.filter((id) => id !== listingId),
    ].slice(0, 8)
  }

  function addRecentSearch(term: string) {
    const cleaned = term.trim()
    if (!cleaned) return
    state.recentSearches = [
      cleaned,
      ...state.recentSearches.filter((s) => s.toLowerCase() !== cleaned.toLowerCase()),
    ].slice(0, 6)
  }

  function removeRecentSearch(term: string) {
    state.recentSearches = state.recentSearches.filter((s) => s !== term)
  }

  function clearRecentSearches() {
    state.recentSearches = []
  }

  function saveFilterPreset(preset: Omit<SavedFilterPreset, 'id'>) {
    state.savedFilterPresets.unshift({
      ...preset,
      id: `preset-${Date.now()}`,
    })
    showToast({ message: `Saved preset "${preset.label}"`, type: 'success' })
  }

  function deleteFilterPreset(id: string) {
    state.savedFilterPresets = state.savedFilterPresets.filter((p) => p.id !== id)
    showToast({ message: 'Removed filter preset', type: 'info' })
  }

  // Listings CRUD + Drafts + Undo
  function saveListingDraft(partial: Partial<ListingDraft>) {
    Object.assign(state.listingDraft, partial, { savedAt: new Date().toISOString() })
  }

  function clearListingDraft() {
    Object.assign(state.listingDraft, deepClone(emptyListingDraft))
  }

  function createListing(input: {
    title: string
    category: CategoryName
    subcategory: string
    location: string
    priceValue: number
    priceUnit: ListingDraft['priceUnit']
    description: string
    image: string
    freeQuote: boolean
    credentials: string[]
    status?: ListingStatus
  }): Listing {
    const nextId = Math.max(0, ...state.listings.map((l) => l.id)) + 1
    const fallbackImage =
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'
    const imageUrl = input.image.trim() || fallbackImage

    const created: Listing = {
      id: nextId,
      ownerId: currentUser.value?.id,
      providerId: currentUser.value?.providerId,
      title: input.title.trim(),
      image: imageUrl,
      gallery: [imageUrl],
      price: formatPriceLabel(input.priceValue, input.priceUnit),
      priceValue: input.priceUnit === 'negotiable' ? 0 : Math.max(0, input.priceValue),
      category: input.category,
      subcategory: input.subcategory,
      location: input.location,
      rating: 0,
      reviews: 0,
      description: input.description.trim(),
      badge: input.status === 'draft' ? 'Draft' : 'New',
      freeQuote: input.freeQuote,
      credentials: input.credentials,
      status: input.status ?? 'active',
      verified: Boolean(currentUser.value?.verified),
      views: 1,
      createdAt: new Date().toISOString(),
    }

    state.listings.unshift(created)
    clearListingDraft()
    showToast({
      message:
        created.status === 'draft'
          ? 'Draft saved'
          : 'Listing published and now live',
      type: 'success',
    })
    return created
  }

  function updateListing(
    id: number,
    updates: {
      title: string
      category: CategoryName
      subcategory: string
      location: string
      priceValue: number
      priceUnit: ListingDraft['priceUnit']
      description: string
      image: string
      freeQuote: boolean
      credentials: string[]
    },
  ): Listing | null {
    const target = state.listings.find((l) => l.id === id)
    if (!target) return null

    target.title = updates.title.trim()
    target.category = updates.category
    target.subcategory = updates.subcategory
    target.location = updates.location
    target.priceValue = updates.priceUnit === 'negotiable' ? 0 : Math.max(0, updates.priceValue)
    target.price = formatPriceLabel(updates.priceValue, updates.priceUnit)
    target.description = updates.description.trim()
    if (updates.image.trim()) {
      target.image = updates.image.trim()
      target.gallery = [target.image, ...(target.gallery?.slice(1) ?? [])]
    }
    target.freeQuote = updates.freeQuote
    target.credentials = updates.credentials
    target.updatedAt = new Date().toISOString()

    showToast({ message: 'Listing updated', type: 'success' })
    return target
  }

  function setListingStatus(id: number, status: ListingStatus) {
    const target = state.listings.find((l) => l.id === id)
    if (!target) return
    const previous = target.status
    target.status = status
    target.updatedAt = new Date().toISOString()
    showToast({
      message: status === 'paused' ? 'Listing paused and hidden from browse' : 'Listing is now active',
      type: status === 'paused' ? 'warning' : 'success',
      actionLabel: 'Undo',
      onAction: () => {
        target.status = previous
      },
    })
  }

  function deleteListing(id: number) {
    const idx = state.listings.findIndex((l) => l.id === id)
    if (idx < 0) return

    const removed = deepClone(state.listings[idx]!)
    const wasSaved = state.savedListingIds.includes(id)
    state.listings.splice(idx, 1)
    state.savedListingIds = state.savedListingIds.filter((savedId) => savedId !== id)

    showToast({
      message: 'Listing deleted',
      type: 'warning',
      actionLabel: 'Undo',
      onAction: () => {
        state.listings.splice(idx, 0, removed)
        if (wasSaved && !state.savedListingIds.includes(id)) {
          state.savedListingIds.unshift(id)
        }
        showToast({ message: `Restored "${removed.title}"`, type: 'success' })
      },
    })
  }

  // Messaging
  function openOrCreateConversationForListing(listingId: number): Conversation | null {
    const listing = getListingById(listingId)
    if (!listing) return null

    const ownerId = currentUser.value?.id
    const existing = state.conversations.find(
      (c) => c.listingId === listingId && c.ownerId === ownerId,
    )
    if (existing) {
      markConversationRead(existing.id)
      return existing
    }

    const provider = listing.providerId ? getProviderById(listing.providerId) : undefined
    const nextId = Math.max(0, ...state.conversations.map((c) => c.id)) + 1

    const created: Conversation = {
      id: nextId,
      ownerId,
      name: provider?.name ?? `${listing.location} Seller`,
      role: provider?.role ?? `${listing.category} poster`,
      image:
        provider?.image ??
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      preview:
        ownerId === 103 && listing.category === 'Services' && listing.subcategory === 'Plumbing'
          ? `Contacting ${provider?.name ?? 'the plumbing provider'}`
          : `Started inquiry about ${listing.title}`,
      time: 'Just now',
      unread: 0,
      category: listing.category,
      contextTitle: listing.title,
      listingId: listing.id,
      providerId: provider?.id,
      online: true,
      thread:
        ownerId === 103 && listing.category === 'Services' && listing.subcategory === 'Plumbing'
          ? []
          : [
              {
                id: 1,
                from: 'them',
                text: `Hi! Thanks for checking out "${listing.title}" (${listing.price}). Let me know your preferred date or questions.`,
                time: currentTimeLabel(),
              },
            ],
    }

    state.conversations.unshift(created)
    showToast({ message: 'Conversation started', type: 'success' })
    return created
  }

  function addAutomatedReply(conversationId: number, text: string) {
  const conv = state.conversations.find((c) => c.id === conversationId)
  if (!conv || conv.blocked || conv.thread.some((message) => message.automated)) return

  const providerUser =
    conv.providerId !== undefined
      ? state.users.find((u) => u.providerId === conv.providerId)
      : undefined

  conv.thread.push({
    id: Math.max(0, ...conv.thread.map((message) => message.id)) + 1,
    from: 'them',
    senderId: providerUser?.id,
    text,
    time: currentTimeLabel(),
    automated: true,
  })
  // Keep conv.preview, conv.lastSenderId, and conv.unread pointing to Saul's real message
  conv.time = 'Just now'
}

function sendMessage(conversationId: number, text: string) {
  const cleaned = text.trim()
  if (!cleaned) return

  const conv = state.conversations.find((c) => c.id === conversationId)
  const uid = currentUser.value?.id
  if (!conv || conv.blocked) return

  const nextMsgId = Math.max(0, ...conv.thread.map((m) => m.id)) + 1
  conv.thread.push({
    id: nextMsgId,
    from: 'me',
    senderId: uid,
    text: cleaned,
    time: currentTimeLabel(),
  })
  conv.preview = cleaned
  conv.time = 'Just now'
  conv.unread = conv.lastSenderId === uid ? conv.unread + 1 : 1
  conv.lastSenderId = uid

  // Move updated conversation to top
  state.conversations = [conv, ...state.conversations.filter((c) => c.id !== conv.id)]
  showToast({ message: 'Message sent', type: 'success' })
}

function markConversationRead(conversationId: number) {
  const conv = state.conversations.find((c) => c.id === conversationId)
  const uid = currentUser.value?.id
  if (!conv) return
  // Only the recipient should clear the unread badge
  if (conv.lastSenderId !== undefined && conv.lastSenderId === uid) return
  conv.unread = 0
}

  function toggleBlockConversation(conversationId: number) {
    const conv = state.conversations.find((c) => c.id === conversationId)
    if (!conv) return
    conv.blocked = !conv.blocked
    showToast({
      message: conv.blocked ? 'User blocked' : 'User unblocked',
      type: conv.blocked ? 'warning' : 'info',
      actionLabel: 'Undo',
      onAction: () => {
        conv.blocked = !conv.blocked
      },
    })
  }

  function setCurrentUserRole(role: UserAccount['role']) {
    const user = currentUser.value
    if (!user || user.role === role) return

    user.role = role
    flushStateToStorage()
    showToast({
      message:
        role === 'provider'
          ? 'Switched to Provider view — posting and listing tools unlocked'
          : 'Switched to Buyer view — streamlined browsing and saved items',
      type: 'info',
    })
  }

  // Safety Reports
  function submitReport(payload: Omit<SafetyReport, 'id' | 'createdAt'>) {
    const nextId = Math.max(0, ...state.reports.map((r) => r.id)) + 1
    state.reports.unshift({
      ...payload,
      id: nextId,
      createdAt: new Date().toISOString(),
    })
    showToast({
      message: 'Report submitted. Thank you for keeping the community safe.',
      type: 'success',
    })
  }

  // Reset Demo Data (usability testing helper)
  function resetDemoData() {
    suppressPersist = true
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY)
    }
    const fresh = createInitialState()
    Object.assign(state, fresh)
    suppressPersist = false
    flushStateToStorage()
    showToast({ message: 'Demo data restored to defaults', type: 'success' })
  }




  return {
    state,
    toasts,
    confirmState,
    // Computed
    currentUser,
    isAuthenticated,
    activeListings,
    myListings,
    savedListings,
    recentlyViewedListings,
    myConversations,
    totalUnreadMessages,
    hasSavedDraft,
    // Lookups
    getListingById,
    getProviderById,
    isListingSaved,
    // Actions
    setSelectedCity,
    toggleHighContrast,
    toggleDyslexicFont,
    resetAccessibility,
    switchDemoUser,
    login,
    register,
    logout,
    updateCurrentUser,
    toggleSaveListing,
    recordListingView,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    saveFilterPreset,
    deleteFilterPreset,
    saveListingDraft,
    clearListingDraft,
    createListing,
    updateListing,
    setListingStatus,
    deleteListing,
    openOrCreateConversationForListing,
    addAutomatedReply,
    sendMessage,
    markConversationRead,
    toggleBlockConversation,
    submitReport,
    resetDemoData,
    setCurrentUserRole,
    // Message helpers
    getUnreadCountForUser,
    getConversationPeer,
    isOwnMessage,
    // UI Feedback
    showToast,
    dismissToast,
    askConfirm,
    resolveConfirm,
  }
}