<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseTooltip from '../components/BaseTooltip.vue'
import ReportModal from '../components/ReportModal.vue'
import SafetyNotice from '../components/SafetyNotice.vue'
import { useAppStore } from '../stores/useAppStore'
import type { Conversation } from '../types/models'
import BaseSelect from '../components/BaseSelect.vue'

const CHECKLIST_STORAGE_KEY = 'cl-meetup-checklist-v1'

const meetupChecklistItems = [
  { id: 'public', label: 'Meet in a well-lit public place (mall lobby, café, or barangay hall).' },
  { id: 'companion', label: 'Bring a friend or share your live meetup location with family.' },
  { id: 'inspect', label: 'Inspect the item or verify PRC/TESDA credentials before paying.' },
  { id: 'no-otp', label: 'Never share bank OTPs, e-wallet MPINs, or verification links.' },
  { id: 'receipt', label: 'Keep chat agreements and itemized quotes inside Messages.' },
] as const

function loadChecklistState(): Record<number, string[]> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Record<number, string[]>) : {}
  } catch {
    return {}
  }
}

const route = useRoute()
const router = useRouter()
const store = useAppStore()

const selectedFilter = ref<'All' | 'Unread' | 'Services' | 'Jobs'>('All')
const inboxSearch = ref('')
const draft = ref('')
const newChatDialog = ref<HTMLDialogElement | null>(null)
const selectedListingId = ref('')
const threadContainerRef = ref<HTMLElement | null>(null)
const messageInputRef = ref<HTMLInputElement | null>(null)
const reportOpen = ref(false)
const providerTyping = ref(false)
const checklistOpen = ref(false)
const checkedByConversation = ref<Record<number, string[]>>(loadChecklistState())
let automatedReplyTimer: number | undefined

const routeConversationId = computed(() => Number(route.query.conversation))
const routeListingId = computed(() => Number(route.query.listing))
const routeProviderId = computed(() => Number(route.query.provider))

const selectedPeer = computed(() =>
  selectedConversation.value
    ? store.getConversationPeer(selectedConversation.value)
    : null,
)

const activeProfileId = computed(
  () =>
    selectedPeer.value?.profileId ??
    selectedConversation.value?.providerId ??
    linkedListing.value?.providerId ??
    linkedListing.value?.ownerId,
)

const listingOptions = computed(() => {
  const servicesAndGigs = store.activeListings.value
    .filter((l) => l.category === 'Services' || l.category === 'Gigs')
    .map((item) => ({
      value: String(item.id),
      label: `${item.title} (${item.price})`,
      group: 'Services & Gigs',
    }))

  const otherListings = store.activeListings.value
    .filter((l) => l.category !== 'Services' && l.category !== 'Gigs')
    .map((item) => ({
      value: String(item.id),
      label: `${item.title} (${item.price})`,
      group: 'For Sale, Housing & Jobs',
    }))

  return [...servicesAndGigs, ...otherListings]
})

const filteredConversations = computed(() => {
  const q = inboxSearch.value.trim().toLowerCase()
  return store.myConversations.value.filter((conv) => {
    const peer = store.getConversationPeer(conv)
    const matchesTab =
      selectedFilter.value === 'All' ||
      (selectedFilter.value === 'Unread' && store.getUnreadCountForUser(conv) > 0) ||
      conv.category === selectedFilter.value

    const matchesQuery =
      !q ||
      peer.name.toLowerCase().includes(q) ||
      conv.contextTitle.toLowerCase().includes(q) ||
      conv.preview.toLowerCase().includes(q)

    return matchesTab && matchesQuery
  })
})

const selectedConversation = computed<Conversation | undefined>(() => {
  if (!Number.isNaN(routeConversationId.value) && routeConversationId.value > 0) {
    const byId = store.myConversations.value.find((c) => c.id === routeConversationId.value)
    if (byId) return byId
  }
  if (!Number.isNaN(routeListingId.value) && routeListingId.value > 0) {
    const byListing = store.myConversations.value.find((c) => c.listingId === routeListingId.value)
    if (byListing) return byListing
  }
  return filteredConversations.value[0] ?? store.myConversations.value[0]
})

const linkedListing = computed(() =>
  selectedConversation.value?.listingId
    ? store.getListingById(selectedConversation.value.listingId)
    : undefined,
)

const showSafetyTips = computed(
  () => store.currentUser.value?.notifications.safetyTips ?? true,
)

const currentCheckedIds = computed(() => {
  const id = selectedConversation.value?.id
  if (!id) return []
  return checkedByConversation.value[id] ?? []
})

const checkedCount = computed(() => currentCheckedIds.value.length)
const checklistComplete = computed(() => checkedCount.value === meetupChecklistItems.length)

function persistChecklist() {
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedByConversation.value))
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

function toggleChecklistItem(itemId: string) {
  const convId = selectedConversation.value?.id
  if (!convId) return

  const current = new Set(checkedByConversation.value[convId] ?? [])
  if (current.has(itemId)) {
    current.delete(itemId)
  } else {
    current.add(itemId)
  }

  checkedByConversation.value = {
    ...checkedByConversation.value,
    [convId]: Array.from(current),
  }
  persistChecklist()
}

function resetCurrentChecklist() {
  const convId = selectedConversation.value?.id
  if (!convId) return

  checkedByConversation.value = {
    ...checkedByConversation.value,
    [convId]: [],
  }
  persistChecklist()
}

// Context-aware quick replies (H7 Efficiency)
const quickReplies = computed(() => {
  const cat = selectedConversation.value?.category
  if (cat === 'Jobs') {
    return [
      'Yes, I am available for an interview this week.',
      'Could you share the work schedule and setup?',
      'Where should I send my updated resume?',
    ]
  }
  if (cat === 'Housing') {
    return [
      'Is this unit still available for viewing?',
      'What are the move-in deposit terms?',
      'Are utilities and association dues included?',
    ]
  }
  if (cat === 'For Sale') {
    return [
      'Is this still available?',
      'Can we meet in a public mall to inspect the item?',
      'Is the price negotiable for pickup today?',
    ]
  }
  return [
    'Is this still available this week?',
    'Could you share an itemized quote?',
    'What is your earliest available schedule?',
  ]
})

// Proactive anti-scam detection while composing (H5 Error Prevention)
const scamWarningDetected = computed(() => {
  const text = draft.value.toLowerCase()
  return /\b(otp|pin|password|wire|western union|downpayment|deposit first|advance fee)\b/.test(
    text,
  )
})

function scrollToBottom() {
  nextTick(() => {
    if (threadContainerRef.value) {
      threadContainerRef.value.scrollTop = threadContainerRef.value.scrollHeight
    }
  })
}

function scheduleSaulPlumbingReply(conversation: Conversation | undefined) {
  if (
    !conversation ||
    store.currentUser.value?.id !== 103 ||
    !conversation.listingId ||
    conversation.thread.some((message) => message.automated)
  ) {
    return
  }

  const listing = store.getListingById(conversation.listingId)
  if (!listing || listing.category !== 'Services' || listing.subcategory !== 'Plumbing') return

  providerTyping.value = true
  scrollToBottom()
  automatedReplyTimer = window.setTimeout(() => {
    const reply =
      listing.providerId === 4
        ? "Thanks for reaching out. If you have an active leak, turn the shut-off valve clockwise first. I've logged your inquiry and will reply shortly with my earliest Makati slot. Never send advance deposits."
        : 'Thanks for your message. Please share your barangay and preferred schedule so we can confirm availability.'

    store.addAutomatedReply(conversation.id, reply)
    providerTyping.value = false
    automatedReplyTimer = undefined
    scrollToBottom()
  }, 1000)
}

function cancelAutomatedReply() {
  if (automatedReplyTimer !== undefined) {
    window.clearTimeout(automatedReplyTimer)
    automatedReplyTimer = undefined
  }
  providerTyping.value = false
}

function ensureRouteConversation() {
  if (!Number.isNaN(routeListingId.value) && routeListingId.value > 0) {
    const conv = store.openOrCreateConversationForListing(routeListingId.value)
    if (conv && conv.id !== routeConversationId.value) {
      router.replace({ path: '/messaging', query: { conversation: String(conv.id) } })
    }
    return
  }

  if (!Number.isNaN(routeProviderId.value) && routeProviderId.value > 0) {
    const provider = store.getProviderById(routeProviderId.value)
    if (!provider) return

    const existing = store.myConversations.value.find((c) => c.providerId === provider.id)
    if (existing) {
      store.markConversationRead(existing.id)
      if (existing.id !== routeConversationId.value) {
        router.replace({ path: '/messaging', query: { conversation: String(existing.id) } })
      }
      return
    }

    const nextId = Math.max(0, ...store.state.conversations.map((c) => c.id)) + 1
    const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    const created: Conversation = {
      id: nextId,
      ownerId: store.currentUser.value?.id,
      name: provider.name,
      role: provider.role,
      image: provider.image,
      preview: `Started a chat with ${provider.name}`,
      time: 'Just now',
      unread: 0,
      category: 'Services',
      contextTitle: `${provider.role} consultation`,
      providerId: provider.id,
      online: true,
      thread: [
        {
          id: 1,
          from: 'them',
          text: `Hi! Thanks for reaching out. Let me know how I can help with your ${provider.role.toLowerCase()} project.`,
          time: now,
        },
      ],
    }
    store.state.conversations.unshift(created)
    store.showToast({ message: 'Conversation started', type: 'success' })
    router.replace({ path: '/messaging', query: { conversation: String(created.id) } })
  }
}

function selectConversation(conv: Conversation) {
  store.markConversationRead(conv.id)
  draft.value = ''
  router.replace({ path: '/messaging', query: { conversation: String(conv.id) } })
  scrollToBottom()
}

function useQuickReply(text: string) {
  draft.value = text
  nextTick(() => messageInputRef.value?.focus())
}

function handleSendMessage() {
  const conv = selectedConversation.value
  if (!conv || conv.blocked || !draft.value.trim()) return

  store.sendMessage(conv.id, draft.value)
  draft.value = ''
  scrollToBottom()
  scheduleSaulPlumbingReply(conv)
}

function openNewChat() {
  selectedListingId.value = ''
  newChatDialog.value?.showModal()
}

function startNewChat() {
  const id = Number(selectedListingId.value)
  if (!id) return
  const conv = store.openOrCreateConversationForListing(id)
  newChatDialog.value?.close()
  if (conv) {
    router.replace({ path: '/messaging', query: { conversation: String(conv.id) } })
    scrollToBottom()
  }
}

async function handleToggleBlock() {
  const conv = selectedConversation.value
  if (!conv) return
  const peerName = store.getConversationPeer(conv).name

  if (!conv.blocked) {
    const confirmed = await store.askConfirm({
      title: `Block ${peerName}?`,
      message:
        'You will no longer be able to send or receive messages in this thread until you unblock them.',
      confirmText: 'Block User',
      cancelText: 'Cancel',
      tone: 'danger',
    })
    if (!confirmed) return
  }

  store.toggleBlockConversation(conv.id)
}

const seenMessageKeys = new Set<string>()
const animatingMessageKeys = ref<Set<string>>(new Set())

function messageKey(convId: number, msgId: number) {
  return `${convId}:${msgId}`
}

watch(
  () => [selectedConversation.value?.id, selectedConversation.value?.thread.length] as const,
  ([convId, len], previous) => {
    const conv = selectedConversation.value
    if (!conv || !convId || !len) return

    const prevConvId = previous?.[0]
    if (convId !== prevConvId) {
      for (const msg of conv.thread) {
        seenMessageKeys.add(messageKey(convId, msg.id))
      }
      animatingMessageKeys.value = new Set()
      return
    }

    const nextAnimating = new Set(animatingMessageKeys.value)
    for (const msg of conv.thread) {
      const key = messageKey(convId, msg.id)
      if (!seenMessageKeys.has(key)) {
        seenMessageKeys.add(key)
        nextAnimating.add(key)
      }
    }
    animatingMessageKeys.value = nextAnimating
  },
  { immediate: true },
)

watch(
  () => route.query,
  () => {
    ensureRouteConversation()
    if (selectedConversation.value) {
      store.markConversationRead(selectedConversation.value.id)
      scrollToBottom()
    }
  },
  { immediate: true },
)

watch(
  () => selectedConversation.value?.id,
  () => {
    checklistOpen.value = false
    cancelAutomatedReply()
  },
  { immediate: true },
)

watch(
  () => selectedConversation.value?.thread.length,
  () => scrollToBottom(),
)

onBeforeUnmount(cancelAutomatedReply)
</script>

<template>
  <div class="p-8 space-y-8 sm:space-y-8">
    <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">Messages</h1>
        <p class="text-sm mt-1 text-base-content/80">
          Keep negotiations, schedules, and quotes in one safe place.
        </p>
      </div>
      <button type="button" class="btn btn-primary btn-sm gap-1.5 w-fit" @click="openNewChat">
        <span class="material-symbols-outlined text-[18px]">add_comment</span>
        New Inquiry
      </button>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-[21rem_minmax(0,1fr)] gap-5 items-start">
      <!-- Inbox Sidebar -->
      <aside class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden">
        <div class="card-body p-4 gap-3">
          <!-- Inbox Search -->
          <label class="input input-bordered input-sm flex items-center gap-2 w-full">
            <span class="material-symbols-outlined text-[18px] text-base-content/50">search</span>
            <input
              v-model="inboxSearch"
              type="search"
              class="grow placeholder:text-base-content/80"
              placeholder="Search chats or listings..."
              aria-label="Search conversations"
              data-shortcut-search
            />
          </label>

          <!-- Filter Pills -->
          <div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter conversations">
            <button
              v-for="filter in (['All', 'Unread', 'Services', 'Jobs'] as const)"
              :key="filter"
              type="button"
              class="btn btn-xs rounded-full"
              :class="
                selectedFilter === filter
                  ? 'btn-primary'
                  : 'btn-outline border-base-300 bg-base-100'
              "
              @click="selectedFilter = filter"
            >
              {{ filter }}
              <span
                v-if="filter === 'Unread' && store.totalUnreadMessages.value > 0"
                class="badge badge-xs badge-neutral"
              >
                {{ store.totalUnreadMessages.value }}
              </span>
            </button>
          </div>

          <!-- Thread List -->
          <div v-if="filteredConversations.length === 0" class="py-8 text-center text-sm text-base-content/80">
            No conversations match your filter.
          </div>

          <ul v-else class="divide-y divide-base-200 max-h-120 overflow-y-auto -mx-4">
            <li v-for="conv in filteredConversations" :key="conv.id">
              <button
                type="button"
                class="w-full flex items-start gap-3 px-4 py-3 text-left transition hover:bg-base-200/60"
                :class="
                  selectedConversation?.id === conv.id
                    ? 'bg-primary/10 border-l-4 border-primary'
                    : 'border-l-4 border-transparent'
                "
                @click="selectConversation(conv)"
              >
                <div class="avatar shrink-0" :class="conv.online && !conv.blocked ? 'avatar-online' : ''">
                <div class="w-10 rounded-full bg-base-200">
                    <img
                    :src="store.getConversationPeer(conv).image"
                    :alt="store.getConversationPeer(conv).name"
                    />
                </div>
                </div>

                <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                        <strong class="text-sm truncate">{{ store.getConversationPeer(conv).name }}</strong>
                        <span class="text-[11px] text-base-content/80 shrink-0">{{ conv.time }}</span>
                    </div>
                    <p class="text-xs text-base-content/80 truncate mt-0.5">
                        <span v-if="conv.blocked" class="text-error font-semibold">[Blocked] </span>
                        {{ conv.preview }}
                    </p>
                    <div class="mt-1 flex items-center justify-between gap-2">
                        <span class="text-[11px] font-semibold text-primary truncate">
                        {{ conv.category }} · {{ conv.contextTitle }}
                        </span>
                        <span
                        v-if="store.getUnreadCountForUser(conv) > 0"
                        class="badge badge-primary badge-xs font-bold shrink-0"
                        >
                        {{ store.getUnreadCountForUser(conv) }}
                        </span>
                    </div>
                </div>
              </button>
            </li>
          </ul>
        </div>
      </aside>

      <!-- Active Chat Pane -->
      <section
        v-if="selectedConversation"
        class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden flex flex-col"
      >
        <!-- Conversation Header -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 px-5 py-3.5">
          <div class="flex items-center gap-3 min-w-0">
            <div class="avatar shrink-0">
           <div class="w-10 rounded-full">
             <img :src="selectedPeer?.image" :alt="selectedPeer?.name" />
           </div>
         </div>
         <div class="min-w-0">
           <div class="flex items-center gap-2">
             <h2 class="font-bold text-base truncate">{{ selectedPeer?.name }}</h2>
             <span v-if="selectedConversation.blocked" class="badge badge-error badge-xs">
               Blocked
             </span>
           </div>
           <div class="flex items-center gap-1.5 text-xs text-base-content/80">
             <BaseTooltip
               :text="selectedConversation.online && !selectedConversation.blocked ? 'Active now' : 'Offline'"
               position="right"
             >
               <span
                 class="status"
                 :class="selectedConversation.online && !selectedConversation.blocked ? 'status-success' : 'status-neutral'"
               ></span>
             </BaseTooltip>
             <span>
               {{
                 selectedConversation.online && !selectedConversation.blocked
                   ? 'Online now'
                   : selectedPeer?.role
               }}
             </span>
           </div>
         </div>
          </div>

          <div class="flex items-center gap-1.5">
            <RouterLink
              v-if="activeProfileId"
              :to="{ name: 'provider', params: { id: String(activeProfileId) } }"
              class="btn btn-ghost btn-xs gap-1"
            >
              <span class="material-symbols-outlined text-[16px]">person</span>
              Profile
            </RouterLink>
            <BaseTooltip
              :text="selectedConversation.blocked ? 'Unblock this user' : 'Block this user'"
              position="bottom"
            >
              <button
                type="button"
                class="btn btn-ghost btn-xs gap-1"
                :class="selectedConversation.blocked ? 'text-primary' : 'text-base-content/80'"
                @click="handleToggleBlock"
              >
                <span class="material-symbols-outlined text-[16px]">
                  {{ selectedConversation.blocked ? 'lock_open' : 'block' }}
                </span>
                {{ selectedConversation.blocked ? 'Unblock' : 'Block' }}
              </button>
            </BaseTooltip>
            <BaseTooltip text="Report this user" position="bottom">
              <button
                type="button"
                class="btn btn-ghost btn-xs text-error gap-1"
                @click="reportOpen = true"
              >
                <span class="material-symbols-outlined text-[16px]">flag</span>
                Report
              </button>
            </BaseTooltip>
          </div>
        </div>

        <!-- Linked Listing Context Bar (H6 Recognition + Contextual Meetup Checklist) -->
        <div
          class="flex flex-wrap items-center justify-between gap-2 border-b border-base-200 bg-base-200/40 px-5 py-2.5 text-sm"
        >
          <div class="min-w-0">
            <span class="text-[11px] font-bold uppercase tracking-wide text-base-content/80 block">
              {{ selectedConversation.category }}
              <template v-if="linkedListing"> · {{ linkedListing.location }}</template>
            </span>
            <span class="font-semibold truncate block">
              {{ selectedConversation.contextTitle }}
              <strong v-if="linkedListing" class="text-primary ml-1.5">
                ({{ linkedListing.price }})
              </strong>
            </span>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="btn btn-xs gap-1.5"
              :class="
                checklistComplete
                  ? 'btn-success btn-soft'
                  : checklistOpen
                    ? 'btn-primary btn-soft'
                    : 'btn-outline border-base-300 bg-base-100'
              "
              :aria-expanded="checklistOpen"
              @click="checklistOpen = !checklistOpen"
            >
              <span class="material-symbols-outlined text-[15px]">
                {{ checklistComplete ? 'verified_user' : 'checklist' }}
              </span>
              <span>Meetup Checklist</span>
              <span class="badge badge-xs font-bold" :class="checklistComplete ? 'badge-success' : 'badge-ghost'">
                {{ checkedCount }}/{{ meetupChecklistItems.length }}
              </span>
            </button>

            <RouterLink
              v-if="selectedConversation.listingId"
              :to="{ name: 'listing-details', params: { id: String(selectedConversation.listingId) } }"
              class="btn btn-outline btn-xs gap-1"
            >
              View listing
              <span class="material-symbols-outlined text-[15px]">open_in_new</span>
            </RouterLink>
          </div>
        </div>

        <!-- Thread Viewport with Floating Overlays -->
        <div class="relative bg-base-200/40">
          <!-- Floating Top Overlays: Pre-Meetup Checklist & Anti-Scam Safety Banner -->
          <div class="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 px-4 pt-3">
            <Transition name="float-overlay">
              <div
                v-if="checklistOpen"
                class="pointer-events-auto max-h-76 overflow-y-auto rounded-xl border border-base-300 bg-base-100/95 p-3.5 shadow-lg backdrop-blur-md space-y-2.5"
              >
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <h3 class="text-xs font-bold uppercase tracking-wide text-base-content/80 flex items-center gap-1.5">
                      <span class="material-symbols-outlined text-success text-[16px]">shield</span>
                      Pre-Meetup Safety Checklist
                    </h3>
                    <p class="text-xs text-base-content/80">
                      Tick these off before meeting {{ selectedPeer?.name }}.
                    </p>
                  </div>
                  <div class="flex items-center gap-1">
                    <button
                      v-if="checkedCount > 0"
                      type="button"
                      class="btn btn-ghost btn-xs text-base-content/80"
                      @click="resetCurrentChecklist"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      class="btn btn-ghost btn-xs btn-circle"
                      aria-label="Close meetup checklist"
                      @click="checklistOpen = false"
                    >
                      <span class="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                </div>

                <progress
                  class="progress progress-success w-full h-1.5"
                  :value="checkedCount"
                  :max="meetupChecklistItems.length"
                ></progress>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <label
                    v-for="item in meetupChecklistItems"
                    :key="item.id"
                    class="flex items-start gap-2.5 rounded-lg border border-base-200 bg-base-100 px-2.5 py-2 cursor-pointer hover:bg-base-200/50 transition"
                  >
                    <input
                      type="checkbox"
                      class="checkbox checkbox-success checkbox-xs mt-0.5"
                      :checked="currentCheckedIds.includes(item.id)"
                      @change="toggleChecklistItem(item.id)"
                    />
                    <span
                      class="text-xs leading-snug"
                      :class="
                        currentCheckedIds.includes(item.id)
                          ? 'line-through text-base-content/60'
                          : 'text-base-content/80'
                      "
                    >
                      {{ item.label }}
                    </span>
                  </label>
                </div>
              </div>
            </Transition>

            <Transition name="float-overlay">
              <div
                v-if="showSafetyTips && !checklistOpen"
                class="pointer-events-auto rounded-box shadow-sm"
              >
                <SafetyNotice
                  compact
                  title="Keep payments safe"
                  message="Inspect items or verify credentials in person before sending GCash, Maya, or bank transfers. Never share OTPs."
                />
              </div>
            </Transition>
          </div>

          <!-- Message Thread -->
          <div
            ref="threadContainerRef"
            class="flex h-88 flex-col overflow-y-auto px-5 pb-4 transition-[padding] duration-150"
            :class="showSafetyTips ? 'pt-22' : 'pt-4'"
            aria-live="polite"
            aria-relevant="additions text"
          >
            <div :key="selectedConversation.id" class="flex flex-col gap-3 thread-fade">
              <div
                v-for="message in selectedConversation.thread"
                :key="message.id"
                class="chat"
                :class="[
                  store.isOwnMessage(message, selectedConversation) ? 'chat-end' : 'chat-start',
                  {
                    'message-enter': animatingMessageKeys.has(
                      messageKey(selectedConversation.id, message.id),
                    ),
                  },
                ]"
              >
                <span
                  v-if="message.automated"
                  class="chat-header mb-1 text-[11px] font-semibold text-base-content/80"
                >
                  {{
                    store.isOwnMessage(message, selectedConversation)
                      ? 'Automated reply sent on your behalf'
                      : `Automated message from ${selectedPeer?.name}`
                  }}
                </span>
                <div
                  class="chat-bubble text-sm"
                  :class="
                    store.isOwnMessage(message, selectedConversation)
                      ? 'chat-bubble-primary'
                      : 'bg-base-100 text-base-content border border-base-300 shadow-xs'
                  "
                >
                  {{ message.text }}
                </div>
                <time class="chat-footer text-[11px] text-base-content/80 mt-0.5">{{ message.time }}</time>
              </div>
              <div
                v-if="providerTyping"
                class="chat chat-start provider-typing"
                role="status"
                aria-label="Provider is typing"
              >
                <div class="chat-bubble flex items-center gap-1 bg-base-100 border border-base-300 shadow-xs">
                  <span class="typing-dot"></span>
                  <span class="typing-dot"></span>
                  <span class="typing-dot"></span>
                </div>
              </div>
            </div>
          </div>

          <!-- Floating Bottom Scam Keyword Alert (H5) -->
          <Transition name="float-overlay">
            <div
              v-if="scamWarningDetected && !selectedConversation.blocked"
              class="pointer-events-none absolute inset-x-4 bottom-3 z-10"
            >
              <div role="alert" class="pointer-events-auto alert alert-warning text-xs py-2 shadow-md">
                <span class="material-symbols-outlined text-[18px]">gpp_maybe</span>
                <span>
                  Heads-up: Avoid sharing OTPs, PINs, or advance deposits before verifying in person.
                </span>
              </div>
            </div>
          </Transition>
        </div>

        <!-- Blocked Banner OR Composer -->
        <div v-if="selectedConversation.blocked" class="border-t border-base-300 p-4 text-center bg-base-100 space-y-2">
          <p class="text-sm text-base-content/80">
            You blocked messages with <strong>{{ selectedConversation.name }}</strong>.
          </p>
          <BaseTooltip text="Unblock this user" position="top">
            <button type="button" class="btn btn-outline btn-xs" @click="handleToggleBlock">
              Unblock conversation
            </button>
          </BaseTooltip>
        </div>

        <div v-else class="border-t border-base-300 bg-base-100 p-4 space-y-2.5">
          <!-- Proactive Scam Keyword Alert (H5) -->
          <Transition name="collapse-panel">
          <div v-if="scamWarningDetected" class="motion-collapse">
            <div role="alert" class="alert alert-warning alert-soft text-xs py-2">
              <span class="material-symbols-outlined text-[18px]">gpp_maybe</span>
              <span>
                Heads-up: Avoid sharing OTPs, PINs, or advance deposits before verifying in person.
              </span>
            </div>
          </div>
          </Transition>

          <!-- Quick Reply Chips (H7) -->
          <div class="flex flex-wrap gap-1.5">
            <BaseTooltip
              v-for="reply in quickReplies"
              :key="reply"
              :text="`Use quick reply: ${reply}`"
              position="top"
            >
              <button
                type="button"
                class="btn motion-press btn-xs btn-ghost border border-base-300 rounded-full font-normal text-xs"
                @click="useQuickReply(reply)"
              >
                {{ reply }}
              </button>
            </BaseTooltip>
          </div>

          <!-- Input Row -->
          <form class="join w-full" @submit.prevent="handleSendMessage">
            <input
              ref="messageInputRef"
              v-model="draft"
              type="text"
              class="input input-bordered join-item flex-1 focus:-outline-offset-2 focus-visible:-outline-offset-2"
              placeholder="Write a message..."
              aria-label="Message input"
            />
            <BaseTooltip text="Send message" shortcut="Enter" position="top" wrapper-class="contents">
              <button type="submit" class="btn btn-primary join-item gap-1" :disabled="!draft.trim()">
                <span class="material-symbols-outlined text-[18px]">send</span>
                Send
              </button>
            </BaseTooltip>
          </form>
        </div>
      </section>
    </div>

    <!-- New Chat Modal -->
    <dialog ref="newChatDialog" class="modal">
      <div class="modal-box max-w-xl space-y-4">
        <div>
          <h3 class="text-lg font-bold">Start a new inquiry</h3>
          <p class="text-sm text-base-content/80 mt-1">
            Select an active listing to open a direct conversation with the poster.
          </p>
        </div>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Choose a listing</legend>

          <BaseSelect
            v-model="selectedListingId"
            :options="listingOptions"
            placeholder="Select a listing..."
            aria-label="Select a listing"
            menu-width-class="w-full"
            menu-height-class="max-h-96"
            class="w-full"
          />
        </fieldset>

        <div class="modal-action mt-2">
          <button type="button" class="btn btn-ghost btn-sm" @click="newChatDialog?.close()">
            Cancel
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="!selectedListingId"
            @click="startNewChat"
          >
            Start Chat
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
      </form>
    </dialog>

    <!-- Report Conversation Modal -->
    <ReportModal
      v-if="selectedConversation"
      :open="reportOpen"
      target-type="conversation"
      :target-id="selectedConversation.id"
      :target-title="`${selectedPeer?.name} — ${selectedConversation.contextTitle}`"
      @close="reportOpen = false"
    />
  </div>
</template>

<style scoped>
.thread-fade {
  animation: thread-fade 140ms ease-out both;
}

.message-enter {
  animation: message-enter 160ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)) both;
}

.provider-typing {
  animation: message-enter 150ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)) both;
}

.typing-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: currentColor;
  opacity: 0.45;
  animation: typing-pulse 900ms var(--ease-in-out-smooth, ease-in-out) infinite;
}

.typing-dot:nth-child(2) {
  animation-delay: 120ms;
}

.typing-dot:nth-child(3) {
  animation-delay: 240ms;
}

@keyframes thread-fade {
  from {
    opacity: 0.35;
  }
  to {
    opacity: 1;
  }
}

@keyframes message-enter {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes typing-pulse {
  0%,
  60%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .thread-fade,
  .message-enter,
  .provider-typing,
  .typing-dot {
    animation: none;
  }
}
</style>