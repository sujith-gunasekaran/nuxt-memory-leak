<template>
  <div class="page-container">
    <div class="header">
      <h1>🔍 Explore</h1>
      <nav class="nav-links">
        <router-link to="/">Back to Demo</router-link>
        <router-link to="/home">Home</router-link>
        <router-link to="/app/1">App Details</router-link>
        <router-link to="/collections">Collections</router-link>
        <router-link to="/explore">Explore</router-link>
        <router-link to="/explore?page=2">Page 2</router-link>
        <router-link to="/explore?page=3">Page 3</router-link>
      </nav>
    </div>

    <div class="info-card">
      <p><strong>SSR Request ID:</strong> {{ ssrRequestId }}</p>
      <p><strong>Render Time:</strong> {{ renderTime }}</p>
      <p><strong>Current Page:</strong> {{ currentPage }}</p>
      <p><strong>Store Cache Size:</strong> {{ exploreStore.cachedPagesCount }} pages</p>
      <p><strong>Total Items in Store:</strong> {{ exploreStore.totalItems }}</p>
    </div>

    <div v-if="pending" class="loading">
      <p>Loading explore data...</p>
    </div>

    <div v-else-if="error" class="error">
      <h2>Error Loading Data</h2>
      <pre>{{ error }}</pre>
    </div>

    <div v-else-if="data" class="content">
      <!-- Filters Section -->
      <section v-if="data.data.filters" class="filters-section">
        <h2>🎯 Filters</h2>
        <div class="filters-grid">
          <div class="filter-group">
            <h3>Categories</h3>
            <div class="filter-tags">
              <span v-for="category in data.data.filters.categories" :key="category" class="filter-tag">
                {{ category }}
              </span>
            </div>
          </div>
          <div class="filter-group">
            <h3>Price Ranges</h3>
            <div class="filter-tags">
              <span v-for="range in data.data.filters.priceRanges" :key="range" class="filter-tag">
                ${{ range }}
              </span>
            </div>
          </div>
          <div class="filter-group">
            <h3>Ratings</h3>
            <div class="filter-tags">
              <span v-for="rating in data.data.filters.ratings" :key="rating" class="filter-tag">
                ⭐ {{ rating }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Items Grid -->
      <section class="section">
        <div class="section-header">
          <h2>Items ({{ data.data.items.length }} on this page)</h2>
          <div class="sort-info">
            <span>Sorted by: {{ exploreStore.selectedSort }}</span>
          </div>
        </div>
        
        <div class="items-grid">
          <div v-for="item in data.data.items" :key="item.id" class="item-card">
            <div class="item-header">
              <h3>{{ item.name }}</h3>
              <span class="category-badge">{{ item.category }}</span>
            </div>
            <p>{{ item.description }}</p>
            <div class="item-meta">
              <span class="price">💰 ${{ item.price }}</span>
              <span class="rating">⭐ {{ item.rating }}</span>
              <span :class="{ 'in-stock': item.inStock, 'out-stock': !item.inStock }">
                {{ item.inStock ? '✓ In Stock' : '✗ Out' }}
              </span>
            </div>
            <div class="item-dates">
              <small>Created: {{ new Date(item.createdAt).toLocaleDateString() }}</small>
            </div>
          </div>
        </div>
      </section>

      <!-- Pagination -->
      <section v-if="data.data.pagination" class="pagination-section">
        <h3>📄 Pagination</h3>
        <div class="pagination-info">
          <p><strong>Current Page:</strong> {{ data.data.pagination.page }}</p>
          <p><strong>Per Page:</strong> {{ data.data.pagination.perPage }}</p>
          <p><strong>Total:</strong> {{ data.data.pagination.total }}</p>
          <p><strong>Has More:</strong> {{ data.data.pagination.hasMore ? 'Yes' : 'No' }}</p>
        </div>
        <div class="pagination-nav">
          <router-link 
            v-if="data.data.pagination.page > 1" 
            :to="`/explore?page=${data.data.pagination.page - 1}`"
            class="pagination-btn"
          >
            ← Previous
          </router-link>
          <span class="page-indicator">Page {{ data.data.pagination.page }}</span>
          <router-link 
            v-if="data.data.pagination.hasMore" 
            :to="`/explore?page=${data.data.pagination.page + 1}`"
            class="pagination-btn"
          >
            Next →
          </router-link>
        </div>
      </section>

      <!-- Statistics from Store -->
      <section class="stats-section">
        <h2>📊 Store Statistics</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">{{ exploreStore.totalItems }}</div>
            <div class="stat-label">Items in Store</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ exploreStore.inStockItems.length }}</div>
            <div class="stat-label">In Stock</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ exploreStore.highRatedItems.length }}</div>
            <div class="stat-label">High Rated (4+)</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${{ exploreStore.averagePrice }}</div>
            <div class="stat-label">Avg Price</div>
          </div>
        </div>
      </section>
    </div>

    <div class="memory-info">
      <h3>Memory Usage (SSR)</h3>
      <p><strong>Heap Used:</strong> {{ data?.meta?.memoryUsage.heapUsed }}</p>
      <p><strong>Heap Total:</strong> {{ data?.meta?.memoryUsage.heapTotal }}</p>
      <p><strong>RSS:</strong> {{ data?.meta?.memoryUsage.rss }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useExploreStore } from '~/stores/exploreStore'

const route = useRoute()
const exploreStore = useExploreStore()

const currentPage = computed(() => parseInt(route.query.page as string) || 1)
const ssrRequestId = `explore_${currentPage.value}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
const renderTime = new Date().toISOString()

// SSR data fetching with pagination
const { data, pending, error } = await useAsyncData(
  `explore-page-${currentPage.value}`,
  () => $fetch(`/api/explore?page=${currentPage.value}`),
  {
    server: true,
    lazy: false,
    watch: [currentPage],
  }
)

// Populate store
if (data.value) {
  exploreStore.items = data.value.data.items
  exploreStore.filters = data.value.data.filters
  exploreStore.pagination = data.value.data.pagination
  
  // Cache the page (accumulates!)
  exploreStore.pageCache[currentPage.value] = data.value.data.items
}

// Log on server side
if (process.server) {
  console.log(`[SSR Explore Page] Request ${ssrRequestId} at ${renderTime}`)
  console.log(`[SSR Explore Page] Page: ${currentPage.value}`)
  console.log(`[SSR Explore Page] Cache size: ${exploreStore.cachedPagesCount} pages`)
  console.log(`[SSR Explore Page] Total items in store: ${exploreStore.totalItems}`)
}

// Cleanup tracking
onUnmounted(() => {
  if (process.client) {
    console.log(`[Client Explore Page] Component unmounted at ${new Date().toISOString()}`)
  }
})
</script>

<style scoped>
.page-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
}

.header {
  margin-bottom: 2rem;
}

.header h1 {
  color: #00DC82;
  margin-bottom: 1rem;
}

.nav-links {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.nav-links a {
  padding: 0.5rem 1rem;
  background: #f0f0f0;
  border-radius: 6px;
  text-decoration: none;
  color: #333;
  transition: background 0.2s;
}

.nav-links a:hover {
  background: #00DC82;
  color: white;
}

.info-card {
  background: #f5f5f5;
  padding: 1.5rem;
  border-radius: 8px;
  margin-bottom: 2rem;
}

.info-card p {
  margin: 0.5rem 0;
}

.loading {
  text-align: center;
  padding: 3rem;
  font-size: 1.2rem;
  color: #666;
}

.error {
  background: #fee;
  border: 2px solid #fcc;
  padding: 2rem;
  border-radius: 8px;
  color: #c00;
}

.filters-section {
  background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
  padding: 2rem;
  border-radius: 12px;
  margin-bottom: 2rem;
}

.filters-section h2 {
  color: #333;
  margin-bottom: 1.5rem;
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.filter-group h3 {
  color: #555;
  margin-bottom: 0.75rem;
  font-size: 1.1rem;
}

.filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.filter-tag {
  padding: 0.5rem 1rem;
  background: white;
  border-radius: 6px;
  font-size: 0.9rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.section {
  margin-bottom: 3rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.section-header h2 {
  color: #333;
  font-size: 1.8rem;
  margin: 0;
}

.sort-info {
  padding: 0.5rem 1rem;
  background: #f0f0f0;
  border-radius: 6px;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.item-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1.5rem;
  transition: transform 0.2s, box-shadow 0.2s;
}

.item-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.75rem;
}

.item-header h3 {
  margin: 0;
  color: #00DC82;
  font-size: 1.2rem;
  flex: 1;
}

.category-badge {
  padding: 0.25rem 0.75rem;
  background: #667eea;
  color: white;
  border-radius: 4px;
  font-size: 0.8rem;
  margin-left: 0.5rem;
}

.item-card p {
  color: #666;
  line-height: 1.5;
  margin: 0.75rem 0;
}

.item-meta {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-top: 1rem;
}

.item-meta span {
  padding: 0.25rem 0.75rem;
  background: #f0f0f0;
  border-radius: 4px;
  font-size: 0.9rem;
}

.price {
  font-weight: 600;
  color: #333;
}

.in-stock {
  background: #d4edda !important;
  color: #155724;
}

.out-stock {
  background: #f8d7da !important;
  color: #721c24;
}

.item-dates {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid #eee;
}

.item-dates small {
  color: #999;
  font-size: 0.85rem;
}

.pagination-section {
  background: white;
  border: 2px solid #ddd;
  padding: 2rem;
  border-radius: 12px;
  margin-bottom: 2rem;
}

.pagination-section h3 {
  color: #333;
  margin-bottom: 1rem;
}

.pagination-info {
  background: #f9f9f9;
  padding: 1rem;
  border-radius: 6px;
  margin-bottom: 1rem;
}

.pagination-info p {
  margin: 0.5rem 0;
  color: #666;
}

.pagination-nav {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
}

.pagination-btn {
  padding: 0.75rem 1.5rem;
  background: #00DC82;
  color: white;
  text-decoration: none;
  border-radius: 6px;
  font-weight: 600;
  transition: background 0.2s;
}

.pagination-btn:hover {
  background: #00bd6f;
}

.page-indicator {
  padding: 0.75rem 1.5rem;
  background: #f0f0f0;
  border-radius: 6px;
  font-weight: 600;
}

.stats-section {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
  padding: 2rem;
  border-radius: 12px;
  margin-bottom: 2rem;
}

.stats-section h2 {
  color: #333;
  margin-bottom: 1.5rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}

.stat-card {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  text-align: center;
}

.stat-value {
  font-size: 2.5rem;
  font-weight: bold;
  color: #fa709a;
  margin-bottom: 0.5rem;
}

.stat-label {
  color: #666;
  font-size: 1rem;
}

.memory-info {
  background: #fff3cd;
  border: 2px solid #ffc107;
  padding: 1.5rem;
  border-radius: 8px;
  margin-top: 2rem;
}

.memory-info h3 {
  margin-top: 0;
  color: #856404;
}

.memory-info p {
  margin: 0.5rem 0;
  color: #856404;
}
</style>

