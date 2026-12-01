<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import type { BreadcrumbItem } from '../components/Breadcrumbs.vue'
import BaseTooltip from '../components/BaseTooltip.vue'
import EmptyState from '../components/EmptyState.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { categories, categorySubcategories, metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import type { CategoryName, ListingDraft } from '../types/models'
import BaseSelect from '../components/BaseSelect.vue'

const props = defineProps<{ id?: string }>()

const router = useRouter()
const store = useAppStore()

const isEditMode = computed(() => Boolean(props.id))
const existingListing = computed(() =>
  props.id ? store.getListingById(Number(props.id)) : undefined,
)
const isOwner = computed(() => {
  if (!existingListing.value || !store.currentUser.value) return false
  return (
    existingListing.value.ownerId === store.currentUser.value.id ||
    (store.currentUser.value.providerId !== undefined &&
      existingListing.value.providerId === store.currentUser.value.providerId)
  )
})

const selectableCities = computed(() => metroCities.filter((c) => c !== 'All Metro Manila'))

const credentialSuggestions = [
  'TESDA NC-II',
  'PRC licensed',
  'Background checked',
  'Tax-compliant',
  'Condo work permit ready',
  'Original receipt',
  'Verified landlord',
  'Warranty included',
]

const sampleCovers = [
  {
    label: 'Home Interior',
    url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Tech & Laptop',
    url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Apartment',
    url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Furniture',
    url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=80',
  },
]

function detectPriceUnit(priceStr: string, priceValue: number): ListingDraft['priceUnit'] {
  if (priceValue <= 0 || priceStr.toLowerCase() === 'negotiable') return 'negotiable'
  if (priceStr.endsWith('/h')) return '/h'
  if (priceStr.endsWith('/mo')) return '/mo'
  return 'flat'
}

const form = reactive<{
  title: string
  category: CategoryName
  subcategory: string
  location: string
  priceValue: number | null
  priceUnit: ListingDraft['priceUnit']
  description: string
  image: string
  freeQuote: boolean
  credentials: string[]
}>({
  title: '',
  category: 'Services',
  subcategory: 'Home Services',
  location: store.currentUser.value?.city ?? 'Quezon City',
  priceValue: null,
  priceUnit: 'flat',
  description: '',
  image: '',
  freeQuote: true,
  credentials: [],
})

const touched = reactive<Record<string, boolean>>({})
const isDirty = ref(false)
const isSubmitting = ref(false)
const customCredential = ref('')
const photoError = ref('')
const validationSummaryVisible = ref(false)
const validationSummaryKey = ref(0)

function hydrateForm() {
  if (isEditMode.value && existingListing.value) {
    const item = existingListing.value
    form.title = item.title
    form.category = item.category
    form.subcategory = item.subcategory
    form.location = item.location
    form.priceValue = item.priceValue > 0 ? item.priceValue : null
    form.priceUnit = detectPriceUnit(item.price, item.priceValue)
    form.description = item.description
    form.image = item.image
    form.freeQuote = item.freeQuote
    form.credentials = [...item.credentials]
    isDirty.value = false
  } else if (!isEditMode.value) {
    const draft = store.state.listingDraft
    form.title = draft.title
    form.category = draft.category
    form.subcategory = draft.subcategory
    form.location = draft.location || store.currentUser.value?.city || 'Quezon City'
    form.priceValue = draft.priceValue
    form.priceUnit = draft.priceUnit
    form.description = draft.description
    form.image = draft.image
    form.freeQuote = draft.freeQuote
    form.credentials = [...draft.credentials]
    isDirty.value = false
  }
}

hydrateForm()

if (!isEditMode.value && store.hasSavedDraft.value && store.state.listingDraft.savedAt) {
  store.showToast({ message: 'Draft restored', type: 'info' })
}

watch(() => props.id, hydrateForm)

const availableSubcategories = computed(() => categorySubcategories[form.category] ?? [])

watch(
  () => form.category,
  (nextCat) => {
    const subs = categorySubcategories[nextCat] ?? []
    if (!subs.includes(form.subcategory)) {
      form.subcategory = subs[0] ?? ''
    }
  },
)

// Auto-save draft in create mode (H1 + H3)
let draftTimer: number | null = null
watch(
  () => ({ ...form, credentials: [...form.credentials] }),
  (val) => {
    isDirty.value = true
    if (isEditMode.value || isSubmitting.value) return
    if (draftTimer !== null) window.clearTimeout(draftTimer)
    draftTimer = window.setTimeout(() => {
      store.saveListingDraft(val)
    }, 350)
  },
  { deep: true },
)

const draftSavedLabel = computed(() => {
  if (isEditMode.value) return 'Editing published listing'
  if (!store.state.listingDraft.savedAt) return 'Auto-saves as you type'
  const time = new Date(store.state.listingDraft.savedAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
  return `Draft saved at ${time}`
})

// Field-level Validation (H5 Error Prevention + H9 Clear Diagnostics)
const errors = computed(() => {
  const map: Record<string, string> = {}
  if (form.title.trim().length < 5) {
    map.title = 'Enter a clear title with at least 5 characters (e.g., "Licensed electrical repair").'
  }
  if (!form.location.trim()) {
    map.location = 'Select the city or neighborhood where this listing applies.'
  }
  if (form.priceUnit !== 'negotiable') {
    if (form.priceValue === null || Number.isNaN(form.priceValue)) {
      map.priceValue = 'Enter a price in PHP, or switch Pricing Type to "Negotiable".'
    } else if (form.priceValue < 0) {
      map.priceValue = 'Price must be ₱0 or higher.'
    }
  }
  if (form.description.trim().length < 20) {
    map.description = 'Add at least 20 characters describing scope, condition, or inclusions.'
  }
  return map
})

const isFormValid = computed(() => Object.keys(errors.value).length === 0)

// Live Reactive Checklist (H1)
const checklist = computed(() => [
  { label: 'Clear title (5+ chars)', done: form.title.trim().length >= 5 },
  { label: 'Category & location set', done: Boolean(form.category && form.subcategory && form.location) },
  {
    label: 'Transparent pricing',
    done:
      form.priceUnit === 'negotiable' ||
      (form.priceValue !== null && !Number.isNaN(form.priceValue) && form.priceValue >= 0),
  },
  { label: 'Helpful description (20+ chars)', done: form.description.trim().length >= 20 },
  { label: 'Cover photo added', done: Boolean(form.image.trim()) },
])

const completedChecklistCount = computed(() => checklist.value.filter((c) => c.done).length)

const breadcrumbItems = computed<BreadcrumbItem[]>(() => [
  { label: 'Home', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: isEditMode.value ? 'Edit Listing' : 'Post an Ad' },
])
usePageBreadcrumbs(breadcrumbItems)

function toggleCredential(cred: string) {
  const idx = form.credentials.indexOf(cred)
  if (idx >= 0) form.credentials.splice(idx, 1)
  else form.credentials.push(cred)
}

function addCustomCredential() {
  const cleaned = customCredential.value.trim()
  if (!cleaned) return
  if (!form.credentials.includes(cleaned)) {
    form.credentials.push(cleaned)
  }
  customCredential.value = ''
}

// Compress uploaded image into a compact Data URL so it survives localStorage reload
function handlePhotoUpload(event: Event) {
  photoError.value = ''
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    photoError.value = 'Please choose a JPG, PNG, or WebP image.'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    photoError.value = 'Image must be smaller than 5 MB.'
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const maxWidth = 900
      const scale = Math.min(1, maxWidth / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      form.image = canvas.toDataURL('image/jpeg', 0.78)
    }
    img.src = String(reader.result)
  }
  reader.readAsDataURL(file)
}

function markAllTouched() {
  touched.title = true
  touched.location = true
  touched.priceValue = true
  touched.description = true
}

function submitListing(status: 'active' | 'draft' = 'active') {
  if (isEditMode.value && !isOwner.value) {
    store.showToast({
      message: 'You do not have permission to edit this listing.',
      type: 'error',
    })
    return
  }

  markAllTouched()
  if (!isFormValid.value) {
    validationSummaryKey.value += 1
    validationSummaryVisible.value = true
    store.showToast({
      message: 'Please fix the highlighted fields before continuing.',
      type: 'error',
    })
    return
  }

  validationSummaryVisible.value = false
  isSubmitting.value = true
  const payload = {
    title: form.title,
    category: form.category,
    subcategory: form.subcategory || availableSubcategories.value[0] || 'General',
    location: form.location,
    priceValue: form.priceUnit === 'negotiable' ? 0 : Number(form.priceValue ?? 0),
    priceUnit: form.priceUnit,
    description: form.description,
    image: form.image,
    freeQuote: form.freeQuote,
    credentials: [...form.credentials],
  }

  if (isEditMode.value && existingListing.value) {
    store.updateListing(existingListing.value.id, payload)
    isDirty.value = false
    router.push({ name: 'listing-details', params: { id: String(existingListing.value.id) } })
    return
  }

  const created = store.createListing({ ...payload, status })
  isDirty.value = false
  router.push(
    status === 'draft'
      ? '/dashboard'
      : { name: 'listing-details', params: { id: String(created.id) } },
  )
}

async function handleDiscardDraft() {
  const confirmed = await store.askConfirm({
    title: isEditMode.value ? 'Discard unsaved edits?' : 'Clear your saved draft?',
    message: isEditMode.value
      ? 'Your unsaved changes will be lost and the listing will remain as last published.'
      : 'All text and selections in this form will be cleared.',
    confirmText: isEditMode.value ? 'Discard Edits' : 'Clear Draft',
    cancelText: 'Keep Editing',
    tone: 'warning',
  })

  if (!confirmed) return

  if (isEditMode.value) {
    isDirty.value = false
    router.push('/dashboard')
  } else {
    store.clearListingDraft()
    hydrateForm()
    Object.keys(touched).forEach((k) => delete touched[k])
    store.showToast({ message: 'Draft discarded', type: 'info' })
  }
}

onBeforeRouteLeave(async () => {
  if (!isEditMode.value || !isOwner.value || !isDirty.value || isSubmitting.value) return true
  return await store.askConfirm({
    title: 'Leave without saving?',
    message: 'You have unsaved edits to this listing. Leaving now will discard them.',
    confirmText: 'Leave Page',
    cancelText: 'Stay & Save',
    tone: 'warning',
  })
})
</script>

<template>
  <div class="p-8 space-y-8 sm:space-y-8">
    <!-- Missing Edit Target Recovery (H9) -->
    <EmptyState
      v-if="isEditMode && !existingListing"
      icon="edit_off"
      title="Listing not found for editing"
      description="This listing may have been removed. Return to your dashboard to manage your active ads."
      action-label="Go to Dashboard"
      @action="router.push('/dashboard')"
    />

    <!-- Sign-in Required to Edit -->
    <EmptyState
      v-else-if="isEditMode && !store.isAuthenticated.value"
      icon="lock"
      title="Sign in to edit this listing"
      description="Only the signed-in owner of this listing can edit its details."
      action-label="Sign In"
      @action="router.push({ path: '/login', query: { redirect: `/listing/${existingListing!.id}/edit` } })"
    >
      <RouterLink
        :to="{ name: 'listing-details', params: { id: String(existingListing!.id) } }"
        class="btn btn-outline btn-sm"
      >
        View Listing
      </RouterLink>
    </EmptyState>

    <!-- Ownership Guard for Signed-In Non-Owners -->
    <EmptyState
      v-else-if="isEditMode && !isOwner"
      icon="lock"
      title="You don't have permission to edit this listing"
      description="Only the owner of this listing can make changes to it."
      action-label="View Listing"
      @action="router.push({ name: 'listing-details', params: { id: String(existingListing!.id) } })"
    >
      <RouterLink to="/dashboard" class="btn btn-outline btn-sm">Go to Dashboard</RouterLink>
    </EmptyState>

    <template v-else>
      <!-- Header -->
      <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {{ isEditMode ? 'Edit listing' : 'Post a new ad' }}
          </h1>
          <p class="mt-1 text-sm text-base-content/65">
            Clear titles, upfront PHP pricing, and verified credentials earn faster replies.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <BaseTooltip text="Saved automatically in browser storage" position="bottom">
            <Transition name="fade-scale" mode="out-in">
            <span :key="draftSavedLabel" class="badge badge-soft badge-primary gap-1.5 py-3 px-3 font-semibold">
              <span class="material-symbols-outlined text-[16px]">
                {{ isEditMode ? 'edit_note' : 'cloud_done' }}
              </span>
              {{ draftSavedLabel }}
            </span>
            </Transition>
          </BaseTooltip>
          <button
            v-if="isEditMode || store.hasSavedDraft.value"
            type="button"
            class="btn btn-ghost btn-xs text-error"
            @click="handleDiscardDraft"
          >
            {{ isEditMode ? 'Cancel edit' : 'Clear draft' }}
          </button>
        </div>
      </header>

      <!-- Guest Prompt Banner -->
      <div v-if="!store.isAuthenticated.value" class="alert alert-info alert-soft text-sm">
        <span class="material-symbols-outlined">person_alert</span>
        <span>
          You are browsing as a <strong>Guest</strong>. Sign in so your published listing appears
          under your Dashboard.
        </span>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-primary btn-xs"
            @click="store.switchDemoUser(store.state.users.find((u) => u.role === 'provider')?.id ?? null)"
          >
            Sign in as Demo Provider
          </button>
          <RouterLink to="/login?redirect=/new-listing" class="btn btn-ghost btn-xs">
            Sign in page
          </RouterLink>
        </div>

      </div>

      <form novalidate @submit.prevent="submitListing('active')">
        <Transition name="collapse-panel">
          <div
            v-if="validationSummaryVisible"
            :key="validationSummaryKey"
            class="motion-collapse"
          >
            <div role="alert" class="alert alert-error alert-soft text-sm animate-shake">
              <span class="material-symbols-outlined">error</span>
              <span>Please fix the highlighted fields before continuing.</span>
            </div>
          </div>
        </Transition>
        <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
          <!-- Main Form Column -->
          <div class="space-y-6">
            <!-- Section 1: Basic Info -->
            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 sm:p-7 gap-4">
                <div>
                  <h2 class="card-title text-lg">1. Basic information</h2>
                  <p class="text-xs text-base-content/60">
                    Tell people clearly what you are offering and which section it belongs in.
                  </p>
                </div>

                <fieldset class="fieldset">
                  <legend class="fieldset-legend">
                    Listing title <span class="text-error">*</span>
                  </legend>
                  <input
                    v-model="form.title"
                    type="text"
                    maxlength="80"
                    placeholder="e.g., Licensed electrical troubleshooting & outlet repair"
                    class="input input-bordered w-full"
                    :class="{ 'input-error': touched.title && errors.title }"
                    @blur="touched.title = true"
                  />
                  <div class="flex justify-between text-xs pt-1">
                    <span v-if="touched.title && errors.title" class="text-error font-medium">
                      {{ errors.title }}
                    </span>
                    <span v-else class="text-base-content/55">
                      Include the main item, role, or service in plain words.
                    </span>
                    <span class="text-base-content/50">{{ form.title.length }}/80</span>
                  </div>
                </fieldset>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <fieldset class="fieldset">
                    <legend class="fieldset-legend">Category <span class="text-error">*</span></legend>
                    <BaseSelect
                      v-model="form.category"
                      :options="categories.map((c) => ({ label: c.name, value: c.name }))"
                      menu-title="Select category"
                      class="w-full"/>
                  </fieldset>

                  <fieldset class="fieldset">
                    <legend class="fieldset-legend">Subcategory <span class="text-error">*</span></legend>
                    <BaseSelect
                      v-model="form.subcategory"
                      :options="availableSubcategories.map((sub) => ({ label: sub, value: sub }))"
                      menu-title="Select subcategory"
                      class="w-full"/>
                  </fieldset>
                </div>
              </div>
            </section>

            <!-- Section 2: Location & Pricing -->
            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 sm:p-7 gap-4">
                <div>
                  <h2 class="card-title text-lg">2. Location & transparent pricing</h2>
                  <p class="text-xs text-base-content/60">
                    Upfront rates help buyers filter accurately and avoid unnecessary back-and-forth.
                  </p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <fieldset class="fieldset">
                    <legend class="fieldset-legend">City / Area <span class="text-error">*</span></legend>
                    <BaseSelect v-model="form.location" :options="[...selectableCities, { label: 'Metro Manila (All NCR)', value: 'Metro Manila' }]" 
                    class="w-full"/>
                  </fieldset>

                  <fieldset class="fieldset">
                    <legend class="fieldset-legend">Pricing type</legend>
                    <BaseSelect v-model="form.priceUnit" :options="[
                      { label: 'Fixed (₱)', value: 'flat' },
                      { label: 'Hourly rate (₱/h)', value: '/h' },
                      { label: 'Monthly rate / salary (₱/mo)', value: '/mo' },
                      { label: 'Negotiable', value: 'negotiable' },
                    ]"
                    class="w-full"
                    />
                  </fieldset>

                  <fieldset class="fieldset">
                    <legend class="fieldset-legend">
                      Amount (PHP)
                      <span v-if="form.priceUnit !== 'negotiable'" class="text-error">*</span>
                    </legend>
                    <label
                      class="input input-bordered flex items-center gap-2 w-full"
                      :class="{
                        'input-error': touched.priceValue && errors.priceValue,
                        'input-disabled opacity-60': form.priceUnit === 'negotiable',
                      }"
                    >
                      <span class="font-bold text-base-content/60">₱</span>
                      <input
                        v-model.number="form.priceValue"
                        type="number"
                        min="0"
                        step="50"
                        placeholder="2400"
                        class="grow"
                        :disabled="form.priceUnit === 'negotiable'"
                        @blur="touched.priceValue = true"
                      />
                    </label>
                    <p
                      v-if="touched.priceValue && errors.priceValue"
                      class="text-xs text-error font-medium pt-1"
                    >
                      {{ errors.priceValue }}
                    </p>
                  </fieldset>
                </div>

                <label class="label cursor-pointer justify-start gap-3 w-fit pt-1">
                  <input v-model="form.freeQuote" type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
                  <span class="label-text text-sm font-medium">
                    Offer free initial quote or consultation
                  </span>
                </label>
              </div>
            </section>

            <!-- Section 3: Description & Credentials -->
            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 sm:p-7 gap-4">
                <div>
                  <h2 class="card-title text-lg">3. Description & trust credentials</h2>
                  <p class="text-xs text-base-content/60">
                    Share what is included, condition, schedule, or meetup preferences.
                  </p>
                </div>

                <fieldset class="fieldset">
                  <legend class="fieldset-legend">
                    Description <span class="text-error">*</span>
                  </legend>
                  <textarea
                    v-model="form.description"
                    rows="5"
                    maxlength="1000"
                    placeholder="Describe scope, condition, inclusions, meetup area, or turnaround time..."
                    class="textarea textarea-bordered w-full"
                    :class="{ 'textarea-error': touched.description && errors.description }"
                    @blur="touched.description = true"
                  ></textarea>
                  <div class="flex justify-between text-xs pt-1">
                    <span
                      v-if="touched.description && errors.description"
                      class="text-error font-medium"
                    >
                      {{ errors.description }}
                    </span>
                    <span v-else class="text-base-content/55">Minimum 20 characters.</span>
                    <span class="text-base-content/50">{{ form.description.length }}/1000</span>
                  </div>
                </fieldset>

                <fieldset class="fieldset">
                  <legend class="fieldset-legend">Credentials & verification badges</legend>
                  <div class="flex flex-wrap gap-2">
                    <button
                      v-for="cred in credentialSuggestions"
                      :key="cred"
                      type="button"
                      class="btn btn-xs rounded-full transition-transform duration-150"
                      :class="
                        form.credentials.includes(cred)
                          ? 'btn-primary'
                          : 'btn-outline border-base-300'
                      "
                      @click="toggleCredential(cred)"
                    >
                      <span
                        v-if="form.credentials.includes(cred)"
                        class="material-symbols-outlined text-[14px]"
                      >
                        check
                      </span>
                      {{ cred }}
                    </button>
                  </div>

                  <div class="join mt-2 max-w-sm">
                    <input
                      v-model="customCredential"
                      type="text"
                      class="input input-bordered input-xs join-item flex-1"
                      placeholder="Add custom credential..."
                      @keydown.enter.prevent="addCustomCredential"
                    />
                    <button
                      type="button"
                      class="btn btn-xs btn-soft join-item"
                      @click="addCustomCredential"
                    >
                      Add
                    </button>
                  </div>
                </fieldset>
              </div>
            </section>

            <!-- Section 4: Cover Photo -->
            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 sm:p-7 gap-4">
                <div>
                  <h2 class="card-title text-lg">4. Cover photo</h2>
                  <p class="text-xs text-base-content/60">
                    Upload an image (saved locally), paste an image URL, or pick a quick sample.
                  </p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-4 items-start">
                  <div
                    class="relative h-36 w-full overflow-hidden rounded-box border border-dashed border-base-300 bg-base-200 grid place-items-center"
                  >
                    <Transition name="fade-scale" mode="out-in">
                    <img
                      v-if="form.image"
                      :key="form.image"
                      :src="form.image"
                      alt="Listing cover preview"
                      class="h-full w-full object-cover"
                    />
                    <div v-else key="no-photo" class="text-center text-base-content/50 p-3">
                      <span class="material-symbols-outlined text-3xl">image</span>
                      <p class="text-xs mt-1">No photo yet</p>
                    </div>
                    </Transition>
                  </div>

                  <div class="space-y-3">
                    <div class="flex flex-wrap items-center gap-2">
                      <label class="btn btn-outline btn-sm gap-1.5 cursor-pointer">
                        <span class="material-symbols-outlined text-[18px]">upload</span>
                        Upload image
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          class="hidden"
                          @change="handlePhotoUpload"
                        />
                      </label>
                      <button
                        v-if="form.image"
                        type="button"
                        class="btn btn-ghost btn-sm text-error"
                        @click="form.image = ''"
                      >
                        Remove photo
                      </button>
                    </div>

                    <p v-if="photoError" class="text-xs text-error font-medium">{{ photoError }}</p>

                    <input
                      v-model="form.image"
                      type="url"
                      class="input input-bordered input-sm w-full"
                      placeholder="Or paste an image URL (https://...)"
                    />

                    <div class="flex flex-wrap items-center gap-1.5 text-xs">
                      <span class="text-base-content/60">Quick samples:</span>
                      <button
                        v-for="sample in sampleCovers"
                        :key="sample.label"
                        type="button"
                        class="btn btn-ghost btn-xs border border-base-300"
                        @click="form.image = sample.url"
                      >
                        {{ sample.label }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Sticky Summary & Actions Sidebar -->
          <aside class="space-y-5 lg:sticky lg:top-20 lg:self-start">
            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 gap-3">
                <div class="flex items-center justify-between">
                  <h2 class="font-bold text-base flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-primary text-[20px]">checklist</span>
                    Listing readiness
                  </h2>
                  <span class="badge badge-sm font-bold" :class="isFormValid ? 'badge-success' : 'badge-ghost'">
                    {{ completedChecklistCount }}/{{ checklist.length }}
                  </span>
                </div>

                <progress
                  class="progress progress-primary w-full"
                  :value="completedChecklistCount"
                  :max="checklist.length"
                ></progress>

                <ul class="space-y-2 text-sm pt-1">
                  <li
                    v-for="item in checklist"
                    :key="item.label"
                    class="flex items-center gap-2"
                    :class="item.done ? 'text-base-content' : 'text-base-content/55'"
                  >
                    <span
                      class="material-symbols-outlined text-[18px]"
                      :class="item.done ? 'text-success material-symbols-filled' : 'text-base-content/35'"
                    >
                      {{ item.done ? 'check_circle' : 'radio_button_unchecked' }}
                    </span>
                    <span>{{ item.label }}</span>
                  </li>
                </ul>
              </div>
            </section>

            <section class="card bg-base-100 border border-base-300 shadow-sm">
              <div class="card-body p-5 gap-2.5">
                <button type="submit" class="btn btn-primary w-full gap-1.5">
                  <span class="material-symbols-outlined text-[18px]">
                    {{ isEditMode ? 'save' : 'publish' }}
                  </span>
                  {{ isEditMode ? 'Save Changes' : 'Publish Listing' }}
                </button>

                <button
                  v-if="!isEditMode"
                  type="button"
                  class="btn btn-outline w-full gap-1.5"
                  @click="submitListing('draft')"
                >
                  <span class="material-symbols-outlined text-[18px]">draft</span>
                  Save as Draft in Dashboard
                </button>

                <RouterLink to="/dashboard" class="btn btn-ghost btn-sm w-full">
                  Back to Dashboard
                </RouterLink>
              </div>
            </section>

            <section class="card bg-primary/5 border border-primary/20">
              <div class="card-body p-4 text-xs text-base-content/75 space-y-1.5">
                <p class="font-bold text-base-content flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-primary text-[16px]">shield</span>
                  Posting safety tips
                </p>
                <p>Keep personal contact details private and use built-in chat until you verify the buyer.</p>
                <RouterLink to="/help" class="link link-primary font-semibold">
                  Read posting rules
                </RouterLink>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </template>
  </div>
</template>