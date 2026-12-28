import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 프로덕션 빌드는 GitHub Pages 하위 경로(/gym-log/), 개발 서버는 루트(/)
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/gym-log/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'TRAINING DASHBOARD',
        short_name: '트레이닝',
        description: '점진적 과부하가 보이는 개인 운동 기록 앱',
        lang: 'ko',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        orientation: 'portrait',
        // start_url/scope는 지정하지 않으면 base('/gym-log/')로 설정됨
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'] },
    }),
  ],
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: 'node' },
}))
