/**
 * Singleton Axios HTTP Client with Custom Interceptors
 * 
 * This pattern can cause memory leaks if:
 * 1. Metadata attached to request/response objects is not properly cleaned up
 * 2. Closures in interceptors capture too much context
 * 3. Request/response objects are retained longer than needed
 */

import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios'
import http from 'http'
import https from 'https'

// Custom interface for tracking request metadata
interface RequestMetadata {
  startTime: number
  requestId: string
  retryCount?: number
  originalConfig?: AxiosRequestConfig
}

// Extend AxiosRequestConfig to include our metadata
declare module 'axios' {
  export interface AxiosRequestConfig {
    metadata?: RequestMetadata
    _retry?: boolean
  }
}

// Singleton instance
let httpClient: AxiosInstance | null = null

// Keep-alive agents for connection pooling
const httpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 50,
  maxFreeSockets: 10,
  timeout: 60000,
})

const httpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 50,
  maxFreeSockets: 10,
  timeout: 60000,
})

/**
 * Creates or returns singleton Axios instance
 */
export function getHttpClient(): AxiosInstance {
  if (httpClient) {
    return httpClient
  }

  // Create axios instance with keep-alive agents
  httpClient = axios.create({
    baseURL: process.env.BACKEND_API_URL || 'http://localhost:4000',
    timeout: 30000,
    httpAgent,
    httpsAgent,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Nuxt-SSR-Server/3.2.3',
    },
  })

  // REQUEST INTERCEPTOR - Adds metadata to track requests
  // POTENTIAL LEAK: metadata object attached to config
  httpClient.interceptors.request.use(
    (config: AxiosRequestConfig) => {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      // Attach metadata - this could accumulate if not cleaned up
      config.metadata = {
        startTime: Date.now(),
        requestId,
        retryCount: 0,
        originalConfig: { ...config }, // POTENTIAL LEAK: Deep copy of config
      }

      // Add authentication token (simulated)
      const token = generateToken()
      config.headers = config.headers || {}
      config.headers['Authorization'] = `Bearer ${token}`
      config.headers['X-Request-ID'] = requestId

      console.log(`[HTTP Client] Request ${requestId} to ${config.url}`)

      return config
    },
    (error) => {
      console.error('[HTTP Client] Request error:', error)
      return Promise.reject(error)
    }
  )

  // RESPONSE INTERCEPTOR - Processes responses and cleans metadata
  httpClient.interceptors.response.use(
    (response: AxiosResponse) => {
      const metadata = response.config.metadata
      
      if (metadata) {
        const duration = Date.now() - metadata.startTime
        console.log(
          `[HTTP Client] Response ${metadata.requestId} completed in ${duration}ms`
        )

        // Attempt to clean up metadata - but might not be thorough enough
        try {
          delete response.config.metadata
          delete response.config._retry
        } catch (e) {
          // Silently fail if object is frozen
        }
      }

      return response
    },
    async (error: AxiosError) => {
      const config = error.config
      const metadata = config?.metadata

      if (metadata) {
        const duration = Date.now() - metadata.startTime
        console.error(
          `[HTTP Client] Request ${metadata.requestId} failed after ${duration}ms:`,
          error.message
        )
      }

      // Handle token refresh on 401 errors
      if (error.response?.status === 401 && config && !config._retry) {
        config._retry = true

        try {
          // Simulate token refresh
          const newToken = await refreshToken()
          
          // Retry the request with new token
          if (config.headers) {
            config.headers['Authorization'] = `Bearer ${newToken}`
          }

          // Increment retry count
          if (metadata) {
            metadata.retryCount = (metadata.retryCount || 0) + 1
          }

          console.log(`[HTTP Client] Retrying request ${metadata?.requestId}`)

          // This retry could accumulate config objects if not properly cleaned
          return httpClient!(config)
        } catch (refreshError) {
          console.error('[HTTP Client] Token refresh failed:', refreshError)
          return Promise.reject(refreshError)
        }
      }

      // Attempt to clean up metadata on error
      try {
        if (config?.metadata) {
          delete config.metadata
        }
        if (config?._retry) {
          delete config._retry
        }
      } catch (e) {
        // Silently fail
      }

      return Promise.reject(error)
    }
  )

  console.log('[HTTP Client] Singleton instance created')

  return httpClient
}

/**
 * Generate a mock JWT token
 */
function generateToken(): string {
  const payload = {
    sub: 'user_' + Math.random().toString(36).substr(2, 9),
    iat: Date.now(),
    exp: Date.now() + 3600000,
  }
  // Simplified token generation
  return Buffer.from(JSON.stringify(payload)).toString('base64')
}

/**
 * Simulate token refresh
 */
async function refreshToken(): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(generateToken())
    }, 100)
  })
}

/**
 * Cleanup function - should be called on server shutdown
 * But often isn't called properly in SSR contexts
 */
export function destroyHttpClient(): void {
  if (httpClient) {
    // Clear interceptors
    httpClient.interceptors.request.clear()
    httpClient.interceptors.response.clear()
    
    httpClient = null
    console.log('[HTTP Client] Singleton instance destroyed')
  }
}

/**
 * Export convenience methods
 */
export async function get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const client = getHttpClient()
  const response = await client.get<T>(url, config)
  return response.data
}

export async function post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
  const client = getHttpClient()
  const response = await client.post<T>(url, data, config)
  return response.data
}

export async function put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
  const client = getHttpClient()
  const response = await client.put<T>(url, data, config)
  return response.data
}

export async function del<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const client = getHttpClient()
  const response = await client.delete<T>(url, config)
  return response.data
}

