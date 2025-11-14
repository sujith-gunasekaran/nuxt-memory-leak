// https://nuxt.com/docs/api/configuration/nuxt-config
import { routes } from './config/routes'

export default defineNuxtConfig({
  // Enable SSR (Server-Side Rendering)
  ssr: true,
  
  // Disable telemetry to avoid import.meta issues
  telemetry: false,
  
  // Disable page transitions to prevent keeping old components alive
  // This matches the issue description
  app: {
    pageTransition: false,
    layoutTransition: false,
  },

  // Programmatic routing using vue-router instead of file-based routing
  // TO REVERT: Comment out this hook to use file-based routing
  hooks: {
    'pages:extend': (pages) => {
      // Clear auto-generated routes from pages directory
      pages.splice(0, pages.length)
      // Add our programmatic routes
      pages.push(...routes)
    },
  },
  
  // Enable Pinia and Prometheus modules
  modules: [
    '@pinia/nuxt',
    // '@artmizu/nuxt-prometheus', // Temporarily disabled due to type issues
  ],

  // Prometheus configuration for monitoring memory leaks
  // Note: Prometheus module temporarily disabled - can re-enable after testing
  // prometheus: {
  //   endpoint: {
  //     enabled: true,
  //     port: 9090,
  //     hostname: 'localhost',
  //   },
  //   metrics: {
  //     collectDefault: true,
  //     requestDuration: true,
  //     eventLoopLag: true,
  //     nodeVersion: true,
  //     processStartTime: true,
  //   },
  // },
  
  // Development server configuration
  devServer: {
    port: 3000,
  },

  // Nitro server configuration
  nitro: {
    preset: 'node-server',
    
    // Inline node-fetch-native to avoid module resolution issues
    // This matches the issue description
    externals: {
      inline: ['node-fetch-native'],
    },
    
    // Route caching configuration (potential memory leak source)
    routeRules: {
      '/api/**': {
        cache: {
          maxAge: 3600, // 1 hour cache
          staleMaxAge: 7200, // 2 hours stale-while-revalidate
        },
      },
    },
    
    // Enable compression for assets
    compressPublicAssets: {
      gzip: true,
      brotli: true,
    },
  },

  // Vite configuration
  vite: {
    build: {
      target: 'esnext',
    },
  },

  // Runtime config for environment variables
  runtimeConfig: {
    // Server-side only
    backendApiUrl: 'http://localhost:4000',
    
    // Public (available on both server and client)
    public: {
      appName: 'Nuxt SSR Memory Leak Reproduction',
      version: '1.0.0',
    },
  },

  // TypeScript configuration
  typescript: {
    strict: false,
    shim: false,
  },
})

