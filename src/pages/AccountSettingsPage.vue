<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import EmptyState from '../components/EmptyState.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'

const router = useRouter()
const store = useAppStore()

usePageBreadcrumbs([{ label: 'Dashboard', to: '/dashboard' }, { label: 'Account Settings' }])

const selectableCities = computed(() => metroCities.filter((c) => c !== 'All Metro Manila'))

const form = reactive({
  name: '',
  email: '',
  phone: '',
  city: 'Quezon City',
  bio: '',
  avatar: '',
  notifications: {
    messages: true,
    listingAlerts: true,
    safetyTips: true,
  },
  privacy: {
    showPhone: false,
    showApproximateLocation: true,
  },
})

const password = reactive({
  current: '',
  next: '',
  confirm: '',
})

const showPassword = ref(false)
const avatarError = ref('')
const dirty = ref(false)

function loadFromCurrentUser() {
  const user = store.currentUser.value
  if (!user) return
  form.name = user.name
  form.email = user.email
  form.phone = user.phone
  form.city = user.city
  form.bio = user.bio
  form.avatar = user.avatar
  form.notifications = { ...user.notifications }
  form.privacy = { ...user.privacy }
  password.current = ''
  password.next = ''
  password.confirm = ''
  dirty.value = false
}

loadFromCurrentUser()

watch(() => store.state.currentUserId, loadFromCurrentUser)

watch(
  () => ({
    name: form.name,
    email: form.email,
    phone: form.phone,
    city: form.city,
    bio: form.bio,
    avatar: form.avatar,
    notifications: { ...form.notifications },
    privacy: { ...form.privacy },
    nextPass: password.next,
  }),
  () => {
    dirty.value = true
  },
  { deep: true },
)

const validationErrors = computed(() => {
  const errs: Record<string, string> = {}
  if (form.name.trim().length < 2) {
    errs.name = 'Full name must be at least 2 characters.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errs.email = 'Enter a valid email address.'
  }
  if (password.next || password.confirm) {
    if (password.next.length < 6) {
      errs.password = 'New password must be at least 6 characters.'
    } else if (password.next !== password.confirm) {
      errs.password = 'New password and confirmation do not match.'
    }
  }
  return errs
})

const isValid = computed(() => Object.keys(validationErrors.value).length === 0)

function handleAvatarUpload(event: Event) {
  avatarError.value = ''
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    avatarError.value = 'Please select a JPG, PNG, or WebP image.'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    avatarError.value = 'Avatar must be under 5 MB.'
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const size = 256
      const scale = Math.min(1, size / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      form.avatar = canvas.toDataURL('image/jpeg', 0.8)
    }
    img.src = String(reader.result)
  }
  reader.readAsDataURL(file)
}

function saveChanges() {
  if (!isValid.value) {
    store.showToast({ message: 'Please fix the highlighted errors before saving.', type: 'error' })
    return
  }

  store.updateCurrentUser({
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    city: form.city,
    bio: form.bio.trim(),
    avatar: form.avatar,
    notifications: { ...form.notifications },
    privacy: { ...form.privacy },
  })

  if (password.next) {
    password.current = ''
    password.next = ''
    password.confirm = ''
    store.showToast({ message: 'Password updated for this demo session', type: 'success' })
  }

  dirty.value = false
}

async function discardChanges() {
  if (!dirty.value) return
  const confirmed = await store.askConfirm({
    title: 'Discard unsaved changes?',
    message: 'Your form inputs will revert to your last saved account settings.',
    confirmText: 'Discard',
    cancelText: 'Keep Editing',
    tone: 'warning',
  })
  if (confirmed) {
    loadFromCurrentUser()
    store.showToast({ message: 'Reverted unsaved changes', type: 'info' })
  }
}

async function handleSignOut() {
  const confirmed = await store.askConfirm({
    title: 'Sign out of this account?',
    message: 'Your listings and saved items remain stored locally so you can sign back in anytime.',
    confirmText: 'Sign Out',
    cancelText: 'Stay Signed In',
    tone: 'primary',
  })
  if (confirmed) {
    dirty.value = false
    store.logout()
    router.push('/login')
  }
}

onBeforeRouteLeave(async () => {
  if (!dirty.value || !store.isAuthenticated.value) return true
  return await store.askConfirm({
    title: 'Unsaved settings',
    message: 'You have unsaved changes in Account Settings. Leave without saving?',
    confirmText: 'Leave Page',
    cancelText: 'Stay',
    tone: 'warning',
  })
})
</script>

<template>
  <div class="page-container max-w-5xl">
    <EmptyState
      v-if="!store.isAuthenticated.value"
      icon="manage_accounts"
      title="Sign in to edit Account Settings"
      description="Switch to a demo persona or sign in to customize your profile, notifications, and privacy."
      action-label="Sign in as Demo Provider"
      @action="store.switchDemoUser(store.state.users[0]?.id ?? null)"
    >
      <RouterLink to="/login?redirect=/settings" class="btn btn-outline btn-sm">
        Open Sign In Page
      </RouterLink>
    </EmptyState>

    <form v-else class="space-y-6" novalidate @submit.prevent="saveChanges">
      <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">Account settings</h1>
          <p class="mt-1 text-sm text-base-content/65">
            Changes sync immediately to your public profile and browser storage.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <span v-if="dirty" class="badge badge-warning badge-soft font-semibold">Unsaved changes</span>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="!dirty" @click="discardChanges">
            Discard
          </button>
          <button type="submit" class="btn btn-primary btn-sm gap-1.5" :disabled="!dirty">
            <span class="material-symbols-outlined text-[18px]">save</span>
            Save Changes
          </button>
        </div>
      </header>

      <!-- Profile Section -->
      <section class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5 sm:p-7 gap-5">
          <h2 class="card-title text-lg">Profile information</h2>

          <div class="grid grid-cols-1 md:grid-cols-[160px_minmax(0,1fr)] gap-6">
            <div class="flex flex-col items-center gap-3">
              <div class="avatar">
                <div class="w-28 rounded-full ring ring-base-300 ring-offset-2 ring-offset-base-100">
                  <img :src="form.avatar" :alt="form.name" />
                </div>
              </div>
              <label class="btn btn-outline btn-xs gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-[16px]">upload</span>
                Change photo
                <input type="file" accept="image/*" class="hidden" @change="handleAvatarUpload" />
              </label>
              <p v-if="avatarError" class="text-xs text-error text-center">{{ avatarError }}</p>
              <p v-else class="text-[11px] text-base-content/50 text-center">JPG, PNG, or WebP</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <fieldset class="fieldset">
                <legend class="fieldset-legend">Full name <span class="text-error">*</span></legend>
                <input
                  v-model="form.name"
                  type="text"
                  class="input input-bordered w-full"
                  :class="{ 'input-error': validationErrors.name }"
                />
                <span v-if="validationErrors.name" class="text-xs text-error pt-1">
                  {{ validationErrors.name }}
                </span>
              </fieldset>

              <fieldset class="fieldset">
                <legend class="fieldset-legend">Primary city</legend>
                <select v-model="form.city" class="select select-bordered w-full">
                  <option v-for="city in selectableCities" :key="city" :value="city">
                    {{ city }}
                  </option>
                </select>
              </fieldset>

              <fieldset class="fieldset">
                <legend class="fieldset-legend">Email address <span class="text-error">*</span></legend>
                <input
                  v-model="form.email"
                  type="email"
                  class="input input-bordered w-full"
                  :class="{ 'input-error': validationErrors.email }"
                />
                <span v-if="validationErrors.email" class="text-xs text-error pt-1">
                  {{ validationErrors.email }}
                </span>
              </fieldset>

              <fieldset class="fieldset">
                <legend class="fieldset-legend">Mobile number</legend>
                <input v-model="form.phone" type="tel" class="input input-bordered w-full" />
              </fieldset>

              <fieldset class="fieldset sm:col-span-2">
                <legend class="fieldset-legend">About you</legend>
                <textarea
                  v-model="form.bio"
                  rows="3"
                  maxlength="240"
                  class="textarea textarea-bordered w-full"
                ></textarea>
                <div class="text-right text-xs text-base-content/50 pt-1">
                  {{ form.bio.length }} / 240
                </div>
              </fieldset>
            </div>
          </div>
        </div>
      </section>

      <!-- Notifications & Privacy -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-5 sm:p-6 gap-2">
            <h2 class="card-title text-lg">Notifications</h2>
            <div class="divide-y divide-base-200">
              <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                <span>
                  <strong class="text-sm">Direct messages</strong>
                  <small class="block text-xs text-base-content/60">Alerts when buyers or providers reply</small>
                </span>
                <input v-model="form.notifications.messages" type="checkbox" class="toggle toggle-primary toggle-sm" />
              </label>
              <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                <span>
                  <strong class="text-sm">Listing activity</strong>
                  <small class="block text-xs text-base-content/60">Saves, views, and expiration reminders</small>
                </span>
                <input v-model="form.notifications.listingAlerts" type="checkbox" class="toggle toggle-primary toggle-sm" />
              </label>
              <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                <span>
                  <strong class="text-sm">Safety reminders</strong>
                  <small class="block text-xs text-base-content/60">Show anti-scam tips inside new chats</small>
                </span>
                <input v-model="form.notifications.safetyTips" type="checkbox" class="toggle toggle-primary toggle-sm" />
              </label>
            </div>
          </div>
        </div>

        <div class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-5 sm:p-6 gap-2">
            <h2 class="card-title text-lg">Privacy & contact safety</h2>
            <div class="divide-y divide-base-200">
              <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                <span>
                  <strong class="text-sm">Show mobile number publicly</strong>
                  <small class="block text-xs text-base-content/60">Off by default to reduce spam calls</small>
                </span>
                <input v-model="form.privacy.showPhone" type="checkbox" class="toggle toggle-primary toggle-sm" />
              </label>
              <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                <span>
                  <strong class="text-sm">Show approximate city only</strong>
                  <small class="block text-xs text-base-content/60">Hides your exact street until meetup</small>
                </span>
                <input
                  v-model="form.privacy.showApproximateLocation"
                  type="checkbox"
                  class="toggle toggle-primary toggle-sm"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <!-- Accessibility -->
      <section class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5 sm:p-6 gap-2">
          <div>
            <h2 class="card-title text-lg">Accessibility</h2>
            <p class="text-xs text-base-content/60">
              Changes apply immediately across the site and are saved in this browser.
            </p>
          </div>
          <div class="divide-y divide-base-200">
            <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
              <span>
                <strong class="text-sm">High-contrast mode</strong>
                <small class="block text-xs text-base-content/60">
                  Increases text, border, and focus ring contrast
                </small>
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
            <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
              <span>
                <strong class="text-sm">OpenDyslexic font</strong>
                <small class="block text-xs text-base-content/60">
                  Uses the OpenDyslexic typeface with wider letter spacing
                </small>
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
      </section>

      <!-- Password & Security -->
      <section class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5 sm:p-7 gap-4">
          <div>
            <h2 class="card-title text-lg">Password & session</h2>
            <p class="text-xs text-base-content/60">Optional — leave blank to keep your current password.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Current password</legend>
              <input
                v-model="password.current"
                :type="showPassword ? 'text' : 'password'"
                class="input input-bordered w-full"
              />
            </fieldset>
            <fieldset class="fieldset">
              <legend class="fieldset-legend">New password</legend>
              <input
                v-model="password.next"
                :type="showPassword ? 'text' : 'password'"
                class="input input-bordered w-full"
                :class="{ 'input-error': validationErrors.password }"
              />
            </fieldset>
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Confirm new password</legend>
              <input
                v-model="password.confirm"
                :type="showPassword ? 'text' : 'password'"
                class="input input-bordered w-full"
                :class="{ 'input-error': validationErrors.password }"
              />
            </fieldset>
          </div>

          <p v-if="validationErrors.password" class="text-xs text-error font-medium">
            {{ validationErrors.password }}
          </p>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label class="label cursor-pointer gap-2 p-0">
              <input v-model="showPassword" type="checkbox" class="checkbox checkbox-xs" />
              <span class="label-text text-xs">Show passwords</span>
            </label>

            <button type="button" class="btn btn-outline btn-error btn-xs gap-1" @click="handleSignOut">
              <span class="material-symbols-outlined text-[16px]">logout</span>
              Sign out
            </button>
          </div>
        </div>
      </section>
    </form>
  </div>
</template>