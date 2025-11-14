export default defineEventHandler((event) => {
  // Simulate some processing time
  const requestId = Math.random().toString(36).substring(7)
  const timestamp = new Date().toISOString()
  
  // Log on server to track requests (useful for memory leak detection)
  console.log(`[API] Request ${requestId} at ${timestamp}`)
  
  // Generate some sample data
  const items = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    name: `Item ${i + 1}`,
    description: `This is a description for item ${i + 1}. It contains some text to simulate real data.`,
    createdAt: new Date(Date.now() - Math.random() * 10000000000).toISOString()
  }))

  // Return data
  return {
    requestId,
    timestamp,
    message: 'Data fetched successfully via useAsyncData',
    items,
    meta: {
      total: items.length,
      serverRendered: true,
      nodeVersion: process.version,
      memoryUsage: {
        heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
        heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
        rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`
      }
    }
  }
})

