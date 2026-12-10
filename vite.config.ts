import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

const alias = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// `--mode cloudflare` (npm run deploy) compila con la configuración de producción.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(mode === "cloudflare" ? { configPath: "./wrangler.production.jsonc" } : {}),
  ],
  resolve: {
    alias: {
      "@shared": alias("./src/shared"),
      "@db": alias("./src/db"),
      "@worker": alias("./src/worker"),
      "@web": alias("./src/web"),
    },
  },
}));
