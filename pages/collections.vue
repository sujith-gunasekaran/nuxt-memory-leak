<template>
  <div class="page-container">
    <div class="header">
      <h1>📚 Collections</h1>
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
      <p><strong>Store Total Collections:</strong> {{ collectionStore.totalCollections }}</p>
      <p><strong>Store Total Items:</strong> {{ collectionStore.totalItems }}</p>
    </div>

    <div v-if="pending" class="loading">
      <p>Loading collections...</p>
    </div>

    <div v-else-if="error" class="error">
      <h2>Error Loading Data</h2>
      <pre>{{ error }}</pre>
    </div>

    <div v-else-if="data" class="content">
      <!-- Featured Collections -->
      <section v-if="data.data.featured.length > 0" class="section featured-section">
        <h2>⭐ Featured Collections</h2>
        <div class="collections-grid">
          <div v-for="collection in data.data.featured" :key="collection.id" class="collection-card featured">
            <div class="collection-thumbnail">
              🎨
            </div>
            <div class="collection-info">
              <h3>{{ collection.name }}</h3>
              <p>{{ collection.description }}</p>
              <div class="collection-meta">
                <span>📦 {{ collection.itemCount }} items</span>
              </div>
              <button @click="selectCollection(collection)" class="view-btn">
                View Collection
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- All Collections -->
      <section class="section">
        <h2>All Collections ({{ data.data.collections.length }})</h2>
        <div class="collections-grid">
          <div v-for="collection in data.data.collections" :key="collection.id" class="collection-card">
            <div class="collection-thumbnail">
              📁
            </div>
            <div class="collection-info">
              <h3>{{ collection.name }}</h3>
              <p>{{ collection.description }}</p>
              <div class="collection-meta">
                <span>📦 {{ collection.itemCount }} items</span>
              </div>
              
              <!-- Show items preview if available -->
              <div v-if="collection.items && collection.items.length > 0" class="items-preview">
                <h4>Preview Items:</h4>
                <div class="preview-grid">
                  <div v-for="item in collection.items.slice(0, 3)" :key="item.id" class="preview-item">
                    <small>{{ item.name }}</small>
                  </div>
                </div>
              </div>
              
              <button @click="selectCollection(collection)" class="view-btn">
                View Collection
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Selected Collection Details -->
      <section v-if="collectionStore.selectedCollection" class="section selected-section">
        <h2>Selected: {{ collectionStore.selectedCollection.name }}</h2>
        <div class="selected-details">
          <p>{{ collectionStore.selectedCollection.description }}</p>
          <p><strong>Total Items:</strong> {{ collectionStore.selectedCollection.itemCount }}</p>
          
          <div v-if="collectionStore.selectedCollection.items.length > 0" class="items-grid">
            <div v-for="item in collectionStore.selectedCollection.items" :key="item.id" class="item-card">
              <h4>{{ item.name }}</h4>
              <p>{{ item.description }}</p>
              <div class="item-meta">
                <span>💰 ${{ item.price }}</span>
                <span>⭐ {{ item.rating }}</span>
              </div>
            </div>
          </div>
          
          <button @click="clearSelection" class="close-btn">
            Close Details
          </button>
        </div>
      </section>

      <!-- Statistics -->
      <section class="section stats-section">
        <h2>📊 Collection Statistics</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">{{ collectionStore.totalCollections }}</div>
            <div class="stat-label">Total Collections</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ collectionStore.totalItems }}</div>
            <div class="stat-label">Total Items</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ largestCollectionSize }}</div>
            <div class="stat-label">Largest Collection</div>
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
import { useCollectionStore } from '~/stores/collectionStore'

const collectionStore = useCollectionStore()

const ssrRequestId = `collections_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
const renderTime = new Date().toISOString()

// SSR data fetching
const { data, pending, error } = await useAsyncData(
  'collections-data',
  () => $fetch('/api/collections'),
  {
    server: true,
    lazy: false,
  }
)

// Populate store
if (data.value) {
  collectionStore.collections = data.value.data.collections
  collectionStore.featured = data.value.data.featured
}

// Computed
const largestCollectionSize = computed(() => {
  return collectionStore.largestCollection?.itemCount || 0
})

// Methods
function selectCollection(collection: any) {
  collectionStore.selectCollection(collection.id)
}

function clearSelection() {
  collectionStore.clearSelection()
}

// Log on server side
if (process.server) {
  console.log(`[SSR Collections Page] Request ${ssrRequestId} at ${renderTime}`)
  console.log(`[SSR Collections Page] Collections count: ${collectionStore.totalCollections}`)
}

// Cleanup tracking
onUnmounted(() => {
  if (process.client) {
    console.log(`[Client Collections Page] Component unmounted at ${new Date().toISOString()}`)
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

.collections-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 1.5rem;
}

.collection-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;
  padding: 1.5rem;
  transition: transform 0.2s, box-shadow 0.2s;
}

.collection-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.collection-card.featured {
  border: 2px solid #00DC82;
  background: linear-gradient(135deg, #fff 0%, #f0fff4 100%);
}

.collection-thumbnail {
  font-size: 3rem;
  text-align: center;
  padding: 1rem;
  background: #f0f0f0;
  border-radius: 8px;
  margin-bottom: 1rem;
}

.collection-info h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
  font-size: 1.3rem;
}

.collection-info p {
  color: #666;
  margin: 0.5rem 0 1rem 0;
  line-height: 1.5;
}

.collection-meta {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.collection-meta span {
  padding: 0.25rem 0.75rem;
  background: #f0f0f0;
  border-radius: 4px;
  font-size: 0.9rem;
}

.items-preview {
  margin: 1rem 0;
  padding: 1rem;
  background: #f9f9f9;
  border-radius: 6px;
}

.items-preview h4 {
  margin: 0 0 0.5rem 0;
  font-size: 0.9rem;
  color: #666;
}

.preview-grid {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.preview-item {
  padding: 0.5rem;
  background: white;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.view-btn {
  background: #00DC82;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: background 0.2s;
}

.view-btn:hover {
  background: #00bd6f;
}

.selected-section {
  background: #f0f8ff;
  border: 2px solid #4a90e2;
  padding: 2rem;
  border-radius: 12px;
}

.selected-details {
  margin-top: 1rem;
}

.selected-details p {
  color: #666;
  margin: 0.5rem 0;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
  margin: 1.5rem 0;
}

.item-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
}

.item-card h4 {
  margin: 0 0 0.5rem 0;
  color: #00DC82;
}

.item-card p {
  color: #666;
  font-size: 0.9rem;
  margin: 0.5rem 0;
}

.item-meta {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.item-meta span {
  padding: 0.25rem 0.5rem;
  background: #f0f0f0;
  border-radius: 4px;
  font-size: 0.85rem;
}

.close-btn {
  background: #ff6b6b;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: background 0.2s;
  margin-top: 1rem;
}

.close-btn:hover {
  background: #ee5a52;
}

.stats-section {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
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
  color: #f5576c;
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

