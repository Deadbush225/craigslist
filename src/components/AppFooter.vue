<script setup lang="ts">
import BaseTooltip from './BaseTooltip.vue'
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
  <footer v-reveal class="mt-10 bg-neutral text-neutral-content">
    <div class="mx-auto max-w-7xl px-6 py-10">
      <div class="grid gap-8 md:grid-cols-4">
        <div class="md:col-span-2 space-y-3">
          <BrandLogo inverted subtitle="Metro Manila · User-Centric Redesign" />
          <p class="max-w-md text-sm text-neutral-content/75">
            Find verified local services, housing, jobs, and neighborhood classifieds with transparent
            pricing, direct messaging, and built-in meetup safety guidance.
          </p>
          <div class="flex flex-wrap items-center gap-3 pt-1">
            <BaseTooltip text="Restore demo listings, messages, and settings" position="top">
              <button
                type="button"
                class="btn btn-ghost btn-xs text-warning hover:bg-neutral-focus gap-1"
                @click="handleResetDemo"
              >
                <span class="material-symbols-outlined text-[16px]">restart_alt</span>
                Reset Demo Data
              </button>
            </BaseTooltip>
          </div>
        </div>

        <div>
          <h4 class="footer-title">Explore</h4>
          <ul class="grid gap-2 text-sm">
            <li><RouterLink to="/services" class="link link-hover transition-opacity duration-150 hover:opacity-75">Browse all listings</RouterLink></li>
            <li><RouterLink to="/new-listing" class="link link-hover transition-opacity duration-150 hover:opacity-75">Post an ad</RouterLink></li>
            <li><RouterLink to="/dashboard" class="link link-hover transition-opacity duration-150 hover:opacity-75">Dashboard & Saved</RouterLink></li>
            <li><RouterLink to="/messaging" class="link link-hover transition-opacity duration-150 hover:opacity-75">Messages</RouterLink></li>
          </ul>
        </div>

        <div>
          <h4 class="footer-title">Trust & Help</h4>
          <ul class="grid gap-2 text-sm">
            <li><RouterLink to="/help" class="link link-hover transition-opacity duration-150 hover:opacity-75">Help & Safety Center</RouterLink></li>
            <li><RouterLink to="/help#scam-prevention" class="link link-hover transition-opacity duration-150 hover:opacity-75">Avoiding scams</RouterLink></li>
            <li><RouterLink to="/settings" class="link link-hover transition-opacity duration-150 hover:opacity-75">Account & privacy</RouterLink></li>
            <li><RouterLink to="/login" class="link link-hover transition-opacity duration-150 hover:opacity-75">Sign in / Switch account</RouterLink></li>
          </ul>
        </div>
      </div>
    </div>
  </footer>
</template>