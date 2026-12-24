// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// `virtual:home-data`: the result of src/components/home/homeData.ts as plain
// data. Home then ships a few titles instead of every project, post and
// journey entry (D-224).
import { readdirSync } from 'node:fs'
import path from 'node:path'

const ID = 'virtual:home-data'
const RESOLVED = `\0${ID}`
const SOURCES = ['src/data', 'src/data/blogs']

export default function homeData() {
    let devServer = null
    return {
        name: 'home-data',
        configureServer(server) { devServer = server },
        resolveId: (id) => (id === ID ? RESOLVED : null),
        async load(id) {
            if (id !== RESOLVED) return null
            // Imported here: build-server.js needs this plugin too.
            const { runModule } = await import('./build-server.js')
            const data = await runModule(devServer, '/src/components/home/homeData.ts', (module) => module.homeData())
            if (data.selected.length !== 4 || data.posts.length === 0 || data.journey.length === 0) {
                throw new Error('home-data: a Home section came out empty')
            }
            for (const dir of SOURCES) {
                for (const file of readdirSync(dir)) {
                    if (/\.(js|ts|json)$/.test(file)) this.addWatchFile(path.resolve(dir, file))
                }
            }
            return `export default ${JSON.stringify(data)}`
        },
    }
}
