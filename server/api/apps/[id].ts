/**
 * App Details API Route
 * 
 * Fetches detailed information for a specific app.
 * Uses singleton Axios client.
 */

import { get } from '../../utils/httpClient'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const requestId = `app_${id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  console.log(`[API Route /api/apps/${id}] Processing request ${requestId}`)
  
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'App ID is required',
    })
  }
  
  try {
    // Use singleton Axios client
    const data = await get(`/api/apps/${id}`)
    
    console.log(`[API Route /api/apps/${id}] Request ${requestId} completed`)
    
    return {
      success: true,
      data: data.data,
      meta: {
        requestId,
        timestamp: new Date().toISOString(),
        appId: id,
        memoryUsage: {
          heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
          rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
        },
      },
    }
  } catch (error: any) {
    console.error(`[API Route /api/apps/${id}] Request ${requestId} failed:`, error.message)
    
    throw createError({
      statusCode: error.response?.status || 500,
      statusMessage: error.message || `Failed to fetch app ${id}`,
    })
  }
})

