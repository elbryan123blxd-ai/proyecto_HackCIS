import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const base = process.env.VITE_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Rumbo",
        short_name: "Rumbo",
        description: "Descubre qué estudiar, entiende si vale la pena y conversa con tu familia.",
        lang: "es",
        theme_color: "#181B45",
        background_color: "#F4F5FA",
        display: "standalone",
        scope: base,
        start_url: base,
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      },
      workbox: { skipWaiting: true, clientsClaim: true, cleanupOutdatedCaches: true, globPatterns: ["**/*.{js,css,html,svg,webp,woff2}"], globIgnores: ["carreras/**"], navigateFallbackDenylist: [/^\/api/, /\/carreras\//] },
    }),
  ],
  server: { proxy: { "/api": "http://localhost:8787" } },
});
