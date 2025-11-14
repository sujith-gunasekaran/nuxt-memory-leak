import { defineStore } from 'pinia'

interface DataItem {
  id: string
  name: string
  description: string
}

interface DataResponse {
  requestId: string
  timestamp: string
  message: string
  items: DataItem[]
}

interface DataState {
  data: DataResponse | null
  loading: boolean
  error: any
  fetchCount: number
  lastFetchTime: string | null
}

export const useDataStore = defineStore('data', {
  state: (): DataState => ({
    data: null,
    loading: false,
    error: null,
    fetchCount: 0,
    lastFetchTime: null
  }),

  getters: {
    // Computed property: Get total items count
    itemsCount: (state): number => {
      return state.data?.items.length ?? 0
    },

    // Computed property: Check if data is available
    hasData: (state): boolean => {
      return state.data !== null && state.data.items.length > 0
    },

    // Computed property: Get items sorted by name
    sortedItems: (state): DataItem[] => {
      if (!state.data?.items) return []
      return [...state.data.items].sort((a, b) => a.name.localeCompare(b.name))
    },

    // Computed property: Get only premium items (example filter)
    premiumItems: (state): DataItem[] => {
      if (!state.data?.items) return []
      return state.data.items.filter(item => 
        item.name.toLowerCase().includes('premium')
      )
    },

    // Computed property: Get formatted last fetch time
    formattedLastFetchTime: (state): string => {
      if (!state.lastFetchTime) return 'Never'
      return new Date(state.lastFetchTime).toLocaleString()
    },

    // Computed property: Check if loading
    isLoading: (state): boolean => {
      return state.loading
    },

    // Computed property: Get fetch statistics
    fetchStats: (state): { count: number; lastFetch: string | null } => {
      return {
        count: state.fetchCount,
        lastFetch: state.lastFetchTime
      }
    }
  },

  actions: {
    async fetchData() {
      this.loading = true
      this.error = null
      
      try {
        const response = await $fetch<DataResponse>('/api/data')
        this.data = response
        this.fetchCount++
        this.lastFetchTime = new Date().toISOString()
      } catch (err) {
        this.error = err
        console.error('Failed to fetch data:', err)
      } finally {
        this.loading = false
      }
    },

    setData(data: DataResponse) {
      this.data = data
      this.fetchCount++
      this.lastFetchTime = new Date().toISOString()
    },

    clearData() {
      this.data = null
      this.error = null
      this.lastFetchTime = null
    },

    resetFetchCount() {
      this.fetchCount = 0
    }
  }
})

