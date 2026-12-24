// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Runs a source module at build time, for the plugins that need its result
// (home-shell.js, home-data.js). Dev uses the running server; a build starts a
// throwaway one.
import react from '@vitejs/plugin-react'
import { defaultExternalConditions, defaultServerConditions } from 'vite'
import homeData from './home-data.js'

// React Router 7's "node" export is CommonJS unless the module-sync condition
// picks its ESM build. Vite does not add its own conditions to a custom list.
export const SSR = {
    resolve: {
        conditions: [...defaultServerConditions, 'module-sync'],
        externalConditions: defaultExternalConditions, // includes 'module-sync'
    },
}

export async function runModule(devServer, id, use) {
    let server = devServer
    if (!server) {
        const { createServer } = await import('vite')
        server = await createServer({
            configFile: false,
            root: process.cwd(),
            logLevel: 'error',
            appType: 'custom',
            plugins: [react(), homeData()],
            server: { middlewareMode: true, hmr: false, ws: false },
            optimizeDeps: { noDiscovery: true, include: [] },
            ssr: SSR,
        })
    }
    try {
        return use(await server.ssrLoadModule(id))
    } finally {
        if (!devServer) await server.close()
    }
}
