// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import assert from 'node:assert/strict'
import test from 'node:test'
import { routeShellMarkup } from './route-shells.js'
import { shellContentProblems } from './seo-shell-content.mjs'

test('removed pages have no shell, and an article opens with its text, not a cover image', () => {
    assert.equal(routeShellMarkup('/recruiter'), '')
    assert.equal(routeShellMarkup('/contact'), '')
    const article = routeShellMarkup('/blog/what-is-mcp')
    assert.match(article, /<h1>/)
    assert.doesNotMatch(article, /<figure|images\/blogs/)
})

test('shell content checks catch missing and invalid text without flagging programming terms', () => {
    assert.deepEqual(shellContentProblems('<main><h1>Notes</h1><p class="pg-lede">JavaScript distinguishes null from undefined.</p><pre><code>undefined</code></pre></main>'), [])
    assert.match(shellContentProblems('<main><h1>Notes</h1><p class="pg-lede"></p><dd>undefined<span>null</span></dd></main>').join('\n'), /empty.*pg-lede[\s\S]*placeholder/i)
    assert.match(shellContentProblems('').join('\n'), /missing/i)
})
