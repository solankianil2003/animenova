import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { anikotoWebProxyPlugin } from "./lib/anikotoProxyPlugin.js"
import { watch2getherPlugin } from "./lib/watch2getherPlugin.js"
import { authPlugin } from "./lib/authPlugin.js"
import { tvCastPlugin } from "./lib/tvCastPlugin.js"
import { handleCheckStream } from "./lib/checkStream.js"
import { handleHindiStreamRequest } from "./lib/hindiStream.js"

function checkStreamDevPlugin() {
  return {
    name: "check-stream-dev-plugin",
    configureServer(server) {
      server.middlewares.use("/api/check-stream", (req, res) => {
        return handleCheckStream(req, res);
      });
      server.middlewares.use("/api/hindi-stream", (req, res) => {
        return handleHindiStreamRequest(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), anikotoWebProxyPlugin(), watch2getherPlugin(), authPlugin(), tvCastPlugin(), checkStreamDevPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
  server: {
    proxy: {
      "/anikoto-api": {
        target: "https://anikotoapi.site",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/anikoto-api/, ""),
      },
    },
  },
})
