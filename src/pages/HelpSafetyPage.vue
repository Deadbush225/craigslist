<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import EmptyState from '../components/EmptyState.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'

type FaqItem = {
  id: string
  topic: 'Buying & Safety' | 'Posting Ads' | 'Accounts & Privacy'
  question: string
  answer: string
}

const searchQuery = ref('')
const selectedTopic = ref<'All' | FaqItem['topic']>('All')

usePageBreadcrumbs([{ label: 'Home', to: '/' }, { label: 'Help & Safety Center' }])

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

const filteredFaqs = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return faqs.filter((item) => {
    const matchesTopic = selectedTopic.value === 'All' || item.topic === selectedTopic.value
    const matchesQuery =
      !q ||
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q)
    return matchesTopic && matchesQuery
  })
})

const meetupChecklist = reactive([
  { id: 'public', label: 'Meet in a well-lit public place (mall lobby, café, or barangay hall).', checked: false },
  { id: 'companion', label: 'Bring a friend or share your live meetup location with family.', checked: false },
  { id: 'inspect', label: 'Inspect the item or verify PRC/TESDA credentials before paying.', checked: false },
  { id: 'no-otp', label: 'Never share bank OTPs, e-wallet MPINs, or verification links.', checked: false },
  { id: 'receipt', label: 'Keep chat agreements and itemized quotes inside Messages.', checked: false },
])

const checkedCount = computed(() => meetupChecklist.filter((i) => i.checked).length)

const redFlags = [
  {
    icon: 'payments',
    title: 'Urgent reservation deposits',
    desc: 'Pressure to send GCash/Maya "to hold the item" before you can see it.',
  },
  {
    icon: 'phishing',
    title: 'Fake courier or payment links',
    desc: 'Links asking you to enter card details or e-wallet OTPs to receive money.',
  },
  {
    icon: 'sell',
    title: 'Prices far below market value',
    desc: 'High-demand electronics, cars, or BGC condos priced unrealistically low.',
  },
  {
    icon: 'forum',
    title: 'Moving off-platform immediately',
    desc: 'Refusing to keep price and scope details documented in listing chat.',
  },
]

const shortcuts = [
  { key: '/', action: 'Focus the global search bar from any page' },
  { key: 'Esc', action: 'Close the search suggestions dropdown' },
  { key: '← / →', action: 'Cycle through listing gallery photos on the detail page' },
]
</script>

<template>
  <div class="page-container max-w-5xl">
    <!-- Hero -->
    <section class="card border border-base-300 bg-linear-to-br from-base-100 to-primary/10 shadow-sm">
      <div class="card-body p-6 sm:p-8 gap-4">
        <span class="badge badge-primary badge-soft font-semibold w-fit gap-1">
          <span class="material-symbols-outlined text-[16px]">shield</span>
          Trust & Safety Documentation
        </span>
        <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">Help & Safety Center</h1>
        <p class="max-w-2xl text-sm sm:text-base text-base-content/75">
          Quick answers for buying, hiring local pros, posting clear ads, and avoiding common
          classifieds scams in Metro Manila.
        </p>

        <label class="input input-bordered flex items-center gap-2 max-w-xl bg-base-100">
          <span class="material-symbols-outlined text-base-content/50">search</span>
          <input
            v-model="searchQuery"
            type="search"
            class="grow"
            placeholder="Search help articles (e.g., scams, drafts, privacy, editing)..."
            aria-label="Search help articles"
          />
        </label>
      </div>
    </section>

    <!-- Anti-Scam Red Flags -->
    <section id="scam-prevention" class="space-y-4 scroll-mt-24">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold tracking-tight">4 Red Flags to Watch Out For</h2>
        <p class="text-sm text-base-content/65">
          If a buyer or seller does any of the following, stop and use the Report button.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          v-for="flag in redFlags"
          :key="flag.title"
          class="card bg-base-100 border border-warning/40 shadow-sm"
        >
          <div class="card-body p-4 gap-2">
            <span class="material-symbols-outlined text-2xl text-warning">{{ flag.icon }}</span>
            <h3 class="font-bold text-sm">{{ flag.title }}</h3>
            <p class="text-xs text-base-content/70 leading-relaxed">{{ flag.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Meetup Checklist + Keyboard Shortcuts -->
    <section class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] gap-6">
      <div class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5 sm:p-6 gap-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="card-title text-lg">Pre-Meetup Safety Checklist</h2>
              <p class="text-xs text-base-content/65">Tick these off before meeting a seller or contractor.</p>
            </div>
            <span
              class="badge font-bold"
              :class="checkedCount === meetupChecklist.length ? 'badge-success' : 'badge-ghost'"
            >
              {{ checkedCount }}/{{ meetupChecklist.length }}
            </span>
          </div>

          <progress
            class="progress progress-success w-full"
            :value="checkedCount"
            :max="meetupChecklist.length"
          ></progress>

          <div class="space-y-2 pt-1">
            <label
              v-for="item in meetupChecklist"
              :key="item.id"
              class="flex items-start gap-3 rounded-lg border border-base-200 p-2.5 cursor-pointer hover:bg-base-200/50"
            >
              <input
                v-model="item.checked"
                type="checkbox"
                class="checkbox checkbox-success checkbox-sm mt-0.5"
              />
              <span
                class="text-sm"
                :class="item.checked ? 'line-through text-base-content/50' : ''"
              >
                {{ item.label }}
              </span>
            </label>
          </div>
        </div>
      </div>

      <div class="card bg-base-100 border border-base-300 shadow-sm h-fit">
        <div class="card-body p-5 sm:p-6 gap-3">
          <h2 class="card-title text-lg flex items-center gap-1.5">
            <span class="material-symbols-outlined text-primary">keyboard</span>
            Keyboard Shortcuts
          </h2>
          <p class="text-xs text-base-content/65">Navigate faster without reaching for the mouse.</p>
          <ul class="divide-y divide-base-200 text-sm">
            <li
              v-for="shortcut in shortcuts"
              :key="shortcut.key"
              class="flex items-center justify-between gap-3 py-2.5"
            >
              <span class="text-base-content/80 text-xs">{{ shortcut.action }}</span>
              <kbd class="kbd kbd-sm font-bold shrink-0">{{ shortcut.key }}</kbd>
            </li>
          </ul>
          <div class="pt-2">
            <RouterLink to="/messaging" class="btn btn-outline btn-sm w-full gap-1.5">
              <span class="material-symbols-outlined text-[18px]">chat</span>
              Open Messages
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Searchable FAQ Section -->
    <section class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-xl sm:text-2xl font-bold tracking-tight">Frequently Asked Questions</h2>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="topic in (['All', 'Buying & Safety', 'Posting Ads', 'Accounts & Privacy'] as const)"
            :key="topic"
            type="button"
            class="btn btn-xs rounded-full"
            :class="selectedTopic === topic ? 'btn-primary' : 'btn-outline border-base-300 bg-base-100'"
            @click="selectedTopic = topic"
          >
            {{ topic }}
          </button>
        </div>
      </div>

      <EmptyState
        v-if="filteredFaqs.length === 0"
        icon="help_outline"
        title="No matching help topics"
        description="Try clearing your search keyword or switching to All topics."
        action-label="Show all FAQs"
        @action="
          () => {
            searchQuery = ''
            selectedTopic = 'All'
          }
        "
      />

      <div v-else class="join join-vertical w-full bg-base-100 border border-base-300 rounded-box shadow-sm">
        <div
          v-for="(faq, index) in filteredFaqs"
          :key="faq.id"
          class="collapse collapse-arrow join-item border-b border-base-200 last:border-b-0"
        >
          <input type="radio" name="help-faq" :checked="index === 0" />
          <div class="collapse-title font-bold text-sm sm:text-base flex items-center gap-2">
            <span class="badge badge-ghost badge-xs shrink-0">{{ faq.topic }}</span>
            <span>{{ faq.question }}</span>
          </div>
          <div class="collapse-content text-sm text-base-content/75 leading-relaxed">
            {{ faq.answer }}
          </div>
        </div>
      </div>
    </section>
  </div>
</template>