// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// The first paint of Home (D-044, D-208). Fills the <!-- home-shell --> marker
// in index.html with the real HomeTop component rendered to static HTML, so the
// page shows before any script and there is one source of markup. Dev uses the
// running server; the build starts a throwaway one.
import { SSR, runModule } from './build-server.js'

const MARK = '<!-- home-shell -->'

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
                const markup = await runModule(devServer, '/src/components/home/homeShell.tsx', (module) => module.renderHomeShell())
                if (!markup.includes('id="home-title"')) throw new Error('home-shell: render produced no heading')
                return html.replace(MARK, () => markup)
            },
        },
    }
}
