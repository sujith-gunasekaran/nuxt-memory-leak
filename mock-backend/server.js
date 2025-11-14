/**
 * Mock Backend API Server
 * 
 * Simulates an external backend service that the Nuxt SSR server
 * communicates with via the Axios singleton client.
 */

import express from 'express';

const app = express();
const PORT = 4000;

app.use(express.json());

// Middleware to log requests
app.use((req, res, next) => {
  console.log(`[Mock Backend] ${req.method} ${req.path}`);
  next();
});

// Simulate processing delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Generate random data
function generateItems(count = 20) {
  return Array.from({ length: count }, (_, i) => ({
    id: `item_${Date.now()}_${i}`,
    name: `Item ${i + 1}`,
    title: `Title for Item ${i + 1}`,
    description: `This is a detailed description for item ${i + 1}. It contains some meaningful content to simulate real data. Lorem ipsum dolor sit amet, consectetur adipiscing elit.`,
    price: Math.floor(Math.random() * 1000) + 100,
    category: ['electronics', 'books', 'clothing', 'food', 'toys'][Math.floor(Math.random() * 5)],
    rating: (Math.random() * 5).toFixed(1),
    inStock: Math.random() > 0.3,
    createdAt: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

function generateAppDetails(id) {
  return {
    id,
    name: `Application ${id}`,
    version: `${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 100)}`,
    description: `This is a detailed description of application ${id}. It's a comprehensive platform with many features and capabilities.`,
    developer: `Developer Studio ${Math.floor(Math.random() * 100)}`,
    category: ['productivity', 'entertainment', 'education', 'business', 'games'][Math.floor(Math.random() * 5)],
    rating: (Math.random() * 5).toFixed(1),
    downloads: Math.floor(Math.random() * 1000000),
    size: `${Math.floor(Math.random() * 500)}MB`,
    releaseDate: new Date(Date.now() - Math.random() * 100000000000).toISOString(),
    screenshots: Array.from({ length: 5 }, (_, i) => `https://example.com/screenshot-${i}.jpg`),
    features: [
      'Advanced analytics',
      'Real-time collaboration',
      'Cloud synchronization',
      'Offline support',
      'Multi-platform support'
    ],
    reviews: generateReviews(10),
  };
}

function generateReviews(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `review_${i}`,
    user: `User${Math.floor(Math.random() * 10000)}`,
    rating: Math.floor(Math.random() * 5) + 1,
    comment: `This is review comment ${i}. Great app with excellent features!`,
    date: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
  }));
}

// API Endpoints

// Home page data
app.get('/api/home', async (req, res) => {
  await delay(50 + Math.random() * 100);
  res.json({
    success: true,
    data: {
      featured: generateItems(8),
      trending: generateItems(10),
      newReleases: generateItems(6),
      banners: [
        { id: 1, title: 'Summer Sale', image: 'banner1.jpg', link: '/sale' },
        { id: 2, title: 'New Arrivals', image: 'banner2.jpg', link: '/new' },
      ],
      stats: {
        totalUsers: Math.floor(Math.random() * 1000000),
        totalApps: Math.floor(Math.random() * 50000),
        totalDownloads: Math.floor(Math.random() * 10000000),
      },
    },
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// App details page
app.get('/api/apps/:id', async (req, res) => {
  await delay(100 + Math.random() * 150);
  const { id } = req.params;
  
  res.json({
    success: true,
    data: generateAppDetails(id),
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// Related apps
app.get('/api/apps/:id/related', async (req, res) => {
  await delay(50 + Math.random() * 100);
  
  res.json({
    success: true,
    data: {
      related: generateItems(8),
      similarByCategory: generateItems(6),
      byDeveloper: generateItems(4),
    },
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// Collections page
app.get('/api/collections', async (req, res) => {
  await delay(80 + Math.random() * 120);
  
  const collections = Array.from({ length: 10 }, (_, i) => ({
    id: `collection_${i}`,
    name: `Collection ${i + 1}`,
    description: `A curated collection of amazing items ${i + 1}`,
    itemCount: Math.floor(Math.random() * 100) + 10,
    thumbnail: `collection-${i}.jpg`,
    items: generateItems(5),
  }));
  
  res.json({
    success: true,
    data: {
      collections,
      featured: collections.slice(0, 3),
    },
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// Explore page with filters
app.get('/api/explore', async (req, res) => {
  await delay(100 + Math.random() * 150);
  
  const { category, sort, page = 1 } = req.query;
  
  res.json({
    success: true,
    data: {
      items: generateItems(20),
      filters: {
        categories: ['electronics', 'books', 'clothing', 'food', 'toys'],
        priceRanges: ['0-100', '100-500', '500-1000', '1000+'],
        ratings: ['4+', '3+', '2+', '1+'],
      },
      pagination: {
        page: parseInt(page),
        perPage: 20,
        total: Math.floor(Math.random() * 500) + 100,
        hasMore: true,
      },
    },
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// User profile (requires auth)
app.get('/api/user/profile', async (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Missing or invalid authentication token',
    });
  }
  
  await delay(50 + Math.random() * 100);
  
  res.json({
    success: true,
    data: {
      id: 'user_123',
      username: 'testuser',
      email: 'test@example.com',
      name: 'Test User',
      avatar: 'avatar.jpg',
      joinDate: '2023-01-01',
      stats: {
        appsOwned: Math.floor(Math.random() * 50),
        wishlist: Math.floor(Math.random() * 20),
        reviews: Math.floor(Math.random() * 30),
      },
    },
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// Search endpoint
app.get('/api/search', async (req, res) => {
  await delay(80 + Math.random() * 120);
  
  const { q, category } = req.query;
  
  res.json({
    success: true,
    data: {
      query: q,
      results: generateItems(15),
      suggestions: ['suggestion 1', 'suggestion 2', 'suggestion 3'],
      total: Math.floor(Math.random() * 1000),
    },
    timestamp: new Date().toISOString(),
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('[Mock Backend] Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: err.message,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Mock Backend API Server running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

