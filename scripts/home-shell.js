// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// The first paint of Home (D-044, D-208). Fills the <!-- home-shell --> marker
// in index.html with the real HomeTop component rendered to static HTML, so the
// page shows before any script and there is one source of markup. Dev uses the
// running server; the build starts a throwaway one.
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import { SSR, runModule } from './build-server.js'

const MARK = '<!-- home-shell -->'
// The header of every page (D-250), after the shell so checks still find the shell first.
const HEADER_MARK = '<!-- header-shell -->'
const ARRIVAL_MARK = '<!-- page-arrival -->'
const arrivalScript = () => `<script>${transformSync(readFileSync(new URL('../src/lib/pageArrival.js', import.meta.url), 'utf8'), { minify: true, charset: 'utf8' }).code.trim()}</script>`

export default function homeShell() {
    let devServer = null
    return {
        name: 'home-shell',
        config: () => ({ ssr: SSR }),
        configureServer(server) { devServer = server },
        transformIndexHtml: {
            order: 'pre',
            async handler(html) {
                if (!html.includes(MARK)) return html
                const { home, header } = await runModule(devServer, '/src/components/home/homeShell.tsx', (module) => ({ home: module.renderHomeShell(), header: module.renderHeaderShell() }))
                if (!home.includes('id="home-title"')) throw new Error('home-shell: render produced no heading')
                if (!header.includes('id="site-header"')) throw new Error('home-shell: render produced no header')
                return html.replace(MARK, () => home).replace(HEADER_MARK, () => header).replace(ARRIVAL_MARK, arrivalScript)
            },
        },
    }
}
