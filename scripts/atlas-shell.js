// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Home shell, atlas half (D-181). index.html carries a hand-written hero shell
// (D-044) that paints before any JS; the atlas beside it used to stay empty
// until the app mounted. This fills the <!-- atlas-shell --> marker with the
// real <Atlas> component rendered to static HTML (src/components/home/hero/
// atlasShell.jsx), so there is one source of markup and nothing to keep in
// step by hand. Dev uses the running server; the build starts a throwaway one.
import react from '@vitejs/plugin-react'
import { defaultExternalConditions, defaultServerConditions } from 'vite'

const MARK = '<!-- atlas-shell -->'
// React Router 7's "node" export is CommonJS unless the module-sync condition
// picks its ESM build. Only this plugin uses SSR, so the setting touches
// nothing else; it goes on the dev server (config hook) and the build's
// throwaway server alike.
// Vite 6+ no longer adds its own conditions to a custom list, so spread them in.
const SSR = {
    resolve: {
        conditions: [...defaultServerConditions, 'module-sync'],
        externalConditions: defaultExternalConditions, // includes 'module-sync'
    },
}
const ENTRY = '/src/components/home/hero/atlasShell.jsx'

export default function atlasShell() {
    let devServer = null
    return {
        name: 'atlas-shell',
        config: () => ({ ssr: SSR }),
        configureServer(server) { devServer = server },
        transformIndexHtml: {
            order: 'pre',
            async handler(html) {
                if (!html.includes(MARK)) return html
                let server = devServer
                const temporary = !server
                if (temporary) {
                    const { createServer } = await import('vite')
                    server = await createServer({
                        configFile: false,
                        root: process.cwd(),
                        logLevel: 'error',
                        appType: 'custom',
                        plugins: [react()],
                        server: { middlewareMode: true, hmr: false, ws: false },
                        optimizeDeps: { noDiscovery: true, include: [] },
                        ssr: SSR,
                    })
                }
                try {
                    const { renderAtlasShell } = await server.ssrLoadModule(ENTRY)
                    const markup = renderAtlasShell()
                    if (!markup.includes('class="atlas"')) throw new Error('atlas-shell: render produced no atlas')
                    return html.replace(MARK, markup)
                } finally {
                    if (temporary) await server.close()
                }
            },
        },
    }
}
