<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import BaseTooltip from '../components/BaseTooltip.vue'
import BaseSelect from '../components/BaseSelect.vue'
import EmptyState from '../components/EmptyState.vue'
import { usePageBreadcrumbs } from '../composables/pageBreadcrumbs'
import { metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import type { UserAccount } from '../types/models'

const router = useRouter()
const store = useAppStore()

usePageBreadcrumbs([
  { label: 'Home', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Account Settings' },
])

const selectableCities = computed(() => metroCities.filter((c) => c !== 'All Metro Manila'))

const form = reactive({
  name: '',
  email: '',
  phone: '',
  role: 'buyer' as UserAccount['role'],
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

const isChangingPassword = ref(false)
const showPassword = ref(false)
const passwordSubmitError = ref('')
const passwordUpdatedJustNow = ref(false)
const avatarError = ref('')

function loadFromCurrentUser() {
  const user = store.currentUser.value
  if (!user) return
  form.name = user.name
  form.email = user.email
  form.phone = user.phone
  form.city = user.city
  form.role = user.role
  form.bio = user.bio
  form.avatar = user.avatar
  form.notifications = { ...user.notifications }
  form.privacy = { ...user.privacy }
}

function resetPasswordEditor() {
  password.current = ''
  password.next = ''
  password.confirm = ''
  showPassword.value = false
  passwordSubmitError.value = ''
  isChangingPassword.value = false
}

function openPasswordEditor() {
  passwordSubmitError.value = ''
  isChangingPassword.value = true
}

watch(
  () => store.currentUser.value?.role,
  (nextRole) => {
    if (nextRole) form.role = nextRole
  },
)

watch(
  () => store.currentUser.value?.city,
  (nextCity) => {
    if (nextCity) form.city = nextCity
  },
)

loadFromCurrentUser()

watch(
  () => store.state.currentUserId,
  () => {
    loadFromCurrentUser()
    resetPasswordEditor()
    passwordUpdatedJustNow.value = false
  },
)

const dirty = computed(() => {
  const user = store.currentUser.value
  if (!user) return false

  return (
    form.name.trim() !== user.name ||
    form.email.trim() !== user.email ||
    form.phone.trim() !== user.phone ||
    form.city !== user.city ||
    form.role !== user.role ||
    form.bio.trim() !== user.bio ||
    form.avatar !== user.avatar ||
    form.notifications.messages !== user.notifications.messages ||
    form.notifications.listingAlerts !== user.notifications.listingAlerts ||
    form.notifications.safetyTips !== user.notifications.safetyTips ||
    form.privacy.showPhone !== user.privacy.showPhone ||
    form.privacy.showApproximateLocation !== user.privacy.showApproximateLocation
  )
})

const validationErrors = computed(() => {
  const errs: Record<string, string> = {}
  if (form.name.trim().length < 2) {
    errs.name = 'Full name must be at least 2 characters.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errs.email = 'Enter a valid email address.'
  }
  return errs
})

const isValid = computed(() => Object.keys(validationErrors.value).length === 0)

const requiresCurrentPassword = computed(() => Boolean(store.currentUser.value?.password))

const passwordRules = computed(() => ({
  minLength: password.next.length >= 6,
  different: !requiresCurrentPassword.value || !password.current || password.next !== password.current,
  matches: password.confirm.length > 0 && password.next === password.confirm,
}))

const hasUnsavedPassword = computed(
  () => isChangingPassword.value && Boolean(password.current || password.next || password.confirm),
)

const canSubmitPassword = computed(
  () =>
    (!requiresCurrentPassword.value || password.current.length > 0) &&
    passwordRules.value.minLength &&
    passwordRules.value.different &&
    passwordRules.value.matches,
)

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
    role: form.role,
    bio: form.bio.trim(),
    avatar: form.avatar,
    notifications: { ...form.notifications },
    privacy: { ...form.privacy },
  })
  loadFromCurrentUser()
}

function submitPasswordChange() {
  passwordSubmitError.value = ''
  const user = store.currentUser.value
  if (!user || !canSubmitPassword.value) return

  if (user.password && password.current !== user.password) {
    passwordSubmitError.value = 'Your current password is incorrect.'
    return
  }

  store.updateCurrentUser({ password: password.next })
  passwordUpdatedJustNow.value = true
  resetPasswordEditor()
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
    store.logout()
    router.push('/login')
  }
}

onBeforeRouteLeave(async () => {
  if ((!dirty.value && !hasUnsavedPassword.value) || !store.isAuthenticated.value) return true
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
  <div class="p-8 pt-4! space-y-12 sm:space-y-14">
    <EmptyState
      v-if="!store.isAuthenticated.value"
      icon="manage_accounts"
      title="Sign in to edit Account Settings"
      description="Switch to a demo persona or sign in to customize your profile, notifications, and privacy."
      action-label="Sign in as Demo Provider"
      @action="store.switchDemoUser(store.state.users.find((u) => u.role === 'provider')?.id ?? null)"
    >
      <RouterLink to="/login?redirect=/settings" class="btn btn-outline btn-sm">
        Open Sign In Page
      </RouterLink>
    </EmptyState>

    <div v-else class="space-y-6">
      <header>
        <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight">Account settings</h1>
        <p class="mt-1 text-sm text-base-content/65">
          Changes sync immediately to your public profile and browser storage.
        </p>
      </header>

      <form
        id="profile-settings-form"
        class="space-y-6"
        autocomplete="off"
        novalidate
        @submit.prevent="saveChanges"
      >
        <!-- Profile Section -->
        <section class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-5 sm:p-7 gap-5">
            <h2 class="card-title text-lg">Profile information</h2>

            <div class="grid grid-cols-1 md:grid-cols-[160px_minmax(0,1fr)] gap-6">
              <div class="flex flex-col items-center gap-3">
                <div class="avatar">
                  <div class="w-28 rounded-full ring ring-base-300 ring-offset-2 ring-offset-base-100">
                    <Transition name="fade-scale" mode="out-in">
                      <img :key="form.avatar" :src="form.avatar" :alt="form.name" />
                    </Transition>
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
                  <Transition name="fade-scale">
                    <span v-if="validationErrors.name" class="text-xs text-error pt-1">
                      {{ validationErrors.name }}
                    </span>
                  </Transition>
                </fieldset>

                <fieldset class="fieldset">
                  <legend class="fieldset-legend">Primary city</legend>
                  <BaseSelect
                    v-model="form.city"
                    :options="selectableCities"
                    menu-title="Metro Manila area"
                    icon="location_on"
                    class="w-full"
                  />
                </fieldset>

                <fieldset class="fieldset">
                  <legend class="fieldset-legend">Email address <span class="text-error">*</span></legend>
                  <input
                    v-model="form.email"
                    name="profile-contact-email"
                    type="email"
                    autocomplete="off"
                    class="input input-bordered w-full"
                    :class="{ 'input-error': validationErrors.email }"
                  />
                  <Transition name="fade-scale">
                    <span v-if="validationErrors.email" class="text-xs text-error pt-1">
                      {{ validationErrors.email }}
                    </span>
                  </Transition>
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
                <BaseTooltip text="Controls alerts when messages arrive" position="left" wrapper-class="w-full">
                  <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                    <span>
                      <strong class="text-sm">Direct messages</strong>
                      <small class="block text-xs text-base-content/60">Alerts when buyers or providers reply</small>
                    </span>
                    <input v-model="form.notifications.messages" type="checkbox" class="toggle toggle-primary toggle-sm" />
                  </label>
                </BaseTooltip>
                <BaseTooltip text="Controls notifications about listing activity" position="left" wrapper-class="w-full">
                  <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                    <span>
                      <strong class="text-sm">Listing activity</strong>
                      <small class="block text-xs text-base-content/60">Saves, views, and expiration reminders</small>
                    </span>
                    <input v-model="form.notifications.listingAlerts" type="checkbox" class="toggle toggle-primary toggle-sm" />
                  </label>
                </BaseTooltip>
                <BaseTooltip text="Controls safety reminders inside new chats" position="left" wrapper-class="w-full">
                  <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                    <span>
                      <strong class="text-sm">Safety reminders</strong>
                      <small class="block text-xs text-base-content/60">Show anti-scam tips inside new chats</small>
                    </span>
                    <input v-model="form.notifications.safetyTips" type="checkbox" class="toggle toggle-primary toggle-sm" />
                  </label>
                </BaseTooltip>
              </div>
            </div>
          </div>

          <div class="card bg-base-100 border border-base-300 shadow-sm">
            <div class="card-body p-5 sm:p-6 gap-2">
              <h2 class="card-title text-lg">Privacy &amp; contact safety</h2>
              <div class="divide-y divide-base-200">
                <BaseTooltip text="Makes your phone number visible on your profile" position="left" wrapper-class="w-full">
                  <label class="flex items-center justify-between gap-4 py-3 cursor-pointer">
                    <span>
                      <strong class="text-sm">Show mobile number publicly</strong>
                      <small class="block text-xs text-base-content/60">Off by default to reduce spam calls</small>
                    </span>
                    <input v-model="form.privacy.showPhone" type="checkbox" class="toggle toggle-primary toggle-sm" />
                  </label>
                </BaseTooltip>
                <BaseTooltip text="Shows your city instead of your exact street address" position="left" wrapper-class="w-full">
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
                </BaseTooltip>
              </div>
            </div>
          </div>
        </section>

        <!-- Account Mode / View Switcher -->
        <section class="card bg-base-100 border border-base-300 shadow-sm">
          <div class="card-body p-5 sm:p-7 gap-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 class="card-title text-lg">Account type &amp; view</h2>
                <p class="text-xs text-base-content/60">
                  Choose how your dashboard, navigation, and posting tools are tailored. You can switch anytime.
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
              <label
                class="flex items-start gap-3.5 rounded-box border p-4 cursor-pointer transition-colors"
                :class="
                  form.role === 'buyer'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-base-300 bg-base-100 hover:border-base-content/25'
                "
              >
                <input
                  v-model="form.role"
                  type="radio"
                  name="account-role"
                  value="buyer"
                  class="radio radio-primary radio-sm mt-0.5"
                />
                <div class="min-w-0 space-y-1">
                  <div class="flex items-center gap-1.5 font-bold text-sm">
                    <span class="material-symbols-outlined text-[18px] text-primary">shopping_bag</span>
                    <span>Buyer view</span>
                  </div>
                  <p class="text-xs text-base-content/65 leading-relaxed">
                    Focused on browsing listings, saving favorites, and messaging sellers or service pros.
                  </p>
                </div>
              </label>

              <label
                class="flex items-start gap-3.5 rounded-box border p-4 cursor-pointer transition-colors"
                :class="
                  form.role === 'provider'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-base-300 bg-base-100 hover:border-base-content/25'
                "
              >
                <input
                  v-model="form.role"
                  type="radio"
                  name="account-role"
                  value="provider"
                  class="radio radio-primary radio-sm mt-0.5"
                />
                <div class="min-w-0 space-y-1">
                  <div class="flex items-center gap-1.5 font-bold text-sm">
                    <span class="material-symbols-outlined text-[18px] text-primary">storefront</span>
                    <span>Provider view</span>
                  </div>
                  <p class="text-xs text-base-content/65 leading-relaxed">
                    Access features for posting listings, managing inquiries, and tracking analytics.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </section>
      </form>

      <!-- Accessibility (applies immediately) -->
      <section class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5 sm:p-6 gap-2">
          <h2 class="card-title text-lg">Accessibility</h2>
          <div class="divide-y divide-base-200">
            <BaseTooltip
              text="Increases contrast for text, borders, and focus rings across the site"
              position="left"
              wrapper-class="w-full"
            >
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
            </BaseTooltip>

            <BaseTooltip
              text="Switches the site typeface to OpenDyslexic for easier reading"
              position="left"
              wrapper-class="w-full"
            >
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
            </BaseTooltip>
          </div>
        </div>
      </section>

      <!-- Password & Security (isolated from profile form) -->
      <section class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-5 sm:p-6 gap-2">
          <h2 class="card-title text-lg">Password &amp; session</h2>

          <div class="divide-y divide-base-200">
            <!-- Row 1: Password summary + Progressive Disclosure editor -->
            <div class="py-3 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <span>
                  <strong class="text-sm">Password</strong>
                  <small
                    v-if="passwordUpdatedJustNow"
                    class="flex items-center gap-1 text-xs font-medium text-success"
                  >
                    <span class="material-symbols-outlined text-[15px]">check_circle</span>
                    Updated just now for this browser session
                  </small>
                  <small v-else class="block text-xs text-base-content/60">
                    •••••••••••• · Keep your account protected with a strong password
                  </small>
                </span>

                <button
                  v-if="!isChangingPassword"
                  type="button"
                  class="btn btn-outline btn-sm gap-1.5"
                  @click="openPasswordEditor"
                >
                  <span class="material-symbols-outlined text-[17px]">key</span>
                  Change password
                </button>
                <button
                  v-else
                  type="button"
                  class="btn btn-ghost btn-sm"
                  @click="resetPasswordEditor"
                >
                  Cancel
                </button>
              </div>

              <Transition name="fade-scale">
                <form
                  v-if="isChangingPassword"
                  class="rounded-box border border-base-300 bg-base-200/40 p-4 sm:p-5 space-y-4"
                  autocomplete="off"
                  novalidate
                  @submit.prevent="submitPasswordChange"
                >
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <fieldset v-if="requiresCurrentPassword" class="fieldset">
                      <legend class="fieldset-legend">Current password</legend>
                      <input
                        v-model="password.current"
                        name="current-pass"
                        :type="showPassword ? 'text' : 'password'"
                        autocomplete="current-password"
                        class="input input-bordered w-full bg-base-100"
                        :class="{ 'input-error': Boolean(passwordSubmitError) }"
                        @input="passwordSubmitError = ''"
                      />
                    </fieldset>

                    <fieldset class="fieldset">
                      <legend class="fieldset-legend">New password</legend>
                      <input
                        v-model="password.next"
                        name="new-pass"
                        :type="showPassword ? 'text' : 'password'"
                        autocomplete="new-password"
                        class="input input-bordered w-full bg-base-100"
                      />
                    </fieldset>

                    <fieldset class="fieldset">
                      <legend class="fieldset-legend">Confirm new password</legend>
                      <input
                        v-model="password.confirm"
                        name="confirm-pass"
                        :type="showPassword ? 'text' : 'password'"
                        autocomplete="new-password"
                        class="input input-bordered w-full bg-base-100"
                        :class="{
                          'input-error': password.confirm.length > 0 && !passwordRules.matches,
                        }"
                      />
                    </fieldset>
                  </div>

                  <ul class="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                    <li
                      class="flex items-center gap-1.5 transition-colors"
                      :class="passwordRules.minLength ? 'text-success font-medium' : 'text-base-content/60'"
                    >
                      <span class="material-symbols-outlined text-[16px]">
                        {{ passwordRules.minLength ? 'check_circle' : 'radio_button_unchecked' }}
                      </span>
                      At least 6 characters
                    </li>
                    <li
                      v-if="requiresCurrentPassword"
                      class="flex items-center gap-1.5 transition-colors"
                      :class="
                        password.next.length > 0 && passwordRules.different
                          ? 'text-success font-medium'
                          : 'text-base-content/60'
                      "
                    >
                      <span class="material-symbols-outlined text-[16px]">
                        {{
                          password.next.length > 0 && passwordRules.different
                            ? 'check_circle'
                            : 'radio_button_unchecked'
                        }}
                      </span>
                      Different from current password
                    </li>
                    <li
                      class="flex items-center gap-1.5 transition-colors"
                      :class="passwordRules.matches ? 'text-success font-medium' : 'text-base-content/60'"
                    >
                      <span class="material-symbols-outlined text-[16px]">
                        {{ passwordRules.matches ? 'check_circle' : 'radio_button_unchecked' }}
                      </span>
                      Passwords match
                    </li>
                  </ul>

                  <Transition name="fade-scale">
                    <p v-if="passwordSubmitError" class="text-xs text-error font-medium">
                      {{ passwordSubmitError }}
                    </p>
                  </Transition>

                  <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label class="label cursor-pointer gap-2 p-0">
                      <input v-model="showPassword" type="checkbox" class="checkbox checkbox-xs" />
                      <span class="label-text text-xs">Show passwords</span>
                    </label>

                    <div class="flex items-center gap-2 ml-auto">
                      <button type="button" class="btn btn-ghost btn-sm" @click="resetPasswordEditor">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        class="btn btn-primary btn-sm gap-1.5"
                        :disabled="!canSubmitPassword"
                      >
                        <span class="material-symbols-outlined text-[17px]">lock_reset</span>
                        Update password
                      </button>
                    </div>
                  </div>
                </form>
              </Transition>
            </div>

            <!-- Row 2: Active session & Sign out -->
            <div class="flex flex-wrap items-center justify-between gap-4 py-3">
              <span>
                <strong class="text-sm">Active session</strong>
                <small class="block text-xs text-base-content/60">
                  Signed in on this browser · Saved items and drafts stay stored locally
                </small>
              </span>
              <button type="button" class="btn btn-outline btn-error btn-sm gap-1.5" @click="handleSignOut">
                <span class="material-symbols-outlined text-[17px]">logout</span>
                Sign out
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Sticky Save Bar (Visible Only When Unsaved Profile Changes Exist) -->
      <Transition name="save-bar">
        <div v-if="dirty" class="sticky bottom-4 z-20 pt-2">
          <div
            class="flex flex-wrap items-center justify-between gap-3 rounded-box border border-primary/40 bg-base-100/95 px-4 py-3 shadow-lg ring-1 ring-primary/10 backdrop-blur-md"
          >
            <div class="flex items-center gap-2 text-xs sm:text-sm">
              <span class="font-medium text-base-content">You have unsaved changes</span>
            </div>

            <div class="flex items-center gap-2 ml-auto">
              <button type="button" class="btn btn-ghost btn-sm" @click="discardChanges">
                Discard
              </button>
              <button
                type="submit"
                form="profile-settings-form"
                class="btn btn-primary btn-sm gap-1.5"
              >
                <span class="material-symbols-outlined text-[18px]">save</span>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.save-bar-enter-active {
  transition:
    opacity 180ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1)),
    transform 180ms var(--ease-out-expo, cubic-bezier(0.22, 1, 0.36, 1));
}

.save-bar-leave-active {
  transition:
    opacity 130ms ease-out,
    transform 130ms ease-out;
}

.save-bar-enter-from,
.save-bar-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (prefers-reduced-motion: reduce) {
  .save-bar-enter-active,
  .save-bar-leave-active {
    transition: none;
  }
}
</style>