import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    // Trips are what's opened most (packing for the next one), so they're home.
    path: '/',
    redirect: { name: 'trips' },
  },
  {
    path: '/trips',
    name: 'trips',
    component: () => import('@/views/TripsView.vue'),
  },
  {
    // ?template=<id> (repeatable) preselects templates to start from.
    path: '/trips/new',
    name: 'trip-new',
    component: () => import('@/views/NewTripView.vue'),
  },
  {
    path: '/trips/:id',
    name: 'trip',
    component: () => import('@/views/TripView.vue'),
    props: true,
  },
  {
    path: '/templates',
    name: 'templates',
    component: () => import('@/views/TemplatesView.vue'),
  },
  {
    path: '/templates/:id',
    name: 'template',
    component: () => import('@/views/TemplateView.vue'),
    props: true,
  },
  {
    path: '/inventory',
    name: 'inventory',
    component: () => import('@/views/InventoryView.vue'),
  },
  {
    // Not in the navigation: reached from the inventory, templates, trips and settings.
    path: '/import',
    name: 'import',
    component: () => import('@/views/ImportView.vue'),
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
  },
]

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
