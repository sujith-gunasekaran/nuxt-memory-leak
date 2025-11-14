<template>
  <div class="page-container">
    <div class="header">
      <h1>🏠 Home Page</h1>
      <nav class="nav-links">
        <router-link to="/">Back to Demo</router-link>
        <router-link to="/home">Home</router-link>
        <router-link to="/app/1">App Details</router-link>
        <router-link to="/collections">Collections</router-link>
        <router-link to="/explore">Explore</router-link>
      </nav>
    </div>

    <div class="info-card">
      <p><strong>SSR Request ID:</strong> {{ ssrRequestId }}</p>
      <p><strong>Render Time:</strong> {{ renderTime }}</p>
      <p><strong>Store Fetch Count:</strong> {{ dataStore.fetchCount }}</p>
    </div>

    <div v-if="pending" class="loading">
      <p>Loading home data...</p>
    </div>

    <div v-else-if="error" class="error">
      <h2>Error Loading Data</h2>
      <pre>{{ error }}</pre>
    </div>

    <div v-else-if="data" class="content">
      <!-- Featured Section -->
      <section class="section">
        <h2>⭐ Featured Items ({{ data.data.featured.length }})</h2>
        <div class="items-grid">
          <div v-for="item in data.data.featured" :key="item.id" class="item-card">
            <h3>{{ item.name }}</h3>
            <p>{{ item.description }}</p>
            <div class="item-meta">
              <span>💰 ${{ item.price }}</span>
              <span>⭐ {{ item.rating }}</span>
              <span :class="{ 'in-stock': item.inStock, 'out-stock': !item.inStock }">
                {{ item.inStock ? '✓ In Stock' : '✗ Out of Stock' }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Trending Section -->
      <section class="section">
        <h2>🔥 Trending Now ({{ data.data.trending.length }})</h2>
        <div class="items-grid">
          <div v-for="item in data.data.trending.slice(0, 6)" :key="item.id" class="item-card">
            <h3>{{ item.name }}</h3>
            <p>{{ item.description }}</p>
            <div class="item-meta">
              <span>💰 ${{ item.price }}</span>
              <span>⭐ {{ item.rating }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Stats Section -->
      <section class="section stats-section">
        <h2>📊 Platform Statistics</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">{{ data.data.stats.totalUsers.toLocaleString() }}</div>
            <div class="stat-label">Total Users</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ data.data.stats.totalApps.toLocaleString() }}</div>
            <div class="stat-label">Total Apps</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ data.data.stats.totalDownloads.toLocaleString() }}</div>
            <div class="stat-label">Total Downloads</div>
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
import { useDataStore } from '~/stores/dataStore'

// Initialize store
const dataStore = useDataStore()

const ssrRequestId = `home_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
const renderTime = new Date().toISOString()

// SSR data fetching using useAsyncData
// This data is fetched on EVERY SSR request
const { data, pending, error, refresh } = await useAsyncData(
  'home-data',
  () => $fetch('/api/home'),
  {
    server: true,
    lazy: false,
  }
)

// Log on server side
if (process.server) {
  console.log(`[SSR Home Page] Request ${ssrRequestId} at ${renderTime}`)
  console.log(`[SSR Home Page] Data fetched, items count: ${data.value?.data?.featured?.length || 0}`)
}

// Cleanup tracking
onUnmounted(() => {
  if (process.client) {
    console.log(`[Client Home Page] Component unmounted at ${new Date().toISOString()}`)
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

.section {
  margin-bottom: 3rem;
}

.section h2 {
  color: #333;
  margin-bottom: 1.5rem;
  font-size: 1.8rem;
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

.item-card h3 {
  margin: 0 0 1rem 0;
  color: #00DC82;
  font-size: 1.2rem;
}

.item-card p {
  color: #666;
  line-height: 1.5;
  margin-bottom: 1rem;
}

.item-meta {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  font-size: 0.9rem;
}

.item-meta span {
  padding: 0.25rem 0.75rem;
  background: #f0f0f0;
  border-radius: 4px;
}

.in-stock {
  background: #d4edda !important;
  color: #155724;
}

.out-stock {
  background: #f8d7da !important;
  color: #721c24;
}

.stats-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem;
  border-radius: 12px;
}

.stats-section h2 {
  color: white;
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
  color: #667eea;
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

