import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { readdirSync, statSync } from 'fs';
import { join } from 'path';

function copyRecursiveSync(src: string, dest: string) {
  const exists = existsSync(src);
  const stats = exists && statSync(src);
  const isDirectory = exists && stats?.isDirectory();
  if (isDirectory) {
    if (!existsSync(dest)) {
      mkdirSync(dest, { recursive: true });
    }
    readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(join(src, childItemName), join(dest, childItemName));
    });
  } else {
    if (exists) {
      copyFileSync(src, dest);
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'manifest-copy',
      closeBundle() {
        // Copy manifest.json to dist root
        copyFileSync(
          resolve(__dirname, 'src/manifest.json'),
          resolve(__dirname, 'dist/manifest.json')
        );
        // Copy public folder
        const publicDir = resolve(__dirname, 'public');
        const distPublicDir = resolve(__dirname, 'dist/public');
        if (existsSync(publicDir)) {
          copyRecursiveSync(publicDir, distPublicDir);
        }
        // Move HTML files from src/ to proper locations
        const srcPopupHtml = resolve(__dirname, 'dist/src/popup/Popup.html');
        const distPopupHtml = resolve(__dirname, 'dist/popup/Popup.html');
        if (existsSync(srcPopupHtml)) {
          mkdirSync(resolve(__dirname, 'dist/popup'), { recursive: true });
          copyFileSync(srcPopupHtml, distPopupHtml);
        }
        const srcDashboardHtml = resolve(__dirname, 'dist/src/dashboard/Dashboard.html');
        const distDashboardHtml = resolve(__dirname, 'dist/dashboard/Dashboard.html');
        if (existsSync(srcDashboardHtml)) {
          mkdirSync(resolve(__dirname, 'dist/dashboard'), { recursive: true });
          copyFileSync(srcDashboardHtml, distDashboardHtml);
        }
      },
    },
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/Popup.html'),
        dashboard: resolve(__dirname, 'src/dashboard/Dashboard.html'),
        background: resolve(__dirname, 'src/index.ts'),
        contentScript: resolve(__dirname, 'src/contentScriptEntry.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // Keep background and contentScript at src/ level
          if (chunkInfo.name === 'background') {
            return 'src/background.js';
          }
          if (chunkInfo.name === 'contentScript') {
            return 'src/contentScript.js';
          }
          // React components
          if (chunkInfo.name === 'popup') {
            return 'popup/PopupEntry.js';
          }
          if (chunkInfo.name === 'dashboard') {
            return 'dashboard/DashboardEntry.js';
          }
          return '[name].js';
        },
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'manifest.json') {
            return '[name][extname]';
          }
          if (assetInfo.name?.endsWith('.html')) {
            const name = assetInfo.name.replace('.html', '');
            if (name === 'Popup') {
              return 'popup/Popup.html';
            }
            if (name === 'Dashboard') {
              return 'dashboard/Dashboard.html';
            }
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});

