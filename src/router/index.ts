import { createRouter, createWebHistory } from 'vue-router'

import HomePage from '../pages/HomePage.vue'
import ServicesPage from '../pages/ServicesPage.vue'
import LoginPage from '../pages/LoginPage.vue'
import DashboardPage from '../pages/DashboardPage.vue'
import MessagingPage from '../pages/MessagingPage.vue'
import ListingCreatePage from '../pages/ListingCreatePage.vue'
import ProviderProfilePage from '../pages/ProviderProfilePage.vue'
import ListingDetailsPage from '../pages/ListingDetailsPage.vue'
import AccountSettingsPage from '../pages/AccountSettingsPage.vue'
import HelpSafetyPage from '../pages/HelpSafetyPage.vue'
import NotFoundPage from '../pages/NotFoundPage.vue'

// 1. Add this at the top of src/router/index.ts (right after imports)
declare module 'vue-router' {
  interface RouteMeta {
    hideFooter?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage, meta: { title: 'Home' } },
    { path: '/services', name: 'services', component: ServicesPage, meta: { title: 'Browse Listings', hideFooter: true } },
    { path: '/login', name: 'login', component: LoginPage, meta: { title: 'Sign In', hideFooter: true } },
    { path: '/dashboard', name: 'dashboard', component: DashboardPage, meta: { title: 'Dashboard', hideFooter: true } },
    { path: '/messaging', name: 'messaging', component: MessagingPage, meta: { title: 'Messages', hideFooter: true } },
    { path: '/new-listing', name: 'new-listing', component: ListingCreatePage, meta: { title: 'Post an Ad', hideFooter: true } },
    {
      path: '/listing/:id/edit',
      name: 'edit-listing',
      component: ListingCreatePage,
      props: true,
      meta: { title: 'Edit Listing', hideFooter: true },
    },
    {
      path: '/profile/:id?',
      alias: '/provider/:id?',
      name: 'provider',
      component: ProviderProfilePage,
      props: true,
      meta: { title: 'Member Profile', hideFooter: true },
    },
    {
      path: '/listing/:id',
      name: 'listing-details',
      component: ListingDetailsPage,
      props: true,
      meta: { title: 'Listing Details', hideFooter: true },
    },
    { path: '/settings', name: 'settings', component: AccountSettingsPage, meta: { title: 'Account Settings', hideFooter: true } },
    { path: '/help', name: 'help', component: HelpSafetyPage, meta: { title: 'Help & Safety' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage, meta: { title: 'Page Not Found' } },
  ],
  scrollBehavior(to) {
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth', top: 24 }
    }
    return { top: 0, left: 0, behavior: 'smooth' }
  },
})

router.afterEach((to) => {
  const pageTitle = typeof to.meta.title === 'string' ? to.meta.title : 'Craigslist'
  document.title = `${pageTitle} · Craigslist Local`
})

export default router