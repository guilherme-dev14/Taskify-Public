import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],

  define: {
    global: "globalThis",
  },

  // Alias para imports mais limpos
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  // Build otimizações
  build: {
    // Source maps apenas em staging
    sourcemap: mode === "staging" ? true : false,

    // Tamanho de chunk warning
    chunkSizeWarningLimit: 1000,

    // Rollup otimizações
    rollupOptions: {
      output: {
        // Code splitting manual para otimizar carregamento
        manualChunks: {
          // Vendor chunks - bibliotecas React
          "react-vendor": ["react", "react-dom", "react-router-dom"],

          // UI components e animações
          "ui-vendor": ["@headlessui/react", "@heroicons/react", "framer-motion", "gsap"],

          // Form handling
          "form-vendor": ["react-hook-form", "yup", "@hookform/resolvers"],

          // Data fetching e state management
          "data-vendor": ["@tanstack/react-query", "axios", "zustand"],

          // Charts e visualizações
          "chart-vendor": ["chart.js", "react-chartjs-2", "d3"],

          // WebSocket
          "websocket-vendor": ["@stomp/stompjs", "sockjs-client", "socket.io-client"],
        },

        // Asset naming para cache busting
        assetFileNames: (assetInfo) => {
          if (!assetInfo.name) return `assets/[name]-[hash][extname]`;
          const info = assetInfo.name.split(".");
          const ext = info[info.length - 1];
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `assets/images/[name]-[hash][extname]`;
          } else if (/woff|woff2|ttf|eot/i.test(ext)) {
            return `assets/fonts/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        },

        chunkFileNames: "assets/js/[name]-[hash].js",
        entryFileNames: "assets/js/[name]-[hash].js",
      },
    },

    // Minification
    minify: "esbuild",

    // Target browsers modernos
    target: "es2020",

    // CSS code splitting
    cssCodeSplit: true,
  },

  // Server config para desenvolvimento
  server: {
    port: 5173,
    strictPort: false,
    host: true,
    open: true,
    cors: true,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
        secure: false,
      },
      "/ws": {
        target: "http://localhost:8080",
        ws: true,
        changeOrigin: true,
      },
    },
  },

  // Preview config
  preview: {
    port: 4173,
    strictPort: true,
    host: true,
    open: true,
  },

  // Otimizações de dependências
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "@tanstack/react-query",
      "axios",
      "zustand",
    ],
    exclude: ["@vite/client", "@vite/env"],
  },

  // Performance
  esbuild: {
    logOverride: { "this-is-undefined-in-esm": "silent" },
    drop: mode === "production" ? ["console", "debugger"] : [],
  },
}));
