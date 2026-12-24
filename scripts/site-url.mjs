// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// One setting for the site's address: "url" in src/lib/site.json.
//
//   node scripts/site-url.mjs          rewrites the old address to the new one in every
//                                      tracked file that has to spell it out (first build step)
//   node scripts/site-url.mjs --check  no writes; exit 1 when a file still has the old one
//
// "written" is the address those files carry now. Change only "url".
// Not touched: docs (history), the backend (its address is an environment
// variable on Render), gauravData.json (the copyright trap) and the assistant's
// knowledge base, whose index has to be rebuilt with `npm run chat:index`.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SETTING = path.join(root, 'src/lib/site.json')
const SKIP = /^(docs|backend|launch-video)\/|gauravData\.json$|^lib\/chat\/(knowledge-base|corpus-index)\.json$|^src\/lib\/site\.json$/
const TEXT = /\.(js|jsx|mjs|ts|tsx|json|html|txt|xml|md|webmanifest)$|_redirects$/

const site = JSON.parse(fs.readFileSync(SETTING, 'utf8'))
const valid = (value) => { try { return new URL(value).origin === value && value.startsWith('https://') } catch { return false } }
for (const key of ['url', 'written']) {
    if (!valid(site[key])) { console.error(`site-url: "${key}" in src/lib/site.json must be an https origin without a trailing slash, got "${site[key]}"`); process.exit(1) }
}

/** Replaces the old origin, and its bare host name, but never a longer host that contains it. */
export function moveOrigin(text, from, to) {
    const host = (origin) => new URL(origin).host.replace(/\./g, '\\.')
    return text.replace(new RegExp(`(?<![\\w.-])${host(from)}(?![\\w-]|\\.\\w)`, 'g'), new URL(to).host)
}

if (site.url === site.written) {
    console.log(`site-url: ${site.url}`)
} else {
    let files
    try {
        files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n')
    } catch {
        console.error('site-url: the address changed, but git is not available to list the files. Run it on your own computer and commit the result.')
        process.exit(1)
    }
    const changed = []
    for (const name of files.filter((f) => f && TEXT.test(f) && !SKIP.test(f))) {
        const file = path.join(root, name)
        if (!fs.existsSync(file)) continue
        const before = fs.readFileSync(file, 'utf8')
        const after = moveOrigin(before, site.written, site.url)
        if (after === before) continue
        changed.push(name)
        if (!process.argv.includes('--check')) fs.writeFileSync(file, after)
    }
    if (process.argv.includes('--check')) {
        console.error(`site-url: ${changed.length} files still use ${site.written}. Run: node scripts/site-url.mjs`)
        process.exit(1)
    }
    fs.writeFileSync(SETTING, `${JSON.stringify({ url: site.url, written: site.url }, null, 4)}\n`)
    console.log(`site-url: ${site.written} is now ${site.url} in ${changed.length} files. Still to do: npm run chat:index, and the backend's address on Render.`)
}
