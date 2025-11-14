/**
 * Explore Store - Manages explore page with filters and pagination
 * 
 * POTENTIAL MEMORY LEAK SOURCES:
 * - Paginated data accumulating across pages
 * - Filter state retaining large objects
 * - Search history growing indefinitely
 */

import { defineStore } from 'pinia'

export interface ExploreItem {
  id: string
  name: string
  title: string
  description: string
  price: number
  category: string
  rating: string
  inStock: boolean
  createdAt: string
  updatedAt: string
}

export interface ExploreFilters {
  categories: string[]
  priceRanges: string[]
  ratings: string[]
}

export interface Pagination {
  page: number
  perPage: number
  total: number
  hasMore: boolean
}

interface ExploreState {
  items: ExploreItem[]
  filters: ExploreFilters | null
  pagination: Pagination | null
  selectedCategory: string | null
  selectedSort: string
  loading: boolean
  error: any
  // Search history accumulates
  searchHistory: string[]
  // Cached pages accumulate
  pageCache: Record<number, ExploreItem[]>
  fetchCount: number
}

export const useExploreStore = defineStore('explore', {
  state: (): ExploreState => ({
    items: [],
    filters: null,
    pagination: null,
    selectedCategory: null,
    selectedSort: 'newest',
    loading: false,
    error: null,
    searchHistory: [],
    pageCache: {},
    fetchCount: 0,
  }),

  getters: {
    totalItems: (state): number => {
      return state.items.length
    },

    inStockItems: (state): ExploreItem[] => {
      return state.items.filter(item => item.inStock)
    },

    outOfStockItems: (state): ExploreItem[] => {
      return state.items.filter(item => !item.inStock)
    },

    itemsByCategory: (state): Record<string, ExploreItem[]> => {
      return state.items.reduce((acc, item) => {
        if (!acc[item.category]) {
          acc[item.category] = []
        }
        acc[item.category].push(item)
        return acc
      }, {} as Record<string, ExploreItem[]>)
    },

    averagePrice: (state): number => {
      if (state.items.length === 0) return 0
      const sum = state.items.reduce((acc, item) => acc + item.price, 0)
      return Math.round(sum / state.items.length)
    },

    highRatedItems: (state): ExploreItem[] => {
      return state.items.filter(item => parseFloat(item.rating) >= 4.0)
    },

    recentSearches: (state): string[] => {
      return state.searchHistory.slice(-10)
    },

    cachedPagesCount: (state): number => {
      return Object.keys(state.pageCache).length
    },
  },

  actions: {
    async fetchExploreData(page = 1, category?: string, sort?: string) {
      this.loading = true
      this.error = null
      
      try {
        // Check cache first
        if (this.pageCache[page]) {
          console.log(`[ExploreStore] Using cached data for page ${page}`)
          this.items = this.pageCache[page]
          this.loading = false
          return
        }

        const params: any = { page }
        if (category) params.category = category
        if (sort) params.sort = sort

        const query = new URLSearchParams(params).toString()
        const response = await $fetch<any>(`/api/explore?${query}`)
        
        this.items = response.data.items
        this.filters = response.data.filters
        this.pagination = response.data.pagination
        
        // Cache the page data (accumulates!)
        this.pageCache[page] = response.data.items
        
        if (category) this.selectedCategory = category
        if (sort) this.selectedSort = sort
        
        this.fetchCount++
        
        console.log(`[ExploreStore] Fetched page ${page}, cache size: ${this.cachedPagesCount}`)
      } catch (err) {
        this.error = err
        console.error('[ExploreStore] Failed to fetch explore data:', err)
      } finally {
        this.loading = false
      }
    },

    addToSearchHistory(query: string) {
      if (!this.searchHistory.includes(query)) {
        this.searchHistory.push(query)
      }
      
      // Keep only last 20 searches (but still accumulates across SSR!)
      if (this.searchHistory.length > 20) {
        this.searchHistory = this.searchHistory.slice(-20)
      }
    },

    clearCache() {
      this.pageCache = {}
      console.log('[ExploreStore] Page cache cleared')
    },

    clearSearchHistory() {
      this.searchHistory = []
      console.log('[ExploreStore] Search history cleared')
    },

    reset() {
      this.items = []
      this.filters = null
      this.pagination = null
      this.selectedCategory = null
      this.selectedSort = 'newest'
      this.error = null
      this.searchHistory = []
      this.pageCache = {}
      this.fetchCount = 0
    },
  },
})

