/**
 * Explore API Route
 * 
 * Fetches explore data with filters using singleton Axios client.
 */

import { get } from '../utils/httpClient'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const requestId = `explore_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  console.log(`[API Route /api/explore] Processing request ${requestId} with query:`, query)
  
  try {
    // Build query string for backend
    const queryParams = new URLSearchParams(query as any).toString()
    const url = `/api/explore${queryParams ? `?${queryParams}` : ''}`
    
    // Use singleton Axios client
    const data = await get(url)
    
    console.log(`[API Route /api/explore] Request ${requestId} completed`)
    
    return {
      success: true,
      data: data.data,
      meta: {
        requestId,
        timestamp: new Date().toISOString(),
        query,
        memoryUsage: {
          heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
          rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
        },
      },
    }
  } catch (error: any) {
    console.error(`[API Route /api/explore] Request ${requestId} failed:`, error.message)
    
    throw createError({
      statusCode: error.response?.status || 500,
      statusMessage: error.message || 'Failed to fetch explore data',
    })
  }
})

