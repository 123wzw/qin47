import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: {
    alias: {
      "@terrain-forge/shared": path.resolve(__dirname, "../shared/src"),
      "@terrain-forge/noise": path.resolve(__dirname, "../noise/src"),
      "@terrain-forge/terrain": path.resolve(__dirname, "../terrain/src"),
      "@terrain-forge/engine": path.resolve(__dirname, "../engine/src"),
      "@terrain-forge/octree": path.resolve(__dirname, "../octree/src"),
      "@terrain-forge/storage": path.resolve(__dirname, "../storage/src"),
      "@terrain-forge/modding": path.resolve(__dirname, "../modding/src")
    }
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html")
      }
    }
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
