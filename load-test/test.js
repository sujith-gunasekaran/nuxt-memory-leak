/**
 * Load Test Script for Memory Leak Reproduction
 * 
 * Simulates sustained load of 50-60 requests/minute across multiple routes
 * to reproduce the memory leak issue described in the GitHub issue.
 * 
 * Usage:
 *   node load-test/test.js
 *   node load-test/test.js --duration=240 --rps=60
 *   npm run load-test:light  (5 minutes, 10 req/min)
 *   npm run load-test:heavy  (4 hours, 60 req/min)
 */

const http = require('http');
const { URL } = require('url');

// Configuration
const config = {
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  durationMinutes: parseInt(process.env.DURATION_MINUTES) || 60, // Default 1 hour
  requestsPerMinute: parseInt(process.env.REQUESTS_PER_MINUTE) || 50, // Default 50 req/min
  prometheusUrl: process.env.PROMETHEUS_URL || 'http://localhost:9090/metrics',
};

// Parse command line arguments
process.argv.forEach((arg) => {
  if (arg.startsWith('--duration=')) {
    config.durationMinutes = parseInt(arg.split('=')[1]);
  }
  if (arg.startsWith('--rps=')) {
    config.requestsPerMinute = parseInt(arg.split('=')[1]);
  }
});

// Routes to test (matching the issue description)
const routes = [
  '/home',
  '/app/1',
  '/app/2',
  '/app/3',
  '/app/test-123',
  '/collections',
  '/explore',
  '/explore?page=1',
  '/explore?page=2',
  '/explore?page=3',
  '/explore?category=electronics',
  '/explore?category=books',
];

// Statistics
const stats = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  totalResponseTime: 0,
  minResponseTime: Infinity,
  maxResponseTime: 0,
  requestsByRoute: {},
  errorsByType: {},
  memorySnapshots: [],
};

// Initialize route stats
routes.forEach(route => {
  stats.requestsByRoute[route] = {
    count: 0,
    success: 0,
    failed: 0,
    totalTime: 0,
  };
});

/**
 * Make HTTP request
 */
function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const urlObj = new URL(url);
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      headers: {
        'User-Agent': 'LoadTest/1.0',
        'Accept': 'text/html,application/xhtml+xml,application/xml',
      },
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const duration = Date.now() - startTime;
        resolve({
          statusCode: res.statusCode,
          duration,
          size: data.length,
        });
      });
    });
    
    req.on('error', (err) => {
      const duration = Date.now() - startTime;
      reject({
        error: err.message,
        duration,
      });
    });
    
    req.setTimeout(30000, () => {
      req.destroy();
      reject({
        error: 'Request timeout',
        duration: 30000,
      });
    });
    
    req.end();
  });
}

/**
 * Fetch Prometheus metrics
 */
async function fetchPrometheusMetrics() {
  return new Promise((resolve) => {
    const urlObj = new URL(config.prometheusUrl);
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'GET',
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        // Parse key metrics from Prometheus text format
        const metrics = {
          timestamp: Date.now(),
          heapUsed: parseMetric(data, 'process_heap_bytes'),
          heapTotal: parseMetric(data, 'nodejs_heap_size_total_bytes'),
          rss: parseMetric(data, 'process_resident_memory_bytes'),
          activeResources: parseMetric(data, 'nodejs_active_resources'),
          eventLoopLag: parseMetric(data, 'nodejs_eventloop_lag_seconds'),
        };
        resolve(metrics);
      });
    });
    
    req.on('error', () => {
      resolve(null);
    });
    
    req.setTimeout(5000, () => {
      req.destroy();
      resolve(null);
    });
    
    req.end();
  });
}

/**
 * Parse metric value from Prometheus text format
 */
function parseMetric(text, metricName) {
  const regex = new RegExp(`${metricName}\\{?[^}]*\\}?\\s+([0-9.e+]+)`, 'i');
  const match = text.match(regex);
  return match ? parseFloat(match[1]) : null;
}

/**
 * Execute a single request
 */
async function executeRequest() {
  const route = routes[Math.floor(Math.random() * routes.length)];
  const url = `${config.baseUrl}${route}`;
  
  stats.totalRequests++;
  stats.requestsByRoute[route].count++;
  
  try {
    const result = await makeRequest(url);
    
    if (result.statusCode >= 200 && result.statusCode < 300) {
      stats.successfulRequests++;
      stats.requestsByRoute[route].success++;
    } else {
      stats.failedRequests++;
      stats.requestsByRoute[route].failed++;
      stats.errorsByType[`HTTP ${result.statusCode}`] = (stats.errorsByType[`HTTP ${result.statusCode}`] || 0) + 1;
    }
    
    stats.totalResponseTime += result.duration;
    stats.requestsByRoute[route].totalTime += result.duration;
    stats.minResponseTime = Math.min(stats.minResponseTime, result.duration);
    stats.maxResponseTime = Math.max(stats.maxResponseTime, result.duration);
    
    return true;
  } catch (err) {
    stats.failedRequests++;
    stats.requestsByRoute[route].failed++;
    stats.errorsByType[err.error] = (stats.errorsByType[err.error] || 0) + 1;
    
    if (err.duration) {
      stats.totalResponseTime += err.duration;
      stats.requestsByRoute[route].totalTime += err.duration;
    }
    
    return false;
  }
}

/**
 * Print statistics
 */
function printStats(metrics) {
  console.log('\n' + '='.repeat(80));
  console.log('LOAD TEST STATISTICS');
  console.log('='.repeat(80));
  
  const avgResponseTime = stats.totalRequests > 0 
    ? Math.round(stats.totalResponseTime / stats.totalRequests) 
    : 0;
  
  const successRate = stats.totalRequests > 0 
    ? ((stats.successfulRequests / stats.totalRequests) * 100).toFixed(2) 
    : 0;
  
  console.log(`\nOverall:`);
  console.log(`  Total Requests:      ${stats.totalRequests}`);
  console.log(`  Successful:          ${stats.successfulRequests} (${successRate}%)`);
  console.log(`  Failed:              ${stats.failedRequests}`);
  console.log(`  Avg Response Time:   ${avgResponseTime}ms`);
  console.log(`  Min Response Time:   ${stats.minResponseTime === Infinity ? 0 : stats.minResponseTime}ms`);
  console.log(`  Max Response Time:   ${stats.maxResponseTime}ms`);
  
  if (metrics) {
    console.log(`\nMemory Usage (Current):`);
    console.log(`  Heap Used:           ${formatBytes(metrics.heapUsed)}`);
    console.log(`  Heap Total:          ${formatBytes(metrics.heapTotal)}`);
    console.log(`  RSS:                 ${formatBytes(metrics.rss)}`);
    console.log(`  Active Resources:    ${metrics.activeResources || 'N/A'}`);
    console.log(`  Event Loop Lag:      ${metrics.eventLoopLag ? (metrics.eventLoopLag * 1000).toFixed(2) + 'ms' : 'N/A'}`);
    
    if (stats.memorySnapshots.length > 1) {
      const first = stats.memorySnapshots[0];
      const growthHeap = metrics.heapUsed - first.heapUsed;
      const growthRss = metrics.rss - first.rss;
      const timeElapsed = (metrics.timestamp - first.timestamp) / 1000 / 60; // minutes
      
      console.log(`\nMemory Growth:`);
      console.log(`  Heap Growth:         ${formatBytes(growthHeap)} (${(growthHeap / timeElapsed).toFixed(2)} bytes/min)`);
      console.log(`  RSS Growth:          ${formatBytes(growthRss)} (${(growthRss / timeElapsed).toFixed(2)} bytes/min)`);
      console.log(`  Time Elapsed:        ${timeElapsed.toFixed(2)} minutes`);
    }
  }
  
  console.log(`\nRequests by Route:`);
  Object.entries(stats.requestsByRoute)
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([route, data]) => {
      if (data.count > 0) {
        const avgTime = Math.round(data.totalTime / data.count);
        const successRate = ((data.success / data.count) * 100).toFixed(1);
        console.log(`  ${route.padEnd(40)} ${data.count.toString().padStart(5)} req  ${avgTime.toString().padStart(4)}ms avg  ${successRate}% success`);
      }
    });
  
  if (Object.keys(stats.errorsByType).length > 0) {
    console.log(`\nErrors:`);
    Object.entries(stats.errorsByType)
      .sort((a, b) => b[1] - a[1])
      .forEach(([error, count]) => {
        console.log(`  ${error.padEnd(40)} ${count}`);
      });
  }
  
  console.log('='.repeat(80) + '\n');
}

/**
 * Format bytes to human-readable string
 */
function formatBytes(bytes) {
  if (!bytes) return 'N/A';
  const mb = bytes / 1024 / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Main test loop
 */
async function runLoadTest() {
  console.log('\n🚀 Starting Load Test...\n');
  console.log(`Configuration:`);
  console.log(`  Base URL:            ${config.baseUrl}`);
  console.log(`  Duration:            ${config.durationMinutes} minutes`);
  console.log(`  Requests/Minute:     ${config.requestsPerMinute}`);
  console.log(`  Total Routes:        ${routes.length}`);
  console.log(`  Prometheus:          ${config.prometheusUrl}`);
  console.log('');
  
  const intervalMs = Math.floor(60000 / config.requestsPerMinute);
  const endTime = Date.now() + (config.durationMinutes * 60 * 1000);
  
  let requestCounter = 0;
  let nextStatsDisplay = Date.now() + 60000; // Display stats every minute
  let nextMemorySnapshot = Date.now() + 120000; // Take memory snapshot every 2 minutes
  
  // Take initial memory snapshot
  const initialMetrics = await fetchPrometheusMetrics();
  if (initialMetrics) {
    stats.memorySnapshots.push(initialMetrics);
    console.log(`Initial memory: Heap ${formatBytes(initialMetrics.heapUsed)}, RSS ${formatBytes(initialMetrics.rss)}\n`);
  }
  
  // Main test loop
  while (Date.now() < endTime) {
    const startTime = Date.now();
    
    // Execute request
    await executeRequest();
    requestCounter++;
    
    // Display progress
    if (requestCounter % 10 === 0) {
      const remaining = Math.floor((endTime - Date.now()) / 1000 / 60);
      process.stdout.write(`\rRequests: ${stats.totalRequests} | Success: ${stats.successfulRequests} | Failed: ${stats.failedRequests} | Remaining: ${remaining}min`);
    }
    
    // Display detailed stats every minute
    if (Date.now() >= nextStatsDisplay) {
      const metrics = await fetchPrometheusMetrics();
      printStats(metrics);
      nextStatsDisplay = Date.now() + 60000;
    }
    
    // Take memory snapshot
    if (Date.now() >= nextMemorySnapshot) {
      const metrics = await fetchPrometheusMetrics();
      if (metrics) {
        stats.memorySnapshots.push(metrics);
      }
      nextMemorySnapshot = Date.now() + 120000;
    }
    
    // Wait for next interval
    const elapsed = Date.now() - startTime;
    const waitTime = Math.max(0, intervalMs - elapsed);
    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  // Final statistics
  console.log('\n\n✅ Load test completed!\n');
  const finalMetrics = await fetchPrometheusMetrics();
  printStats(finalMetrics);
  
  // Memory leak analysis
  if (stats.memorySnapshots.length > 1) {
    console.log('\n📊 MEMORY LEAK ANALYSIS');
    console.log('='.repeat(80));
    
    const first = stats.memorySnapshots[0];
    const last = finalMetrics || stats.memorySnapshots[stats.memorySnapshots.length - 1];
    const timeElapsed = (last.timestamp - first.timestamp) / 1000 / 60; // minutes
    
    const heapGrowth = last.heapUsed - first.heapUsed;
    const rssGrowth = last.rss - first.rss;
    const heapGrowthRate = heapGrowth / timeElapsed;
    const rssGrowthRate = rssGrowth / timeElapsed;
    
    console.log(`\nInitial State:`);
    console.log(`  Heap Used:           ${formatBytes(first.heapUsed)}`);
    console.log(`  RSS:                 ${formatBytes(first.rss)}`);
    console.log(`  Active Resources:    ${first.activeResources || 'N/A'}`);
    
    console.log(`\nFinal State:`);
    console.log(`  Heap Used:           ${formatBytes(last.heapUsed)}`);
    console.log(`  RSS:                 ${formatBytes(last.rss)}`);
    console.log(`  Active Resources:    ${last.activeResources || 'N/A'}`);
    
    console.log(`\nGrowth Over ${timeElapsed.toFixed(1)} Minutes:`);
    console.log(`  Heap Growth:         ${formatBytes(heapGrowth)}`);
    console.log(`  RSS Growth:          ${formatBytes(rssGrowth)}`);
    console.log(`  Heap Growth Rate:    ${(heapGrowthRate / 1024 / 1024).toFixed(2)} MB/min`);
    console.log(`  RSS Growth Rate:     ${(rssGrowthRate / 1024 / 1024).toFixed(2)} MB/min`);
    
    if (last.activeResources && first.activeResources) {
      const resourceGrowth = last.activeResources - first.activeResources;
      console.log(`  Resource Growth:     ${resourceGrowth} (${(resourceGrowth / timeElapsed).toFixed(2)}/min)`);
    }
    
    // Diagnosis
    console.log(`\n🔍 Diagnosis:`);
    if (heapGrowthRate > 1024 * 1024 * 1.5) { // > 1.5 MB/min
      console.log(`  ⚠️  WARNING: Significant heap growth detected (${(heapGrowthRate / 1024 / 1024).toFixed(2)} MB/min)`);
      console.log(`  ⚠️  This indicates a potential memory leak!`);
    } else if (heapGrowthRate > 1024 * 1024 * 0.5) { // > 0.5 MB/min
      console.log(`  ⚠️  CAUTION: Moderate heap growth detected (${(heapGrowthRate / 1024 / 1024).toFixed(2)} MB/min)`);
      console.log(`  ⚠️  Monitor for continued growth over longer duration.`);
    } else {
      console.log(`  ✅ Heap growth appears normal (${(heapGrowthRate / 1024 / 1024).toFixed(2)} MB/min)`);
    }
    
    console.log('='.repeat(80) + '\n');
  }
}

// Start the test
console.log('🔥 Nuxt SSR Memory Leak Load Test\n');
console.log('⏳ Waiting 5 seconds before starting...\n');

setTimeout(() => {
  runLoadTest()
    .then(() => {
      console.log('✅ Test completed successfully!\n');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Test failed:', err);
      process.exit(1);
    });
}, 5000);

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Test interrupted by user\n');
  const metrics = fetchPrometheusMetrics();
  printStats(metrics);
  process.exit(0);
});

