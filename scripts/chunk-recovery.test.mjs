// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// A file of the app that can't be fetched (D-237): an old tab reloads once,
// never in a loop, and optional parts never take the page down.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RETRY_MS, isChunkError, reloadOnce } from '../src/lib/chunkRecovery.js'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('each browser’s wording counts as a missing file; other errors don’t', () => {
    for (const text of [
        'Failed to fetch dynamically imported module: https://x/assets/a.js', // Chrome
        'error loading dynamically imported module: https://x/assets/a.js', // Firefox
        'Importing a module script failed.', // Safari
    ]) assert.equal(isChunkError(new TypeError(text)), true, text)
    assert.equal(isChunkError(new TypeError('x is not a function')), false)
    assert.equal(isChunkError(undefined), false)
})

test('one reload, then none for a while; never offline or without storage', () => {
    const kept = new Map()
    const store = () => ({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) })
    let reloads = 0
    const go = (options) => reloadOnce({ reload: () => { reloads += 1 }, store, online: true, ...options })
    assert.equal(go({ now: 1e9 }), true)
    assert.equal(go({ now: 1e9 + 5000 }), false)
    assert.equal(go({ now: 1e9 + RETRY_MS + 1 }), true, 'a later deploy recovers too')
    assert.equal(go({ now: 9e9, online: false }), false)
    assert.equal(go({ now: 9e9, leaving: true }), false, 'the visitor has already clicked away')
    assert.equal(go({ now: 9e9, store: () => { throw new Error('blocked') } }), false)
    assert.equal(reloads, 2)
})

test('the search, the Ask button and the skill card can fail without the page', () => {
    assert.match(read('src/App.jsx'), /<Optional onFail=\{searchFailed\}>/)
    assert.match(read('src/components/chat/ChatHost.tsx'), /<Optional><Suspense/)
    assert.match(read('src/components/home/HomeSkills.tsx'), /<Optional><Suspense/)
})
