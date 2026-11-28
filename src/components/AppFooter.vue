<script setup lang="ts">
import BrandLogo from './BrandLogo.vue'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()

async function handleResetDemo() {
  const confirmed = await store.askConfirm({
    title: 'Reset all demo data?',
    message:
      'This clears your browser storage and restores the original sample listings, messages, saved items, and demo accounts.',
    confirmText: 'Reset Demo Data',
    cancelText: 'Keep Current State',
    tone: 'warning',
  })

  if (confirmed) {
    store.resetDemoData()
  }
}
</script>

<template>
  <footer class="mt-10 bg-neutral text-neutral-content">
    <div class="mx-auto max-w-7xl px-6 py-10">
      <div class="grid gap-8 md:grid-cols-4">
        <div class="md:col-span-2 space-y-3">
          <BrandLogo inverted subtitle="Metro Manila · User-Centric Redesign" />
          <p class="max-w-md text-sm text-neutral-content/75">
            Find verified local services, housing, jobs, and neighborhood classifieds with transparent
            pricing, direct messaging, and built-in meetup safety guidance.
          </p>
          <div class="flex flex-wrap items-center gap-3 pt-1">
            <span class="badge badge-outline badge-sm text-neutral-content/75">
              State saved locally in browser
            </span>
            <button
              type="button"
              class="btn btn-ghost btn-xs text-warning hover:bg-neutral-focus gap-1"
              @click="handleResetDemo"
            >
              <span class="material-symbols-outlined text-[16px]">restart_alt</span>
              Reset Demo Data
            </button>
          </div>
        </div>

        <div>
          <h4 class="footer-title">Explore</h4>
          <ul class="grid gap-2 text-sm">
            <li><RouterLink to="/services" class="link link-hover">Browse all listings</RouterLink></li>
            <li><RouterLink to="/new-listing" class="link link-hover">Post an ad</RouterLink></li>
            <li><RouterLink to="/dashboard" class="link link-hover">Dashboard & Saved</RouterLink></li>
            <li><RouterLink to="/messaging" class="link link-hover">Messages</RouterLink></li>
          </ul>
        </div>

        <div>
          <h4 class="footer-title">Trust & Help</h4>
          <ul class="grid gap-2 text-sm">
            <li><RouterLink to="/help" class="link link-hover">Help & Safety Center</RouterLink></li>
            <li><RouterLink to="/help#scam-prevention" class="link link-hover">Avoiding scams</RouterLink></li>
            <li><RouterLink to="/settings" class="link link-hover">Account & privacy</RouterLink></li>
            <li><RouterLink to="/login" class="link link-hover">Sign in / Switch account</RouterLink></li>
          </ul>
        </div>
      </div>

      <div class="mt-8 border-t border-neutral-content/15 pt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-content/60">
        <span>Craigslist Local Prototype · Designed for Nielsen's 10 Usability Heuristics</span>
        <span>Never wire money or pay deposits before inspecting in person.</span>
      </div>
    </div>
  </footer>
</template>