// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
//
// Two virtual modules with the results of src/components/home/homeData.ts as
// plain data. Home then ships a few titles instead of every project, post and
// journey entry (D-224).
//   virtual:home-data        what Home shows
//   virtual:post-index       the notes without their text (Blog, Journey)
//   virtual:search-index     every search entry, fetched when search opens (D-237)
//   virtual:skill-projects   the skill preview cards, fetched when one opens
import { readdirSync } from 'node:fs'
import path from 'node:path'

const MODULES = {
    'virtual:home-data': {
        run: (module) => module.homeData(),
        isWhole: (data) => data.selected.length === 4 && data.posts.length > 0 && data.journey.length > 0 && data.skillGroups.length > 0,
    },
    'virtual:search-index': {
        from: '/src/data/commandRegistry.js',
        run: (module) => module.getAllCommands(),
        isWhole: (data) => ['page', 'project', 'blog', 'social'].every((kind) => data.some((entry) => entry.id.startsWith(`${kind}-`))),
    },
    'virtual:skill-projects': {
        run: (module) => module.skillProjects(),
        isWhole: (data) => Object.keys(data.skills).length > 0,
    },
    'virtual:post-index': {
        run: (module) => module.postIndex(),
        isWhole: (data) => data.posts.length > 0 && data.categories.length > 0,
    },
}
const HOME = '/src/components/home/homeData.ts'
const SOURCES = ['src/data', 'src/data/blogs']

export default function homeData() {
    let devServer = null
    return {
        name: 'home-data',
        configureServer(server) { devServer = server },
        resolveId: (id) => (id in MODULES ? `\0${id}` : null),
        async load(id) {
            const found = id.startsWith('\0') ? MODULES[id.slice(1)] : null
            if (!found) return null
            // Imported here: build-server.js needs this plugin too.
            const { runModule } = await import('./build-server.js')
            const data = await runModule(devServer, found.from || HOME, found.run)
            if (!found.isWhole(data)) throw new Error(`${id.slice(1)}: a section came out empty`)
            for (const dir of SOURCES) {
                for (const file of readdirSync(dir)) {
                    if (/\.(js|ts|json)$/.test(file)) this.addWatchFile(path.resolve(dir, file))
                }
            }
            return `export default ${JSON.stringify(data)}`
        },
    }
}
