import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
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
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"], navigateFallbackDenylist: [/^\/api/] },
    }),
  ],
  server: { proxy: { "/api": "http://localhost:8787" } },
});
