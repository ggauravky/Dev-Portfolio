// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The static 404's hidden note (D-164). Vercel serves dist/404.html (a real
// HTTP 404, no React) for unmatched URLs. This runs after `vite build` and:
//   1. builds src/eggs/found/static404.js on its own (a separate Rollup graph,
//      so the app's chunking is untouched), hashed because /assets/*.js is
//      cached as immutable;
//   2. links the entry into dist/404.html with one external module script
//      (CSP script-src 'self'; no inline script, so no new hash).
//   3. writes the page list there, so it can name the closest page.

import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { pageList } from '../src/lib/pageList.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const page = path.join(dist, '404.html')
const MAX_ENTRY_BYTES = 8 * 1024
const MAX_TOTAL_BYTES = 24 * 1024

const fail = (message) => {
    console.error(`build-404-egg: ${message}`)
    process.exit(1)
}

const result = await build({
    configFile: false,
    root,
    logLevel: 'warn',
    publicDir: false,
    build: {
        outDir: dist,
        emptyOutDir: false,
        copyPublicDir: false,
        target: 'es2020',
        minify: true,
        modulePreload: false,
        reportCompressedSize: false,
        rollupOptions: {
            input: path.join(root, 'src/eggs/found/static404.js'),
            // motion.js imports React for its hooks; nothing here uses them,
            // so unused imports must not be kept for their side effects.
            treeshake: { moduleSideEffects: false },
            output: {
                format: 'es',
                entryFileNames: 'assets/found-[hash].js',
                chunkFileNames: 'assets/found-[hash].js',
                banner: '/* (c) 2026 Gaurav Kumar Yadav. All Rights Reserved. https://ggauravky.vercel.app */',
            },
        },
    },
})

const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output)
const chunks = outputs.filter((o) => o.type === 'chunk')
const entry = chunks.find((c) => c.isEntry)
if (!entry) fail('no entry chunk was produced')

const total = chunks.reduce((sum, c) => sum + Buffer.byteLength(c.code), 0)
if (chunks.some((c) => /react|__SECRET_INTERNALS|useState/.test(c.code))) fail('React leaked into the static 404 bundle')
if (Buffer.byteLength(entry.code) > MAX_ENTRY_BYTES) fail(`entry is ${Buffer.byteLength(entry.code)} B (limit ${MAX_ENTRY_BYTES})`)
if (total > MAX_TOTAL_BYTES) fail(`bundle is ${total} B (limit ${MAX_TOTAL_BYTES})`)

const html = readFileSync(page, 'utf8')
const tag = `<script type="module" src="/${entry.fileName}"></script>`
const cleaned = html.replace(/\s*<script type="module" src="\/assets\/found-[\w-]+\.js"><\/script>/g, '')
if (!cleaned.includes('</body>')) fail('dist/404.html has no </body>')
const slot = /(<script type="application\/json" id="pages">)[\s\S]*?(<\/script>)/
if (!slot.test(cleaned)) fail('dist/404.html has no page list')
const pages = JSON.stringify(pageList()).replace(/</g, '\\u003c')
writeFileSync(page, cleaned.replace(slot, (_, open, close) => open + pages + close).replace('</body>', `    ${tag}\n  </body>`))

console.log(`build-404-egg: ${chunks.length} chunks, ${total} B; linked /${entry.fileName} into dist/404.html`)
