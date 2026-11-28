<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'

const route = useRoute()
const router = useRouter()
const store = useAppStore()

const mode = ref<'login' | 'register'>('login')
const showPassword = ref(false)
const showForgotHint = ref(false)
const formError = ref('')

// Login fields
const loginEmail = ref('angela.flores@localmail.ph')
const loginPassword = ref('demo-pass-123')
const rememberMe = ref(true)

// Register fields
const regName = ref('')
const regEmail = ref('')
const regPassword = ref('')
const regCity = ref('Quezon City')
const regRole = ref<'buyer' | 'provider'>('buyer')

const selectableCities = computed(() => metroCities.filter((c) => c !== 'All Metro Manila'))

const redirectTarget = computed(() =>
  typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
    ? route.query.redirect
    : '/dashboard',
)

function switchMode(next: 'login' | 'register') {
  mode.value = next
  formError.value = ''
  showForgotHint.value = false
}

function handleLogin() {
  formError.value = ''
  if (!loginEmail.value.trim()) {
    formError.value = 'Please enter your email address.'
    return
  }
  if (loginPassword.value.length < 4) {
    formError.value = 'Please enter a password of at least 4 characters.'
    return
  }

  const result = store.login(loginEmail.value)
  if (!result.ok) {
    formError.value = result.error ?? 'Unable to sign in.'
    return
  }
  router.push(redirectTarget.value)
}

function handleRegister() {
  formError.value = ''
  if (regName.value.trim().length < 2) {
    formError.value = 'Please enter your full name (at least 2 characters).'
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.value.trim())) {
    formError.value = 'Please enter a valid email address (e.g., name@example.com).'
    return
  }
  if (regPassword.value.length < 6) {
    formError.value = 'Password must be at least 6 characters long.'
    return
  }

  const result = store.register({
    name: regName.value,
    email: regEmail.value,
    city: regCity.value,
    role: regRole.value,
  })

  if (!result.ok) {
    formError.value = result.error ?? 'Unable to create account.'
    return
  }
  router.push(redirectTarget.value)
}

function signInAsDemo(userId: number | null) {
  store.switchDemoUser(userId)
  router.push(userId === null ? '/' : redirectTarget.value)
}
</script>

<template>
  <div class="page-container max-w-4xl">
    <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-6 items-start">
      <!-- Main Auth Card -->
      <section class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-6 sm:p-8 gap-5">
          <div class="flex items-start gap-3">
            <div class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <span class="material-symbols-outlined text-2xl">
                {{ mode === 'login' ? 'lock' : 'person_add' }}
              </span>
            </div>
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {{ mode === 'login' ? 'Welcome back' : 'Create your account' }}
              </h1>
              <p class="text-sm text-base-content/65 mt-0.5">
                {{
                  mode === 'login'
                    ? 'Sign in to manage listings, drafts, saved items, and chats.'
                    : 'Join Craigslist Local to post ads and message verified members.'
                }}
              </p>
            </div>
          </div>

          <!-- Mode Tabs -->
          <div role="tablist" class="tabs tabs-box bg-base-200 p-1">
            <button
              type="button"
              role="tab"
              class="tab flex-1 font-semibold"
              :class="{ 'tab-active bg-base-100 shadow-xs': mode === 'login' }"
              @click="switchMode('login')"
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              class="tab flex-1 font-semibold"
              :class="{ 'tab-active bg-base-100 shadow-xs': mode === 'register' }"
              @click="switchMode('register')"
            >
              Create Account
            </button>
          </div>

          <!-- Error Alert (H9) -->
          <div v-if="formError" role="alert" class="alert alert-error alert-soft text-sm py-2.5">
            <span class="material-symbols-outlined text-[20px]">error</span>
            <span>{{ formError }}</span>
          </div>

          <!-- Login Form -->
          <form v-if="mode === 'login'" class="space-y-4" novalidate @submit.prevent="handleLogin">
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Email address</legend>
              <label class="input input-bordered flex items-center gap-2 w-full">
                <span class="material-symbols-outlined text-[18px] text-base-content/50">mail</span>
                <input
                  v-model="loginEmail"
                  type="email"
                  class="grow"
                  placeholder="angela.flores@localmail.ph"
                  autocomplete="email"
                  required
                />
              </label>
            </fieldset>

            <fieldset class="fieldset">
              <legend class="fieldset-legend">Password</legend>
              <label class="input input-bordered flex items-center gap-2 w-full">
                <span class="material-symbols-outlined text-[18px] text-base-content/50">key</span>
                <input
                  v-model="loginPassword"
                  :type="showPassword ? 'text' : 'password'"
                  class="grow"
                  placeholder="Enter your password"
                  autocomplete="current-password"
                  required
                />
                <button
                  type="button"
                  class="btn btn-ghost btn-xs btn-circle"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  @click="showPassword = !showPassword"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showPassword ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </label>
            </fieldset>

            <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
              <label class="label cursor-pointer gap-2 p-0">
                <input v-model="rememberMe" type="checkbox" class="checkbox checkbox-primary checkbox-xs" />
                <span class="label-text text-xs">Keep me signed in on this browser</span>
              </label>
              <button
                type="button"
                class="link link-primary text-xs font-semibold"
                @click="showForgotHint = !showForgotHint"
              >
                Forgot password?
              </button>
            </div>

            <div v-if="showForgotHint" class="alert alert-info alert-soft text-xs py-2.5">
              <span class="material-symbols-outlined text-[18px]">info</span>
              <span>
                This prototype stores accounts locally in your browser. Any 4+ character password works for
                demo accounts, or pick a persona on the right.
              </span>
            </div>

            <button type="submit" class="btn btn-primary w-full">
              <span class="material-symbols-outlined text-[18px]">login</span>
              Sign In
            </button>
          </form>

          <!-- Register Form -->
          <form v-else class="space-y-4" novalidate @submit.prevent="handleRegister">
            <fieldset class="fieldset">
              <legend class="fieldset-legend">Full name</legend>
              <label class="input input-bordered flex items-center gap-2 w-full">
                <span class="material-symbols-outlined text-[18px] text-base-content/50">person</span>
                <input
                  v-model="regName"
                  type="text"
                  class="grow"
                  placeholder="e.g., Marco Reyes"
                  required
                />
              </label>
            </fieldset>

            <fieldset class="fieldset">
              <legend class="fieldset-legend">Email address</legend>
              <label class="input input-bordered flex items-center gap-2 w-full">
                <span class="material-symbols-outlined text-[18px] text-base-content/50">mail</span>
                <input
                  v-model="regEmail"
                  type="email"
                  class="grow"
                  placeholder="marco.reyes@example.com"
                  required
                />
              </label>
            </fieldset>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <fieldset class="fieldset">
                <legend class="fieldset-legend">City / Area</legend>
                <select v-model="regCity" class="select select-bordered w-full">
                  <option v-for="city in selectableCities" :key="city" :value="city">
                    {{ city }}
                  </option>
                </select>
              </fieldset>

              <fieldset class="fieldset">
                <legend class="fieldset-legend">Account type</legend>
                <select v-model="regRole" class="select select-bordered w-full">
                  <option value="buyer">Buyer / Seeker</option>
                  <option value="provider">Service Provider / Seller</option>
                </select>
              </fieldset>
            </div>

            <fieldset class="fieldset">
              <legend class="fieldset-legend">Password</legend>
              <label class="input input-bordered flex items-center gap-2 w-full">
                <span class="material-symbols-outlined text-[18px] text-base-content/50">key</span>
                <input
                  v-model="regPassword"
                  :type="showPassword ? 'text' : 'password'"
                  class="grow"
                  placeholder="Minimum 6 characters"
                  required
                />
                <button
                  type="button"
                  class="btn btn-ghost btn-xs btn-circle"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  @click="showPassword = !showPassword"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showPassword ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </label>
            </fieldset>

            <button type="submit" class="btn btn-primary w-full">
              <span class="material-symbols-outlined text-[18px]">person_add</span>
              Create Account
            </button>
          </form>
        </div>
      </section>

      <!-- Instant Demo Persona Switcher (H7 Efficiency for Usability Tests) -->
      <aside class="card bg-base-100 border border-base-300 shadow-sm">
        <div class="card-body p-6 gap-4">
          <div>
            <span class="badge badge-primary badge-soft badge-sm font-semibold">HCI Testing Helper</span>
            <h2 class="card-title text-lg mt-2">Instant Demo Personas</h2>
            <p class="text-xs text-base-content/65 mt-1">
              Switch accounts with one click to test buyer, seller/provider, or guest flows without
              re-typing credentials.
            </p>
          </div>

          <div class="space-y-2.5">
            <button
              v-for="user in store.state.users.slice(0, 3)"
              :key="user.id"
              type="button"
              class="w-full flex items-center gap-3 rounded-box border p-3 text-left transition hover:border-primary hover:bg-primary/5"
              :class="
                store.state.currentUserId === user.id
                  ? 'border-primary bg-primary/5'
                  : 'border-base-300 bg-base-100'
              "
              @click="signInAsDemo(user.id)"
            >
              <div class="avatar">
                <div class="w-10 rounded-full">
                  <img :src="user.avatar" :alt="user.name" />
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <strong class="text-sm truncate">{{ user.name }}</strong>
                  <span class="badge badge-xs badge-ghost capitalize">{{ user.role }}</span>
                </div>
                <p class="text-xs text-base-content/60 truncate">{{ user.email }}</p>
              </div>
              <span
                v-if="store.state.currentUserId === user.id"
                class="material-symbols-outlined text-primary text-[20px]"
              >
                check_circle
              </span>
            </button>

            <button
              type="button"
              class="btn btn-outline btn-sm w-full gap-1.5"
              @click="signInAsDemo(null)"
            >
              <span class="material-symbols-outlined text-[18px]">person_off</span>
              Continue browsing as Guest
            </button>
          </div>

          <div class="rounded-box bg-base-200/70 p-3 text-xs text-base-content/70 space-y-1">
            <p class="font-semibold text-base-content">No backend required</p>
            <p>
              All accounts, listings, and chats are persisted in your browser's local storage. Use
              <strong>Reset Demo Data</strong> in the sidebar anytime to start fresh.
            </p>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.auth-shell,
.auth-layout {
  display: block;
}

.auth-card {
  padding: 24px;
}

.auth-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.auth-header .material-symbols-outlined {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: var(--primary-soft);
  color: var(--primary);
}

.auth-header h1 {
  margin: 0;
  font-size: clamp(2rem, 2.8vw, 2.8rem);
  letter-spacing: -0.05em;
}

.auth-header p {
  margin: 0;
  color: var(--muted);
}

.auth-tabs {
  display: flex;
  gap: 10px;
  margin-top: 18px;
  margin-bottom: 12px;
}

.auth-tab {
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.75);
  border-radius: 999px;
  padding: 8px 14px;
  color: var(--muted);
  font-weight: 700;
}

.auth-tab--active {
  background: var(--primary);
  color: white;
  border-color: transparent;
}

.field-with-icon {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.field-with-icon input {
  border: 0;
  background: transparent;
  outline: none;
  padding: 12px 0;
  width: 100%;
}

.password-toggle {
  border: 0;
  background: transparent;
  color: var(--muted);
}

.divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 18px 0;
  color: var(--muted);
  text-transform: uppercase;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border);
}

.social-row {
  display: flex;
  gap: 12px;
}

.social-button {
  flex: 1;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.7);
  font-weight: 700;
}

.auth-layout {
  display: flex;
  align-items: center;
  justify-content: center;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-top: 16px;
}

.auth-form label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-weight: 700;
  color: var(--text);
}

.auth-form input,
.auth-form textarea {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--text);
  outline: none;
  padding: 0;
  font: inherit;
}

.auth-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.checkbox-row {
  display: inline-flex;
  flex-direction: row !important;
  align-items: center;
  gap: 8px;
  font-weight: 600 !important;
}

.auth-row a,
.auth-form span {
  color: var(--muted);
}

.auth-row a {
  color: var(--primary);
  font-weight: 700;
}
</style>
