/**
 * Programmatic Route Configuration
 * 
 * Using vue-router with manual route definitions instead of file-based routing.
 * This allows testing if file-based routing contributes to memory leaks.
 * 
 * TO REVERT: 
 * 1. Comment out the pages:extend hook in nuxt.config.ts
 * 2. Replace router-link with NuxtLink in all pages
 * 3. Routes will automatically be generated from pages directory
 */

import type { NuxtPage } from 'nuxt/schema'

export const routes: NuxtPage[] = [
  {
    name: 'index',
    path: '/',
    file: '~/pages/index.vue',
  },
  {
    name: 'home',
    path: '/home',
    file: '~/pages/home.vue',
  },
  {
    name: 'app-id',
    path: '/app/:id',
    file: '~/pages/app/[id].vue',
  },
  {
    name: 'collections',
    path: '/collections',
    file: '~/pages/collections.vue',
  },
  {
    name: 'explore',
    path: '/explore',
    file: '~/pages/explore.vue',
  },
]

