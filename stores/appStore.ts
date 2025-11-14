/**
 * App Store - Manages application details and related data
 * 
 * POTENTIAL MEMORY LEAK SOURCES:
 * - Large nested objects stored in state
 * - Data not cleared between SSR requests
 * - Computed properties creating closures that retain references
 */

import { defineStore } from 'pinia'

export interface AppDetails {
  id: string
  name: string
  version: string
  description: string
  developer: string
  category: string
  rating: string
  downloads: number
  size: string
  releaseDate: string
  screenshots: string[]
  features: string[]
  reviews: Review[]
}

export interface Review {
  id: string
  user: string
  rating: number
  comment: string
  date: string
}

export interface RelatedApps {
  related: any[]
  similarByCategory: any[]
  byDeveloper: any[]
}

interface AppState {
  currentApp: AppDetails | null
  relatedApps: RelatedApps | null
  loading: boolean
  error: any
  // History of viewed apps - this can grow indefinitely!
  viewHistory: string[]
  // Cache of app details - accumulates over time
  appCache: Record<string, AppDetails>
  fetchCount: number
}

export const useAppStore = defineStore('app', {
  state: (): AppState => ({
    currentApp: null,
    relatedApps: null,
    loading: false,
    error: null,
    viewHistory: [],
    appCache: {},
    fetchCount: 0,
  }),

  getters: {
    hasCurrentApp: (state): boolean => {
      return state.currentApp !== null
    },

    currentAppId: (state): string | null => {
      return state.currentApp?.id || null
    },

    totalReviews: (state): number => {
      return state.currentApp?.reviews.length || 0
    },

    averageRating: (state): number => {
      if (!state.currentApp?.reviews.length) return 0
      const sum = state.currentApp.reviews.reduce((acc, review) => acc + review.rating, 0)
      return sum / state.currentApp.reviews.length
    },

    recentReviews: (state): Review[] => {
      if (!state.currentApp?.reviews) return []
      return [...state.currentApp.reviews]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
    },

    relatedCount: (state): number => {
      if (!state.relatedApps) return 0
      return (
        (state.relatedApps.related?.length || 0) +
        (state.relatedApps.similarByCategory?.length || 0) +
        (state.relatedApps.byDeveloper?.length || 0)
      )
    },

    viewHistoryCount: (state): number => {
      return state.viewHistory.length
    },

    cachedAppsCount: (state): number => {
      return Object.keys(state.appCache).length
    },

    // Expensive computed getter that processes all cached data
    allCachedAppNames: (state): string[] => {
      return Object.values(state.appCache).map(app => app.name)
    },
  },

  actions: {
    async fetchAppDetails(appId: string) {
      this.loading = true
      this.error = null
      
      try {
        // Check cache first (cache grows indefinitely!)
        if (this.appCache[appId]) {
          console.log(`[AppStore] Using cached data for app ${appId}`)
          this.currentApp = this.appCache[appId]
          this.addToHistory(appId)
          this.loading = false
          return
        }

        // Fetch from API via server route
        const response = await $fetch<any>(`/api/apps/${appId}`)
        
        this.currentApp = response.data
        // Store in cache (accumulates over time!)
        this.appCache[appId] = response.data
        this.addToHistory(appId)
        this.fetchCount++
        
        console.log(`[AppStore] Fetched app ${appId}, cache size: ${this.cachedAppsCount}`)
      } catch (err) {
        this.error = err
        console.error(`[AppStore] Failed to fetch app ${appId}:`, err)
      } finally {
        this.loading = false
      }
    },

    async fetchRelatedApps(appId: string) {
      try {
        const response = await $fetch<any>(`/api/apps/${appId}/related`)
        this.relatedApps = response.data
        console.log(`[AppStore] Fetched related apps for ${appId}`)
      } catch (err) {
        console.error(`[AppStore] Failed to fetch related apps:`, err)
      }
    },

    addToHistory(appId: string) {
      // History grows indefinitely - never cleared!
      if (!this.viewHistory.includes(appId)) {
        this.viewHistory.push(appId)
      }
      
      // Keep only last 50 items (but this still accumulates across SSR requests!)
      if (this.viewHistory.length > 50) {
        this.viewHistory = this.viewHistory.slice(-50)
      }
    },

    clearCache() {
      this.appCache = {}
      console.log('[AppStore] Cache cleared')
    },

    clearHistory() {
      this.viewHistory = []
      console.log('[AppStore] History cleared')
    },

    reset() {
      this.currentApp = null
      this.relatedApps = null
      this.error = null
      this.viewHistory = []
      this.appCache = {}
      this.fetchCount = 0
    },
  },
})

