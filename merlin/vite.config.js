import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'


// https://vite.dev/config/
export default defineConfig({
  plugins: [preact(), tailwindcss()],
  server: {
    // Handle client-side routing in development
    historyApiFallback: {
      rewrites: [
        { from: /^\/scene/, to: '/index.html' },
      ]
    },
    // WebGPU requires these headers for SharedArrayBuffer
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp'
    }
  },
  build: {
    // Increase chunk size warning limit for WebLLM
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // Manual chunks for better code splitting
        manualChunks: {
          'babylonjs': ['babylonjs', '@babylonjs/loaders'],
          'webllm': ['@mlc-ai/web-llm'],
          'markdown': ['react-markdown', 'remark-gfm']
        }
      }
    }
  },
  optimizeDeps: {
    exclude: ['@mlc-ai/web-llm']
  },
  // Worker support for WebLLM
  worker: {
    format: 'es'
  }
})
