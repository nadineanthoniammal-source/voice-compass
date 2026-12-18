import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { componentTagger } from "lovable-tagger";
import { offlineSpeech } from "./stt-server";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/ollama": {
        target: "http://127.0.0.1:11434",
        rewrite: (p: string) => p.replace(/^\/ollama/, ""),
      },
    },
  },
  plugins: [react(), offlineSpeech(), mode === "development" && componentTagger(), mode === "phone" && basicSsl()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
