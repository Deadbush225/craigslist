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

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage, meta: { title: 'Home' } },
    { path: '/services', name: 'services', component: ServicesPage, meta: { title: 'Browse Listings' } },
    { path: '/login', name: 'login', component: LoginPage, meta: { title: 'Sign In' } },
    { path: '/dashboard', name: 'dashboard', component: DashboardPage, meta: { title: 'Dashboard' } },
    { path: '/messaging', name: 'messaging', component: MessagingPage, meta: { title: 'Messages' } },
    { path: '/new-listing', name: 'new-listing', component: ListingCreatePage, meta: { title: 'Post an Ad' } },
    {
      path: '/listing/:id/edit',
      name: 'edit-listing',
      component: ListingCreatePage,
      props: true,
      meta: { title: 'Edit Listing' },
    },
    {
      path: '/provider/:id?',
      name: 'provider',
      component: ProviderProfilePage,
      props: true,
      meta: { title: 'Provider Profile' },
    },
    {
      path: '/listing/:id',
      name: 'listing-details',
      component: ListingDetailsPage,
      props: true,
      meta: { title: 'Listing Details' },
    },
    { path: '/settings', name: 'settings', component: AccountSettingsPage, meta: { title: 'Account Settings' } },
    { path: '/help', name: 'help', component: HelpSafetyPage, meta: { title: 'Help & Safety' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage, meta: { title: 'Page Not Found' } },
  ],
  scrollBehavior() {
    return { top: 0, left: 0, behavior: 'smooth' }
  },
})

router.afterEach((to) => {
  const pageTitle = typeof to.meta.title === 'string' ? to.meta.title : 'Craigslist'
  document.title = `${pageTitle} · Craigslist Local`
})

export default router