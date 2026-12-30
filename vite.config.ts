import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'
import { cspContent } from './src/lib/csp'

function securityMeta(): Plugin {
  return {
    name: 'aea-security-meta',
    apply: 'build',
    transformIndexHtml(html) {
      const csp = cspContent(process.env.VITE_SUPABASE_URL)
      return html.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`,
      )
    },
  }
}

// GitHub project page `/AI_English_Academy/` ostida turadi. Barcha resurs
// yo'llari shu bazaga nisbatan chiqarilishi kerak — aks holda brauzer
// /assets/... ni rootдан izlaydi va 404 oladi. Custom domain / root deploy
// uchun: VITE_BASE=/ npm run build
export const APP_BASE = process.env.VITE_BASE ?? '/AI_English_Academy/'

// OG / canonical uchun MUTLAQ manzil (index.html'da %VITE_SITE_URL%). Custom domain
// bo'lsa: VITE_SITE_URL=https://example.uz/ npm run build
process.env.VITE_SITE_URL ??= `https://dadaxon82.github.io${APP_BASE}`

export default defineConfig({
  base: APP_BASE,
  plugins: [
    securityMeta(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'AI English Academy',
        short_name: 'AEA',
        description: "Ingliz tilini özbek tilida, öyin şaklida örganiş: A0 dan C1 gaça CEFR yöli, Mock Exam, oflayn",
        lang: 'uz',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'portrait-primary',
        // Project page: start_url/scope bazaga nisbatan ('./' → /AI_English_Academy/)
        start_url: './',
        scope: './',
        background_color: '#0b1b34',
        theme_color: '#0b1b34',
        categories: ['education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        // Do'kon / o'rnatish oynasidagi skrinshotlar — haqiqiy ilovadan (scripts/make-share-images.mjs).
        screenshots: [
          { src: 'screenshots/wide-dashboard.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'Boş sahifa: kunlik reja va darslar xaritasi' },
          { src: 'screenshots/wide-path.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'Öquv yöli xaritasi' },
          { src: 'screenshots/narrow-dashboard.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'Boş sahifa (telefon)' },
          { src: 'screenshots/narrow-path.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'Öquv yöli (telefon)' },
        ],
        shortcuts: [
          { name: 'Dashboard', url: 'dashboard', description: 'Asosiy panel' },
          { name: 'Vocabulary', url: 'vocabulary', description: "Luğat va flashcard" },
          { name: 'Mock Exam', url: 'mock-exam', description: 'Sinov namunasi' },
        ],
      },
      workbox: {
        // WAV audio PRECACHE qilinmaydi (~16 MB — mobil internet uchun og'ir).
        // Uning o'rniga pastdagi runtimeCaching `/audio/` qoidasi birinchi
        // tinglashdan keyin faylni keshlaydi → keyingi safar offline ishlaydi.
        // `webp` SHART: 2D xarita sahnasi (`map/`) va short personajlari (`characters/`)
        // shu formatda. Ular faqat pastdagi `aea-images` keshida tursa, hisobdan
        // chiqishda o'chadi (`lib/auth.ts`) va oflaynda xarita singan rasm bo'ladi.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,webmanifest,json}'],
        // Ulashish rasmlari oflayn kerak emas — precache'ni og'irlashtirmaydi.
        // Admin panel (grafiklar ~400 KB) oflayn keshga KIRMAYDI: u faqat
        // server bilan ishlaydi va o'quvchilarga kerak emas.
        // 3D teksturalar (~2.4 MB) ham: ular yuklanmasa sahna protsedura
        // teksturalarida chiziladi (`world3d/textures.ts`).
        globIgnores: ['**/og-image.png', '**/screenshots/**', '**/textures/**', '**/scene3d/**', '**/assets/admin-vendor-*.js', '**/assets/AdminDashboard-*.js'],
        navigateFallback: `${APP_BASE}index.html`,
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // 3D sahna fayllari (telefonda ~11 MB, kompyuterda ~15 MB): faqat sahnani oçgan öquvçi yuklaydi, keyin keşdan.
            // Rasm qoidasidan OLDIN turadi — aks holda teksturalar `aea-images`ni töldirib yuboradi.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/scene3d/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'aea-scene3d',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Statik resurslar: kesh, cheklangan offline rejim (faqat o'z sayti)
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'aea-images',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Ruxsat etilgan audio materiallar offline uchun saqlanadi
            // (base `/AI_English_Academy/` bo'lgani uchun endsWith emas, includes).
            // Faqat o'z saytimiz: uchinchi tomon audio/rasm keshiga tushib,
            // foydalanuvchi ma'lumoti boshqa sayt so'rovlariga aralashmasin.
            urlPattern: ({ request, url, sameOrigin }) =>
              sameOrigin && (request.destination === 'audio' || url.pathname.includes('/audio/')),
            handler: 'CacheFirst',
            options: {
              cacheName: 'aea-audio',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 60 },
            },
          },
          {
            // Supabase API: faqat GET so'rovlar, network-first (eski ma'lumot xavfli)
            urlPattern: ({ url }) => url.hostname.endsWith('.supabase.co'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'aea-api',
              networkTimeoutSeconds: 6,
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        // Kutubxonalar alohida, kam o'zgaradigan chunk'larda — ilova kodi
        // yangilanganda brauzer/SW keshidagi vendor fayllar qayta yuklanmaydi.
        // Supabase dinamik import qilinadi (`lib/supabase.ts`) — mehmon
        // rejimida umuman yuklanmaydi.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)\//.test(id)) return 'react'
          if (id.includes('@supabase')) return 'supabase'
          // Faqat admin panel ishlatadi — boshlang'ich yuklanishga kirmasin
          // (Recharts + uning bog'liqliklari, ikonkalar).
          if (/node_modules\/(recharts|victory-vendor|d3-[a-z-]+|internmap|@reduxjs|redux|react-redux|reselect|immer|es-toolkit|decimal\.js-light|eventemitter3|tiny-invariant|clsx|react-is|lucide-react)\//.test(id))
            return 'admin-vendor'
          // 3D olam (three + fiber + drei va ularning bog'liqliklari) — faqat 3D rejimda
          // yuklanadi. Nomli bo'lakka QO'YILMAYDI (Rollup umumiy yordamchilarni o'sha bo'lakka
          // solib, uni boshlang'ich yuklanishga tortib ketardi): `undefined` — Rollup ularni
          // dangasa `World3D` bo'lagi yoniga o'zi joylaydi.
          if (/node_modules\/(three|@react-three|three-stdlib|three-mesh-bvh|zustand|its-fine|suspend-react|react-reconciler|maath|troika-[a-z-]+|bidi-js|webgl-sdf-generator|meshline|camera-controls|detect-gpu|hls\.js|stats-gl|stats\.js|tunnel-rat|@monogrid|@mediapipe|glsl-noise|draco3d|fflate|potpack|react-use-measure|utility-types|@use-gesture)\//.test(id))
            return undefined
          return 'vendor'
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
})
