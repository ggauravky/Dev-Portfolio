// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Keeps the hand-written machine-readable files (public/llms.txt,
// public/llms-full.txt and the /.well-known copy) in step with the site data,
// so AI crawlers and agents never read stale or contradictory facts.
//
//   node scripts/sync-ai-resources.mjs          copy public/llms.txt to
//                                               public/.well-known/llms.txt, then check
//   node scripts/sync-ai-resources.mjs --check  no writes; exit 1 on any drift (build gate)
//
// Checks: the /.well-known copy is identical; llms-full.txt lists every project
// and llms.txt/llms-full.txt every published post by its current title; neither
// links a URL marked unavailable in src/lib/linkStatus.js; the credential and
// current role match the Person JSON-LD in src/lib/seo.js.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { projectsData } from '../src/data/projectsData.js'
import { getPublishedBlogs } from '../src/data/blogsData.js'
import { unavailableLinksIn } from '../src/lib/linkStatus.js'
import { PERSON } from '../src/lib/seo.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const file = (p) => path.join(root, 'public', p)
const read = (p) => fs.readFileSync(file(p), 'utf8')
const check = process.argv.includes('--check')
const problems = []

const llms = read('llms.txt')
const wellKnown = '.well-known/llms.txt'
if (read(wellKnown) !== llms) {
    if (check) problems.push(`public/${wellKnown} differs from public/llms.txt (run: node scripts/sync-ai-resources.mjs)`)
    else { fs.writeFileSync(file(wellKnown), llms); console.log(`sync-ai-resources: wrote public/${wellKnown}`) }
}

const full = read('llms-full.txt')
for (const project of projectsData) {
    if (!full.includes(`/projects/${project.slug}`)) problems.push(`llms-full.txt does not link /projects/${project.slug}`)
}
for (const blog of getPublishedBlogs()) {
    for (const [name, text] of [['llms.txt', llms], ['llms-full.txt', full]]) {
        if (!text.includes(`/blog/${blog.slug}`)) problems.push(`${name} does not link /blog/${blog.slug}`)
        if (!text.includes(blog.title)) problems.push(`${name} does not carry the current title of /blog/${blog.slug}: "${blog.title}"`)
    }
}
for (const [name, text] of [['llms.txt', llms], ['llms-full.txt', full]]) {
    for (const url of unavailableLinksIn(text)) problems.push(`${name} links an unavailable URL: ${url}`)
    const credential = PERSON.hasCredential?.name
    if (credential && !text.includes(credential)) problems.push(`${name} does not name the credential "${credential}" (src/lib/seo.js PERSON)`)
    const employer = PERSON.worksFor?.name
    if (employer && !text.includes(employer)) problems.push(`${name} does not name the current employer "${employer}" (src/lib/seo.js PERSON)`)
}

if (problems.length) {
    console.error(`sync-ai-resources: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`)
    process.exit(1)
}
console.log('sync-ai-resources: llms.txt, llms-full.txt and /.well-known/llms.txt match the site data')
