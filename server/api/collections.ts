/**
 * Collections API Route
 * 
 * Fetches collections data using singleton Axios client.
 */

import { get } from '../utils/httpClient'

export default defineEventHandler(async (event) => {
  const requestId = `collections_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  console.log(`[API Route /api/collections] Processing request ${requestId}`)
  
  try {
    // Use singleton Axios client
    const data = await get('/api/collections')
    
    console.log(`[API Route /api/collections] Request ${requestId} completed`)
    
    return {
      success: true,
      data: data.data,
      meta: {
        requestId,
        timestamp: new Date().toISOString(),
        memoryUsage: {
          heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
          rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
        },
      },
    }
  } catch (error: any) {
    console.error(`[API Route /api/collections] Request ${requestId} failed:`, error.message)
    
    throw createError({
      statusCode: error.response?.status || 500,
      statusMessage: error.message || 'Failed to fetch collections',
    })
  }
})

