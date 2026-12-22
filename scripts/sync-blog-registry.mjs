// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The API only accepts support for articles that exist (D-193). It is deployed
// without src/, so it reads this generated slug → title list.
//
//   node scripts/sync-blog-registry.mjs          write backend/data/blogRegistry.json
//   node scripts/sync-blog-registry.mjs --check  no writes; exit 1 on drift (build gate)

import fs from 'node:fs'
import { archivedBlogsData } from '../src/data/archivedBlogsData.js'
import { getBlogBySlug, getPublicBlogs } from '../src/data/blogsData.js'

const target = new URL('../backend/data/blogRegistry.json', import.meta.url)
const slugs = [...new Set([...getPublicBlogs(), ...archivedBlogsData].map((blog) => blog.slug))].sort()
const next = `${JSON.stringify(Object.fromEntries(slugs.map((slug) => [slug, getBlogBySlug(slug).title])), null, 2)}\n`
const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replaceAll('\r\n', '\n') : ''

if (current === next) console.log(`sync-blog-registry: ${slugs.length} articles match the site data`)
else if (process.argv.includes('--check')) {
    console.error('sync-blog-registry: backend/data/blogRegistry.json is out of date (run: node scripts/sync-blog-registry.mjs)')
    process.exit(1)
} else {
    fs.writeFileSync(target, next)
    console.log(`sync-blog-registry: wrote ${slugs.length} articles`)
}
