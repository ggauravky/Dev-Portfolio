import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import { viteObfuscateFile } from "vite-plugin-obfuscator";
import routeShells from "./scripts/route-shells.js";
import routeHeads from "./scripts/route-heads.js";
import homeData from "./scripts/home-data.js";
import homeShell from "./scripts/home-shell.js";

// vite-plugin-obfuscator obfuscates every chunk in the bundle. Pass it a view of
// the bundle without third-party chunks (it mutates the chunk objects in place).
// The plugin still declares the hook as `enforce`/`transform`, which Vite 7
// removed, so it is re-declared here as `order`/`handler`.
const THIRD_PARTY_CHUNK = /^assets\/vendor-/;
function obfuscateOwnChunks(options) {
  const plugin = viteObfuscateFile(options);
  const transform = plugin.transformIndexHtml.transform;
  plugin.transformIndexHtml = {
    order: "post",
    handler(html, ctx) {
      if (!ctx?.bundle) return html;
      const bundle = Object.fromEntries(
        Object.entries(ctx.bundle).filter(([name]) => !THIRD_PARTY_CHUNK.test(name)),
      );
      return transform(html, { ...ctx, bundle });
    },
  };
  return plugin;
}
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

// ── Copyright banner stamped onto every compiled JS chunk ──────────────────
// Runs in writeBundle (truly last step, after obfuscation) so it is never
// stripped by the obfuscator pass.
const BANNER =
  "/*! \u00a9 2026 Gaurav Kumar Yadav \u2014 All Rights Reserved." +
  " Unauthorized use prohibited." +
  " https://github.com/ggauravky/Dev-Portfolio/blob/main/LICENSE */\n";

function copyrightBannerPlugin() {
  return {
    name: "copyright-banner",
    apply: "build",
    enforce: "post",
    writeBundle(options, bundle) {
      const outDir = options.dir || "dist";
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type !== "chunk") continue;
        const filePath = join(outDir, fileName);
        try {
          const content = readFileSync(filePath, "utf8");
          // Avoid double-stamping on incremental builds
          if (!content.startsWith("/*!")) {
            writeFileSync(filePath, BANNER + content, "utf8");
          }
        } catch {
          // Chunk file may not exist in certain edge cases - skip safely
        }
      }
    },
  };
}

// /backend goes to the local Express API, as api/backend.js does on Vercel (D-194).
const devProxy = {
  "/api/chat": "http://localhost:8787",
  "^/backend/": { // not /backend-development, which is a page
    target: process.env.BACKEND_DEV_URL || "http://127.0.0.1:5000",
    rewrite: (path) => path.replace(/^\/backend/, ""),
  },
};

// https://vitejs.dev/config/
export default defineConfig({
  // Dev only: /api/chat goes to the local harness (`npm run chat:dev`, :8787).
  // In production it is the same-origin Vercel function.
  server: { proxy: devProxy },
  preview: { proxy: devProxy },
  plugins: [
    // Pre-JS header shells for /projects and /projects/:slug (D-057).
    routeShells(),
    // Per-route <head> (title, canonical, OG, JSON-LD) prerendered into dist/<route>/index.html.
    routeHeads(),
    // The first paint of Home, rendered from the real component.
    homeData(),
    homeShell(),
    react(),
    visualizer({
      open: false,
      gzipSize: true,
      brotliSize: true,
      // Outside dist/ so the report is never deployed (it was public at /stats.html).
      filename: "build-stats/stats.html",
    }),
    // ── JavaScript obfuscation (production builds only) ──────────────────────
    // Transforms compiled JS chunks so variable names, strings, and control
    // flow become unreadable - making copy-paste of the built output useless.
    // Scoped to OUR source chunks only: the plugin has no exclude option, so
    // obfuscateOwnChunks hides the third-party `vendor` chunk from it (it was
    // being obfuscated too, ~2x its gzip size on the critical path, D-056).
    obfuscateOwnChunks({
      compact: true,
      // Encode string literals
      stringArray: true,
      stringArrayEncoding: [],
      stringArrayCallsTransform: true,
      stringArrayIndexShift: true,
      stringArrayRotate: true,
      stringArrayShuffle: true,
      stringArrayWrappersCount: 2,
      stringArrayWrappersChainedCalls: true,
      stringArrayThreshold: 0.75,
      // Rename identifiers to hex sequences (_0x1a2b)
      identifierNamesGenerator: "hexadecimal",
      // Fold number literals into expressions (1 → 0x1)
      numbersToExpressions: true,
      simplify: true,
      // Keep these OFF - they either bloat the bundle or break React
      controlFlowFlattening: false,
      deadCodeInjection: false,
      selfDefending: false,
      debugProtection: false,
      renameGlobals: false,
      transformObjectKeys: false,
      unicodeEscapeSequence: false,
      disableConsoleOutput: false, // keep our copyright console.log watermark
      log: false,
    }),
    // ── Stamp copyright banner AFTER obfuscation ─────────────────────────────
    copyrightBannerPlugin(),
  ],
  base: "/", // Ensure base path is set for production

  build: {
    outDir: "dist",
    assetsDir: "assets",
    copyPublicDir: true,
    target: "es2020", // modern syntax → smaller transforms, smaller bundles
    reportCompressedSize: false, // skip per-file gzip calculation → faster builds
    // One stylesheet, linked in <head>. The obfuscator strips Vite's preload map
    // for dynamic imports, so per-chunk CSS (the app boot chunk, lazy routes)
    // was never loaded; a single file also styles the Home hero shell (D-046).
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // React core and the toast library, shared by every route. Only these packages: a loose
          // `includes("react")` also swept lucide-react, radix and scroll-lock
          // into the boot path (D-056).
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|react-hot-toast|goober|prop-types)[\\/]/.test(id)) {
            return "vendor";
          }
          // Plain text and links that Home shows anyway: scrambling it hid nothing
          // and doubled its size (D-224).
          if (id.includes("virtual:home-data")) return "vendor-home-data";
          if (id.includes("virtual:skill-projects")) return "vendor-skill-projects";
          if (id.includes("virtual:post-index")) return "vendor-post-index";
          // Search: its entries and its list library load when it opens (D-237).
          if (id.includes("virtual:search-index")) return "vendor-search-index";
          if (/[\\/]node_modules[\\/]cmdk[\\/]/.test(id)) return "vendor-search-list";
          // Loaded by /login and My Activity only, and not obfuscated (D-256).
          if (/[\\/]node_modules[\\/]@simplewebauthn[\\/]/.test(id)) return "vendor-passkeys";
          // Loaded with the first protected request only, and not obfuscated (D-200).
          if (/[\\/]node_modules[\\/]botid[\\/]/.test(id)) return "vendor-botid";
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },

  // ── Build-time author constant ──────────────────────────────────────────────
  // __AUTHOR__ is replaced at compile time with a literal string that gets
  // baked into the bundle - grepping the dist/ for this string confirms origin.
  define: {
    __AUTHOR__: JSON.stringify('Gaurav Kumar Yadav | https://ggauravky.vercel.app | © 2026'),
  },

  // Note: console.* stripping removed so the copyright watermark in App.jsx
  // survives into the production bundle. The obfuscator above handles security.
  esbuild: {
    drop: ["debugger"],
  },

  publicDir: "public",
});
