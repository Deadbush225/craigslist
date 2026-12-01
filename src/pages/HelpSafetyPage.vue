<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseTooltip from '../components/BaseTooltip.vue'
import EmptyState from '../components/EmptyState.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'

type FaqTopic = 'Buying & Safety' | 'Posting Ads' | 'Accounts & Privacy'

type FaqItem = {
  id: string
  topic: FaqTopic
  question: string
  answer: string
}

const searchQuery = ref('')
const selectedTopics = ref<FaqTopic[]>([])
const openFaqId = ref<string | null>('faq-scam')
const faqSectionRef = ref<HTMLElement | null>(null)

usePageBreadcrumbs([{ label: 'Home', to: '/' }, { label: 'Help & Safety Center' }])

const topics: { id: FaqTopic; icon: string }[] = [
  { id: 'Buying & Safety', icon: 'verified_user' },
  { id: 'Posting Ads', icon: 'post_add' },
  { id: 'Accounts & Privacy', icon: 'lock' },
]

const faqs: FaqItem[] = [
  {
    id: 'faq-scam',
    topic: 'Buying & Safety',
    question: 'How do I avoid advance-fee or GCash/Maya deposit scams?',
    answer:
      'Never send a reservation fee, courier fee, or deposit before inspecting an item in person or meeting a licensed service provider. Legitimate local sellers allow in-person inspection or payment upon completion.',
  },
  {
    id: 'faq-verified',
    topic: 'Buying & Safety',
    question: 'What does the green "Verified" badge mean on listings?',
    answer:
      'Verified listings indicate that the poster has submitted supporting credentials (such as PRC license, TESDA NC-II, original receipt, or landlord verification). Always double-check physical IDs during your meetup.',
  },
  {
    id: 'faq-report',
    topic: 'Buying & Safety',
    question: 'How do I report a suspicious listing or message?',
    answer:
      'Open the listing page or chat thread and click "Report". Choose a reason and include any suspicious payment requests. You can also block a user directly inside Messages.',
  },
  {
    id: 'faq-draft',
    topic: 'Posting Ads',
    question: 'Will I lose my listing if I accidentally close the tab?',
    answer:
      'No. The Post an Ad page automatically saves your draft to browser storage as you type. You can return anytime via the "Resume Draft" button in the top bar or Dashboard.',
  },
  {
    id: 'faq-edit',
    topic: 'Posting Ads',
    question: 'Can I pause or edit a listing after publishing it?',
    answer:
      'Yes. Open your Dashboard to pause an ad (hiding it from browse results while keeping your details), edit its title/price/photos, or delete it with an instant Undo option.',
  },
  {
    id: 'faq-privacy',
    topic: 'Accounts & Privacy',
    question: 'Is my phone number visible to everyone?',
    answer:
      'By default, your mobile number is hidden and only your approximate city is displayed. You can adjust privacy toggles anytime in Account Settings.',
  },
  {
    id: 'faq-storage',
    topic: 'Accounts & Privacy',
    question: 'How does demo data persistence work in this prototype?',
    answer:
      'All created ads, saved favorites, filter presets, profile edits, and chat messages are stored locally in your browser (localStorage). Click "Reset Demo Data" in the sidebar or footer to restore defaults.',
  },
]

const redFlags = [
  {
    icon: 'payments',
    title: 'Urgent deposits',
    desc: 'Pressure to send GCash/Maya before inspecting in person.',
  },
  {
    icon: 'phishing',
    title: 'Fake payment links',
    desc: 'Links asking for card details or e-wallet OTPs to receive funds.',
  },
  {
    icon: 'sell',
    title: 'Too-good-to-be-true prices',
    desc: 'Tech, cars, or condos priced far below market value.',
  },
  {
    icon: 'forum',
    title: 'Moving off-platform',
    desc: 'Refusing to keep price and scope documented inside Messages.',
  },
]

const shortcuts = [
  { key: '/', action: 'Focus search' },
  { key: 'Esc', action: 'Close overlays and clear input focus' },
  { key: '← / →', action: 'Cycle listing photos' },
  { key: 'Enter', action: 'Submit forms or activate focused links and buttons' },
  { key: '?', action: 'Open this keyboard shortcuts guide' },
  { key: '[', action: 'Collapse or expand the sidebar' },
  { key: 'N', action: 'Start a new listing' },
  { key: 'S', action: 'Save or remove the current listing' },
  { key: 'R', action: 'Reset active listing filters' },
  { key: 'Tab', action: 'Move to the next interactive element' },
  { key: 'Shift + Tab', action: 'Move to the previous interactive element' },
]

const isAllSelected = computed(() => selectedTopics.value.length === 0)

function toggleTopic(topic: FaqTopic) {
  const index = selectedTopics.value.indexOf(topic)
  if (index === -1) {
    selectedTopics.value.push(topic)
  } else {
    selectedTopics.value.splice(index, 1)
  }
  // If user selected every single topic, normalize back to "All"
  if (selectedTopics.value.length === topics.length) {
    selectedTopics.value = []
  }
}

function selectAllTopics() {
  selectedTopics.value = []
}

function getTopicCount(topic: FaqTopic) {
  const q = searchQuery.value.trim().toLowerCase()
  return faqs.filter((item) => {
    if (item.topic !== topic) return false
    if (!q) return true
    return (
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q)
    )
  }).length
}

const filteredFaqs = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return faqs.filter((item) => {
    const matchesTopic =
      selectedTopics.value.length === 0 || selectedTopics.value.includes(item.topic)
    const matchesQuery =
      !q ||
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q)
    return matchesTopic && matchesQuery
  })
})

function toggleFaq(id: string) {
  openFaqId.value = openFaqId.value === id ? null : id
}

function scrollToFaqs() {
  faqSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function resetFilters() {
  searchQuery.value = ''
  selectedTopics.value = []
}
</script>

<template>
  <div class="page-container max-w-5xl space-y-8">
    <!-- Compact Hero + Working Search -->
    <section class="rounded-2xl border border-base-300 bg-linear-to-br from-base-100 to-primary/10 p-6 sm:p-7 shadow-sm space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="badge badge-primary badge-soft font-semibold gap-1">
          <span class="material-symbols-outlined text-[15px]">shield</span>
          Trust & Safety
        </span>
        <RouterLink to="/messaging" class="btn btn-ghost btn-xs gap-1 text-base-content/75">
          <span class="material-symbols-outlined text-[16px]">chat</span>
          Open Messages
        </RouterLink>
      </div>

      <div class="space-y-1">
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">Help & Safety Center</h1>
        <p class="max-w-2xl text-sm text-base-content/75">
          Answers for buying safely, posting ads, and avoiding common classifieds scams in Metro Manila.
        </p>
      </div>

      <form class="space-y-2 max-w-xl" @submit.prevent="scrollToFaqs">
        <div class="input input-bordered flex items-center gap-2 bg-base-100 w-full">
          <span class="material-symbols-outlined text-base-content/50 text-[20px]">search</span>
          <input
            v-model="searchQuery"
            type="text"
            class="grow"
            placeholder="Search help articles (e.g., scams, drafts, privacy, editing)..."
            aria-label="Search help articles"
            data-shortcut-search
          />
          <BaseTooltip v-if="searchQuery" text="Clear search" shortcut="Esc" position="bottom">
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-circle"
              aria-label="Clear search"
              @click="searchQuery = ''"
            >
              <span class="material-symbols-outlined text-[16px]">close</span>
            </button>
          </BaseTooltip>
        </div>

        <!-- Immediate search feedback so users know filtering is active -->
        <div v-if="searchQuery.trim()" class="flex items-center gap-2 text-xs text-base-content/70 px-1">
          <span>
            Found <strong class="text-base-content">{{ filteredFaqs.length }}</strong>
            {{ filteredFaqs.length === 1 ? 'article' : 'articles' }} for "{{ searchQuery.trim() }}"
          </span>
          <button
            v-if="filteredFaqs.length > 0"
            type="button"
            class="link link-primary font-medium"
            @click="scrollToFaqs"
          >
            Jump to results
          </button>
        </div>
      </form>
    </section>

    <!-- Vertical Red Flags List -->
    <section id="scam-prevention" v-reveal class="space-y-4 scroll-mt-24">
      <div class="space-y-1">
        <h2 class="text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2">
          <span class="material-symbols-outlined text-warning text-[20px]">warning</span>
          Watch Out For
        </h2>
        <p class="text-xs text-base-content/65">
          Spot any of these? Stop the transaction and use the Report button.
        </p>
      </div>

      <div class="rounded-box border border-base-300 bg-base-100 shadow-sm divide-y divide-base-200 grid grid-cols-2 ">
        <div
          v-for="flag in redFlags"
          :key="flag.title"
          class="p-4 border-r border-b border-base-300 flex items-start gap-3"
        >
          <span class="material-symbols-outlined text-warning text-[20px] mt-0.5 shrink-0">
            {{ flag.icon }}
          </span>
          <div class="space-y-0.5 min-w-0">
            <h3 class="font-semibold text-sm sm:text-base leading-snug">{{ flag.title }}</h3>
            <p class="text-sm text-base-content/75 leading-relaxed">{{ flag.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Searchable FAQ Section with Multi-Option Filter Box -->
    <section ref="faqSectionRef" class="space-y-4 scroll-mt-24">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div class="space-y-1">
          <h2 class="text-lg sm:text-xl font-bold tracking-tight"><span class="material-symbols-outlined text-secondary text-[20px]">question_mark</span>Frequently Asked Questions</h2>
          <p class="text-xs text-base-content/65">
            Select one or more topics to narrow down articles.
          </p>
        </div>

        <!-- Multi-option segmented filter box -->
        <div
          role="group"
          aria-label="Filter FAQ topics"
          class="inline-flex flex-wrap items-center gap-1 rounded-xl border border-base-300 bg-base-200/70 p-1 w-fit"
        >
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-transform duration-150"
            :class="
              isAllSelected
                ? 'bg-base-100 text-primary shadow-xs ring-1 ring-base-300/80 scale-[1.02]'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50 scale-100'
            "
            :aria-pressed="isAllSelected"
            @click="selectAllTopics"
          >
            All
            <span class="text-[11px] opacity-60">{{ faqs.length }}</span>
          </button>

          <button
            v-for="topic in topics"
            :key="topic.id"
            type="button"
            class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-transform duration-150"
            :class="
              selectedTopics.includes(topic.id)
                ? 'bg-base-100 text-primary shadow-xs ring-1 ring-primary/30 scale-[1.02]'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50 scale-100'
            "
            :aria-pressed="selectedTopics.includes(topic.id)"
            @click="toggleTopic(topic.id)"
          >
            <span class="material-symbols-outlined text-[15px]">
              {{ selectedTopics.includes(topic.id) ? 'check' : topic.icon }}
            </span>
            <span>{{ topic.id }}</span>
            <span class="text-[11px] opacity-60">{{ getTopicCount(topic.id) }}</span>
          </button>
        </div>
      </div>

      <EmptyState
        v-if="filteredFaqs.length === 0"
        icon="help_outline"
        title="No matching help topics"
        description="Try clearing your search keyword or resetting the selected topics."
        action-label="Show all FAQs"
        @action="resetFilters"
      />

      <TransitionGroup v-else name="list-item" tag="div" class="join join-vertical w-full bg-base-100 border border-base-300 rounded-box shadow-sm">
        <div
          v-for="faq in filteredFaqs"
          :key="faq.id"
          class="collapse collapse-arrow join-item border-b border-base-300 last:border-b-0"
          :class="openFaqId === faq.id ? 'collapse-open' : 'collapse-close'"
        >
          <button
            type="button"
            class="collapse-title w-full text-left font-semibold text-sm sm:text-base flex items-center justify-between gap-3 pe-12 cursor-pointer"
            :aria-expanded="openFaqId === faq.id"
            @click="toggleFaq(faq.id)"
          >
            <span class="leading-snug">{{ faq.question }}</span>
            <span class="badge badge-ghost badge-sm font-medium shrink-0">{{ faq.topic }}</span>
          </button>
          <div class="collapse-content text-sm text-base-content/75 leading-relaxed">
            <p class="pt-1">{{ faq.answer }}</p>
          </div>
        </div>
      </TransitionGroup>
    </section>

    <!-- 2-Column Keyboard Shortcuts -->
    <section id="keyboard-shortcuts" v-reveal class="space-y-4 scroll-mt-24">
      <div class="space-y-1">
        <h2 class="text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2">
          <span class="material-symbols-outlined text-primary text-[20px]">keyboard</span>
          Keyboard Shortcuts
        </h2>
        <p class="text-xs text-base-content/65">
          Use these shortcuts to navigate the site faster.
        </p>
      </div>

      <div class="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
        <ul class="grid grid-cols-1 sm:grid-cols-2 divide-y divide-base-200 sm:divide-y-0">
          <li
            v-for="shortcut in shortcuts"
            :key="shortcut.key"
            class="flex items-center justify-between gap-4 px-4 py-3.5 text-sm sm:border-b sm:border-base-300 sm:odd:border-r sm:nth-last-[-n+2]:border-b-0"
          >
            <span class="text-base-content/75">{{ shortcut.action }}</span>
            <kbd class="kbd kbd-sm shrink-0 font-bold">{{ shortcut.key }}</kbd>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>