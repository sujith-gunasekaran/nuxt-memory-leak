<template>
  <div class="page-container">
    <div class="header">
      <h1>📱 App Details</h1>
      <nav class="nav-links">
        <router-link to="/">Back to Demo</router-link>
        <router-link to="/home">Home</router-link>
        <router-link to="/app/1">App 1</router-link>
        <router-link to="/app/2">App 2</router-link>
        <router-link to="/app/3">App 3</router-link>
        <router-link to="/collections">Collections</router-link>
        <router-link to="/explore">Explore</router-link>
      </nav>
    </div>

    <div class="info-card">
      <p><strong>App ID:</strong> {{ route.params.id }}</p>
      <p><strong>SSR Request ID:</strong> {{ ssrRequestId }}</p>
      <p><strong>Render Time:</strong> {{ renderTime }}</p>
      <p><strong>Store Cache Size:</strong> {{ appStore.cachedAppsCount }}</p>
      <p><strong>View History:</strong> {{ appStore.viewHistoryCount }} apps</p>
    </div>

    <div v-if="pending || relatedPending" class="loading">
      <p>Loading app details...</p>
    </div>

    <div v-else-if="error" class="error">
      <h2>Error Loading Data</h2>
      <pre>{{ error }}</pre>
    </div>

    <div v-else-if="appData" class="content">
      <!-- Main App Details -->
      <section class="app-details">
        <div class="app-header">
          <div class="app-icon">📱</div>
          <div class="app-info">
            <h2>{{ appData.data.name }}</h2>
            <p class="developer">{{ appData.data.developer }}</p>
            <div class="meta">
              <span>⭐ {{ appData.data.rating }}</span>
              <span>📥 {{ appData.data.downloads.toLocaleString() }} downloads</span>
              <span>💾 {{ appData.data.size }}</span>
              <span>📦 v{{ appData.data.version }}</span>
            </div>
          </div>
        </div>

        <div class="app-description">
          <h3>About this app</h3>
          <p>{{ appData.data.description }}</p>
        </div>

        <div class="app-features">
          <h3>Features</h3>
          <ul>
            <li v-for="feature in appData.data.features" :key="feature">
              ✓ {{ feature }}
            </li>
          </ul>
        </div>

        <div class="app-screenshots">
          <h3>Screenshots</h3>
          <div class="screenshots-grid">
            <div v-for="(screenshot, index) in appData.data.screenshots" :key="screenshot" class="screenshot">
              <div class="screenshot-placeholder">
                📸 Screenshot {{ index + 1 }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Reviews Section -->
      <section class="reviews-section">
        <h3>Reviews ({{ appData.data.reviews.length }})</h3>
        <p><strong>Average Rating:</strong> ⭐ {{ appStore.averageRating.toFixed(1) }}</p>
        <div class="reviews-grid">
          <div v-for="review in appData.data.reviews" :key="review.id" class="review-card">
            <div class="review-header">
              <strong>{{ review.user }}</strong>
              <span class="rating">{{ '⭐'.repeat(review.rating) }}</span>
            </div>
            <p>{{ review.comment }}</p>
            <small>{{ new Date(review.date).toLocaleDateString() }}</small>
          </div>
        </div>
      </section>

      <!-- Related Apps Section (loaded via useLazyAsyncData) -->
      <section v-if="relatedData" class="related-section">
        <h3>Related Apps ({{ appStore.relatedCount }})</h3>
        
        <div v-if="relatedData.data.related.length > 0">
          <h4>You might also like</h4>
          <div class="items-grid">
            <div v-for="item in relatedData.data.related.slice(0, 4)" :key="item.id" class="item-card">
              <h5>{{ item.name }}</h5>
              <p>{{ item.description }}</p>
              <span class="price">💰 ${{ item.price }}</span>
            </div>
          </div>
        </div>

        <div v-if="relatedData.data.similarByCategory.length > 0" class="mt-2">
          <h4>Similar by Category</h4>
          <div class="items-grid">
            <div v-for="item in relatedData.data.similarByCategory.slice(0, 4)" :key="item.id" class="item-card">
              <h5>{{ item.name }}</h5>
              <p>{{ item.description }}</p>
              <span class="price">💰 ${{ item.price }}</span>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div class="memory-info">
      <h3>Memory Usage (SSR)</h3>
      <p><strong>Heap Used:</strong> {{ appData?.meta?.memoryUsage.heapUsed }}</p>
      <p><strong>Heap Total:</strong> {{ appData?.meta?.memoryUsage.heapTotal }}</p>
      <p><strong>RSS:</strong> {{ appData?.meta?.memoryUsage.rss }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from '~/stores/appStore'

const route = useRoute()
const appStore = useAppStore()

const ssrRequestId = `app_${route.params.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
const renderTime = new Date().toISOString()

// First fetch: App details (blocks SSR)
const { data: appData, pending, error } = await useAsyncData(
  `app-${route.params.id}`,
  () => $fetch(`/api/apps/${route.params.id}`),
  {
    server: true,
    lazy: false,
  }
)

// Populate store with fetched data
if (appData.value) {
  appStore.currentApp = appData.value.data
  appStore.addToHistory(route.params.id as string)
}

// Second fetch: Related apps (also blocks SSR in this pattern)
const { data: relatedData, pending: relatedPending } = await useAsyncData(
  `app-related-${route.params.id}`,
  () => $fetch(`/api/apps/${route.params.id}/related`),
  {
    server: true,
    lazy: false,
  }
)

// Populate store with related data
if (relatedData.value) {
  appStore.relatedApps = relatedData.value.data
}

// Log on server side
if (process.server) {
  console.log(`[SSR App Page] Request ${ssrRequestId} at ${renderTime}`)
  console.log(`[SSR App Page] App ID: ${route.params.id}`)
  console.log(`[SSR App Page] Store cache size: ${appStore.cachedAppsCount}`)
  console.log(`[SSR App Page] View history: ${appStore.viewHistoryCount} apps`)
}

// Cleanup tracking
onUnmounted(() => {
  if (process.client) {
    console.log(`[Client App Page] Component unmounted at ${new Date().toISOString()}`)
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

.app-details {
  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;
  padding: 2rem;
  margin-bottom: 2rem;
}

.app-header {
  display: flex;
  gap: 2rem;
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 2px solid #f0f0f0;
}

.app-icon {
  font-size: 5rem;
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  border-radius: 20px;
}

.app-info h2 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.developer {
  color: #666;
  margin: 0 0 1rem 0;
}

.meta {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  font-size: 0.9rem;
}

.meta span {
  padding: 0.25rem 0.75rem;
  background: #f0f0f0;
  border-radius: 4px;
}

.app-description, .app-features, .app-screenshots {
  margin-top: 2rem;
}

.app-description h3, .app-features h3, .app-screenshots h3 {
  margin-bottom: 1rem;
  color: #333;
}

.app-features ul {
  list-style: none;
  padding: 0;
}

.app-features li {
  padding: 0.5rem 0;
  color: #666;
}

.screenshots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
}

.screenshot-placeholder {
  background: #f0f0f0;
  padding: 3rem 1rem;
  border-radius: 8px;
  text-align: center;
  color: #999;
}

.reviews-section {
  margin-bottom: 2rem;
}

.reviews-section h3 {
  color: #333;
  margin-bottom: 1rem;
}

.reviews-grid {
  display: grid;
  gap: 1rem;
}

.review-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1.5rem;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.review-card p {
  color: #666;
  margin: 0.5rem 0;
}

.review-card small {
  color: #999;
}

.related-section {
  margin-bottom: 2rem;
}

.related-section h3, .related-section h4 {
  color: #333;
  margin: 1.5rem 0 1rem 0;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
}

.item-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1.5rem;
  transition: transform 0.2s;
}

.item-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.item-card h5 {
  margin: 0 0 0.5rem 0;
  color: #00DC82;
}

.item-card p {
  color: #666;
  font-size: 0.9rem;
  margin: 0.5rem 0;
}

.price {
  display: inline-block;
  margin-top: 0.5rem;
  padding: 0.25rem 0.75rem;
  background: #00DC82;
  color: white;
  border-radius: 4px;
  font-size: 0.9rem;
}

.mt-2 {
  margin-top: 2rem;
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

