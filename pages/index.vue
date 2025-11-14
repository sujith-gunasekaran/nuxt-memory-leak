<template>
  <div class="container">
    <div class="hero">
      <h1>🐛 Nuxt 3 SSR Memory Leak Reproduction</h1>
      <p class="subtitle">Minimal reproduction of memory leaks with Pinia stores and Axios interceptors under sustained load</p>
    </div>
    
    <div class="warning-banner">
      <h3>⚠️ Warning</h3>
      <p>This application is designed to <strong>reproduce memory leaks</strong> for debugging purposes.</p>
      <p>Running sustained load tests will cause memory growth and potential OOM crashes.</p>
    </div>

    <div class="info">
      <p><strong>Nuxt Version:</strong> 3.2.3</p>
      <p><strong>Vue Version:</strong> 3.2.37</p>
      <p><strong>Pinia Version:</strong> 2.0.23</p>
      <p><strong>SSR:</strong> Enabled</p>
      <p><strong>Render Time:</strong> {{ renderTime }}</p>
      <p><strong>Store Fetch Count:</strong> {{ dataStore.fetchCount }}</p>
    </div>

    <div class="section">
      <h2>🚀 Quick Start</h2>
      <div class="steps">
        <div class="step">
          <div class="step-number">1</div>
          <div class="step-content">
            <h3>Start Mock Backend</h3>
            <code>npm run mock-backend</code>
            <p>Runs on http://localhost:4000</p>
          </div>
        </div>
        <div class="step">
          <div class="step-number">2</div>
          <div class="step-content">
            <h3>Start Nuxt Server</h3>
            <code>npm run dev</code>
            <p>Runs on http://localhost:3000</p>
          </div>
        </div>
        <div class="step">
          <div class="step-number">3</div>
          <div class="step-content">
            <h3>Run Load Test</h3>
            <code>npm run load-test</code>
            <p>Simulates sustained load</p>
          </div>
        </div>
      </div>
    </div>

    <div class="section">
      <h2>📄 Test Pages</h2>
      <p>Navigate to these pages to test memory leak scenarios:</p>
      <div class="pages-grid">
        <router-link to="/home" class="page-card">
          <div class="page-icon">🏠</div>
          <h3>Home Page</h3>
          <p>Featured items, trending, statistics</p>
          <small>Tests: Large data sets in store</small>
        </router-link>

        <router-link to="/app/1" class="page-card">
          <div class="page-icon">📱</div>
          <h3>App Details</h3>
          <p>Dynamic app page with reviews</p>
          <small>Tests: Cache accumulation, view history</small>
        </router-link>

        <router-link to="/collections" class="page-card">
          <div class="page-icon">📚</div>
          <h3>Collections</h3>
          <p>Collections with nested items</p>
          <small>Tests: Large nested objects</small>
        </router-link>

        <router-link to="/explore" class="page-card">
          <div class="page-icon">🔍</div>
          <h3>Explore</h3>
          <p>Paginated items with filters</p>
          <small>Tests: Page cache, search history</small>
        </router-link>
      </div>
    </div>

    <div class="section">
      <h2>📊 Memory Leak Patterns</h2>
      <div class="patterns-grid">
        <div class="pattern-card">
          <h3>🗂️ Store Cache Accumulation</h3>
          <p>Pinia stores cache data indefinitely across SSR requests</p>
          <ul>
            <li>App details cache</li>
            <li>View history</li>
            <li>Page cache</li>
          </ul>
        </div>

        <div class="pattern-card">
          <h3>🔄 Axios Interceptor Metadata</h3>
          <p>Request/response metadata attached by interceptors</p>
          <ul>
            <li>Request timing data</li>
            <li>Original config copies</li>
            <li>Retry state</li>
          </ul>
        </div>

        <div class="pattern-card">
          <h3>📦 useAsyncData Caching</h3>
          <p>SSR data fetching creates cached entries</p>
          <ul>
            <li>Per-page caching</li>
            <li>Sequential fetches</li>
            <li>Cache retention</li>
          </ul>
        </div>

        <div class="pattern-card">
          <h3>🎭 SSR Context Retention</h3>
          <p>Vue SSR contexts may not be fully garbage collected</p>
          <ul>
            <li>Component closures</li>
            <li>Store references</li>
            <li>Event listeners</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="section">
      <h2>📈 Expected Behavior</h2>
      <div class="metrics-table">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Heap Size</th>
              <th>RSS</th>
              <th>Active Resources</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>0 min</td>
              <td>~80 MB</td>
              <td>~150 MB</td>
              <td>~50</td>
            </tr>
            <tr>
              <td>120 min</td>
              <td>~300 MB</td>
              <td>~450 MB</td>
              <td>~150</td>
            </tr>
            <tr class="highlight">
              <td>240 min</td>
              <td>~600 MB</td>
              <td>~800 MB</td>
              <td>~250+</td>
            </tr>
          </tbody>
        </table>
        <p class="growth-rate">Growth rate: <strong>~2.5 MB/minute</strong></p>
      </div>
    </div>

    <div class="section">
      <h2>🔗 Resources</h2>
      <div class="resources">
        <a href="/MEMORY_LEAK_REPRODUCTION.md" target="_blank" class="resource-link">
          📄 Full Documentation
        </a>
        <a href="http://localhost:9090/metrics" target="_blank" class="resource-link">
          📊 Prometheus Metrics
        </a>
        <a href="http://localhost:4000/health" target="_blank" class="resource-link">
          ❤️ Backend Health Check
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDataStore } from '~/stores/dataStore'

const dataStore = useDataStore()
const renderTime = new Date().toISOString()

// Log on server-side
if (process.server) {
  console.log('[SSR Landing Page] Rendered at:', renderTime)
}
</script>

<style scoped>
.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
}

.hero {
  text-align: center;
  margin-bottom: 3rem;
}

.hero h1 {
  color: #00DC82;
  margin-bottom: 1rem;
  font-size: 3rem;
}

.subtitle {
  color: #666;
  font-size: 1.3rem;
  max-width: 800px;
  margin: 0 auto;
  line-height: 1.6;
}

.warning-banner {
  background: linear-gradient(135deg, #ff6b6b 0%, #feca57 100%);
  border: 3px solid #ee5a52;
  padding: 2rem;
  border-radius: 12px;
  margin-bottom: 2rem;
  color: white;
}

.warning-banner h3 {
  margin-top: 0;
  font-size: 1.5rem;
}

.warning-banner p {
  margin: 0.75rem 0;
  font-size: 1.1rem;
}

.info {
  background: #f5f5f5;
  padding: 1.5rem;
  border-radius: 8px;
  margin-bottom: 2rem;
}

.info p {
  margin: 0.5rem 0;
  font-size: 1rem;
}

.section {
  margin-bottom: 3rem;
}

.section h2 {
  color: #333;
  font-size: 2rem;
  margin-bottom: 1.5rem;
}

.steps {
  display: grid;
  gap: 1.5rem;
}

.step {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  background: white;
  border: 2px solid #00DC82;
  border-radius: 12px;
  padding: 1.5rem;
}

.step-number {
  flex-shrink: 0;
  width: 50px;
  height: 50px;
  background: #00DC82;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  font-weight: bold;
}

.step-content h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.step-content code {
  display: block;
  background: #f5f5f5;
  padding: 0.75rem 1rem;
  border-radius: 6px;
  font-family: 'Monaco', 'Courier New', monospace;
  margin: 0.5rem 0;
  color: #e83e8c;
}

.step-content p {
  margin: 0.5rem 0 0 0;
  color: #666;
}

.pages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-top: 1.5rem;
}

.page-card {
  background: white;
  border: 2px solid #ddd;
  border-radius: 12px;
  padding: 2rem;
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}

.page-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  border-color: #00DC82;
}

.page-icon {
  font-size: 3rem;
  text-align: center;
  margin-bottom: 1rem;
}

.page-card h3 {
  margin: 0 0 0.75rem 0;
  color: #00DC82;
  font-size: 1.3rem;
}

.page-card p {
  color: #666;
  margin: 0.5rem 0;
  line-height: 1.5;
}

.page-card small {
  display: block;
  margin-top: 1rem;
  color: #999;
  font-style: italic;
}

.patterns-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.pattern-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem;
  border-radius: 12px;
}

.pattern-card h3 {
  margin: 0 0 1rem 0;
  font-size: 1.3rem;
}

.pattern-card p {
  margin: 0 0 1rem 0;
  opacity: 0.95;
}

.pattern-card ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.pattern-card li {
  padding: 0.5rem 0;
  opacity: 0.9;
}

.pattern-card li:before {
  content: "→ ";
  margin-right: 0.5rem;
}

.metrics-table {
  background: white;
  border: 2px solid #ddd;
  border-radius: 12px;
  padding: 2rem;
  overflow-x: auto;
}

.metrics-table table {
  width: 100%;
  border-collapse: collapse;
}

.metrics-table th,
.metrics-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.metrics-table th {
  background: #f5f5f5;
  font-weight: 600;
  color: #333;
}

.metrics-table tr.highlight {
  background: #fff3cd;
  font-weight: bold;
}

.growth-rate {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 1.2rem;
  color: #e83e8c;
}

.resources {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.resource-link {
  padding: 1rem 2rem;
  background: #00DC82;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: background 0.2s;
}

.resource-link:hover {
  background: #00bd6f;
}

</style>

