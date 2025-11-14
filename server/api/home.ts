/**
 * Home API Route
 * 
 * Uses the singleton Axios client to fetch data from mock backend.
 * Called during SSR for the home page.
 */

import { get } from '../utils/httpClient'

export default defineEventHandler(async (event) => {
  const requestId = `home_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  console.log(`[API Route /api/home] Processing request ${requestId}`)
  
  try {
    // Use singleton Axios client to call mock backend
    const data = await get('/api/home')
    
    console.log(`[API Route /api/home] Request ${requestId} completed`)
    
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
    console.error(`[API Route /api/home] Request ${requestId} failed:`, error.message)
    
    throw createError({
      statusCode: error.response?.status || 500,
      statusMessage: error.message || 'Failed to fetch home data',
    })
  }
})

