// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The 404: `npm run test:notfound`. Which page a mistyped address points to,
// and that the static page and the in-app page say the same.

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { closestPage, readablePath } from '../src/lib/closestPage.ts'
import { pageList } from '../src/lib/pageList.js'
import { allRouteSeo } from '../src/lib/seoRoutes.js'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const pages = pageList()
const closest = (path) => closestPage(path, pages)?.path ?? null

test('a mistyped address finds its page', () => {
    for (const [typed, expected] of [
        ['/porjects', '/projects'], ['/project', '/projects'], ['/Blog/', '/blog'], ['/blogs', '/blog'],
        ['/about.html', '/about'], ['/servces', '/services'], ['/cv', '/resume.pdf'], ['/portfolio', '/projects'],
        ['/instax', '/projects/instax'], ['/project/instax', '/projects/instax'], ['/projects/insta-x', '/projects/instax'],
        ['/blog/mcp', '/blog/what-is-mcp'], ['/projects/zzzzqq', '/projects'], ['/blog/zzzzqq', '/blog'],
    ]) assert.equal(closest(typed), expected, typed)
})

test('an address like nothing here gets no guess', () => {
    for (const typed of ['/', '/x', '/wp-admin/setup.php', '/zzzzqqqq', '/%E0%A4%A', '/.env']) assert.equal(closest(typed), null, typed)
})

test('the shown address is readable and short', () => {
    assert.equal(readablePath('/a%20b'), '/a b')
    assert.equal(readablePath('/%E0%A4%A'), '/%E0%A4%A')
    assert.equal(readablePath(`/${'a'.repeat(500)}`).length, 120)
})

test('every page it can suggest exists', () => {
    const routes = new Set(allRouteSeo().map(([path]) => path))
    for (const { path } of pages) assert.ok(routes.has(path) || existsSync(new URL(`../public${path}`, import.meta.url)), path)
})

test('the static page and the in-app page match', () => {
    const html = read('public/404.html')
    const app = read('src/pages/NotFound.tsx')
    for (const text of ['No page at this address.', 'It may have moved, or the link has a typo.']) {
        assert.ok(html.includes(text) && app.includes(text), text)
    }
    const routes = new Set(allRouteSeo().map(([path]) => path))
    for (const [, href] of html.matchAll(/<a class="quiet" href="(\/[^"#]*)"/g)) {
        assert.ok(routes.has(href) || existsSync(new URL(`../public${href}`, import.meta.url)), `dead link ${href}`)
    }
    for (const [, d] of app.matchAll(/<path d="([^"]+)"/g)) assert.ok(html.includes(d), 'the thread differs')
})

test('nothing sends unknown addresses to the app', () => {
    const { rewrites } = JSON.parse(read('vercel.json'))
    for (const { source, destination } of rewrites) {
        const catchAll = /^\/(\(\.\*\)|:path\*|:\w+)$/.test(source)
        assert.ok(!catchAll && destination !== '/index.html' || source === '/', `${source} -> ${destination}`)
    }
})
