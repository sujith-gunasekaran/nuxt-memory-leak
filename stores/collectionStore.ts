/**
 * Collection Store - Manages collections of items
 * 
 * POTENTIAL MEMORY LEAK SOURCES:
 * - Arrays of large objects accumulating
 * - No cleanup between SSR requests
 * - Computed properties over large datasets
 */

import { defineStore } from 'pinia'

export interface Collection {
  id: string
  name: string
  description: string
  itemCount: number
  thumbnail: string
  items: any[]
}

interface CollectionState {
  collections: Collection[]
  featured: Collection[]
  selectedCollection: Collection | null
  loading: boolean
  error: any
  fetchCount: number
  lastFetchTime: string | null
}

export const useCollectionStore = defineStore('collection', {
  state: (): CollectionState => ({
    collections: [],
    featured: [],
    selectedCollection: null,
    loading: false,
    error: null,
    fetchCount: 0,
    lastFetchTime: null,
  }),

  getters: {
    totalCollections: (state): number => {
      return state.collections.length
    },

    totalItems: (state): number => {
      return state.collections.reduce((sum, col) => sum + col.itemCount, 0)
    },

    largestCollection: (state): Collection | null => {
      if (state.collections.length === 0) return null
      return state.collections.reduce((largest, current) => 
        current.itemCount > largest.itemCount ? current : largest
      )
    },

    sortedByItemCount: (state): Collection[] => {
      return [...state.collections].sort((a, b) => b.itemCount - a.itemCount)
    },

    collectionNames: (state): string[] => {
      return state.collections.map(col => col.name)
    },

    hasCollections: (state): boolean => {
      return state.collections.length > 0
    },
  },

  actions: {
    async fetchCollections() {
      this.loading = true
      this.error = null
      
      try {
        const response = await $fetch<any>('/api/collections')
        
        // Accumulate collections (never cleared on SSR!)
        this.collections = response.data.collections
        this.featured = response.data.featured
        this.fetchCount++
        this.lastFetchTime = new Date().toISOString()
        
        console.log(`[CollectionStore] Fetched ${this.collections.length} collections`)
      } catch (err) {
        this.error = err
        console.error('[CollectionStore] Failed to fetch collections:', err)
      } finally {
        this.loading = false
      }
    },

    selectCollection(id: string) {
      this.selectedCollection = this.collections.find(col => col.id === id) || null
    },

    clearSelection() {
      this.selectedCollection = null
    },

    reset() {
      this.collections = []
      this.featured = []
      this.selectedCollection = null
      this.error = null
      this.fetchCount = 0
      this.lastFetchTime = null
    },
  },
})

