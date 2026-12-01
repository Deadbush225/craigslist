<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { metroCities } from '../data/mockData'
import { useAppStore } from '../stores/useAppStore'
import BaseSelect from '../components/BaseSelect.vue'

const route = useRoute()
const router = useRouter()
const store = useAppStore()

const mode = ref<'login' | 'register'>('login')
const showPassword = ref(false)
const showForgotHint = ref(false)
const formError = ref('')

// Login fields
const loginEmail = ref('saulgoodman@email.com')
const loginPassword = ref('saul12345')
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
    : '/',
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

  const result = store.login(loginEmail.value, loginPassword.value)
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
    password: regPassword.value,
    city: regCity.value,
    role: regRole.value,
  })

  if (!result.ok) {
    formError.value = result.error ?? 'Unable to create account.'
    return
  }
  router.push(redirectTarget.value)
}

</script>

<template>
  <div class="page-container h-full max-w-4xl align-center justify-center">
    <div class="mx-auto flex flex-col lg:flex-row gap-6 items-start justify-center">
      <!-- Main Auth Card -->
      <section class="card w-full bg-base-100 border border-base-300 shadow-sm">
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
          <Transition name="fade-scale">
            <div v-if="formError" role="alert" class="alert alert-error alert-soft text-sm py-2.5 animate-shake">
              <span class="material-symbols-outlined text-[20px]">error</span>
              <span>{{ formError }}</span>
            </div>
          </Transition>

          <!-- Login Form -->
          <Transition name="fade-scale" mode="out-in">
          <form v-if="mode === 'login'" key="login" class="space-y-4" novalidate @submit.prevent="handleLogin">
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

            <Transition name="collapse-panel">
            <div v-if="showForgotHint" class="motion-collapse">
              <div class="alert alert-info alert-soft text-xs py-2.5">
                <span class="material-symbols-outlined text-[18px]">info</span>
                <span>
                  Saul Goodman: saulgoodman@email.com / saul12345
                </span>
              </div>
            </div>
            </Transition>

            <button type="submit" class="btn btn-primary w-full">
              <span class="material-symbols-outlined text-[18px]">login</span>
              Sign In
            </button>
          </form>

          <!-- Register Form -->
          <form v-else key="register" class="space-y-4" novalidate @submit.prevent="handleRegister">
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
                <BaseSelect v-model="regCity" :options="selectableCities" />
              </fieldset>

              <fieldset class="fieldset">
                <legend class="fieldset-legend">Account type</legend>
                <BaseSelect
                  v-model="regRole"
                  :options="[
                    { label: 'Buyer', value: 'buyer' },
                    { label: 'Service Provider', value: 'provider' },
                  ]"/>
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
          </Transition>
        </div>
      </section>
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
