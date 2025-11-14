# Nuxt 3 SSR Memory Leak Reproduction

> **⚠️ Warning**: This is a reproduction of a memory leak issue. Running sustained load tests will cause progressive memory growth and potential OOM crashes.

> **📌 Current Config**: Using **vue-router programmatic routing** instead of file-based routing. See `ROUTING_CHANGES.md` for details and how to revert.

## 🎯 Purpose

This application reproduces a memory leak issue in Nuxt 3 SSR with:
- Pinia stores that accumulate state across requests
- Singleton Axios client with interceptors
- Sequential SSR data fetching with `useAsyncData`
- Route caching that may retain references

## 🚀 Quick Start

### Prerequisites
- Node.js 18.x
- npm or yarn

### Installation

```bash
npm install
```

### Running the Application

#### 1. Start Mock Backend (Terminal 1)
```bash
npm run mock-backend
```
Runs on `http://localhost:4000`

#### 2. Start Nuxt Server (Terminal 2)
```bash
npm run dev
```
Runs on `http://localhost:3000`

Prometheus metrics available at `http://localhost:9090/metrics`

#### 3. Run Load Test (Terminal 3)

**Light test** (5 minutes, 10 req/min):
```bash
npm run load-test:light
```

**Medium test** (1 hour, 50 req/min):
```bash
npm run load-test
```

**Heavy test** (4 hours, 60 req/min - matches issue):
```bash
npm run load-test:heavy
```

**Custom test**:
```bash
node load-test/test.js --duration=120 --rps=50
```

### Access the Application

1. **Landing Page**: `http://localhost:3000` - Overview and instructions
2. **Home Page**: `http://localhost:3000/home` - Featured items and statistics
3. **App Details**: `http://localhost:3000/app/1` - Dynamic app page with caching
4. **Collections**: `http://localhost:3000/collections` - Large nested data structures
5. **Explore**: `http://localhost:3000/explore` - Paginated data with filters

## 📊 Expected Memory Leak

| Time (min) | Heap Size | RSS | Active Resources |
|------------|-----------|-----|------------------|
| 0 | ~80 MB | ~150 MB | ~50 |
| 120 | ~300 MB | ~450 MB | ~150 |
| 240 | ~600 MB | ~800 MB | ~250+ |

**Growth rate**: ~2.5 MB/minute

## 🔍 What This Reproduces

### 1. Pinia Store State Accumulation
- Stores cache data indefinitely (`appCache`, `pageCache`)
- View history grows without bounds
- No cleanup between SSR requests

### 2. Axios Interceptor Metadata
- Request metadata attached to config objects
- Deep copies of original config retained
- May not be fully garbage collected

### 3. useAsyncData Caching
- Each SSR request creates cached entries
- Sequential data fetching multiplies cache entries
- Cache may retain references longer than needed

### 4. SSR Context Retention
- Vue SSR contexts may not be fully GC'd
- Component closures retain store references
- Event listeners may not be properly cleaned up

## 📁 Key Files

### Core Issue Files
- `server/utils/httpClient.ts` - Singleton Axios with interceptors
- `stores/appStore.ts` - Store with indefinite caching
- `stores/exploreStore.ts` - Store with page cache
- `pages/app/[id].vue` - Sequential SSR data fetching

### Configuration
- `nuxt.config.ts` - Production-like configuration
- `package.json` - Exact package versions

### Testing
- `load-test/test.js` - Sustained load test with memory analysis
- `mock-backend/server.js` - Mock external API

## 📖 Full Documentation

See [MEMORY_LEAK_REPRODUCTION.md](./MEMORY_LEAK_REPRODUCTION.md) for:
- Detailed architecture explanation
- Step-by-step reproduction instructions
- Memory monitoring strategies
- Potential leak sources analysis
- Testing different scenarios

## 🛠️ Technology Stack

- **Nuxt**: 3.2.3
- **Vue**: 3.2.37
- **Pinia**: 2.0.23 (@pinia/nuxt 0.4.7)
- **Axios**: 0.27.2
- **Node**: 18.x
- **Vite**: 3.0.4
- **Prometheus**: @artmizu/nuxt-prometheus 2.5.2

## 🤝 Contributing

This is a reproduction repository. If you find ways to fix or mitigate the memory leak, please:

1. Document the changes
2. Run the load test to verify improvement
3. Share your findings

## 📞 Support

For questions about the memory leak issue, please refer to the original issue report or the detailed documentation in `MEMORY_LEAK_REPRODUCTION.md`.

## ⚖️ License

This is a minimal reproduction for debugging purposes. Use at your own risk.

---

**Note**: This reproduction is designed to demonstrate memory leak patterns in Nuxt 3 SSR applications. It intentionally includes problematic patterns for educational and debugging purposes.
