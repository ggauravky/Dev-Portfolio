// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import assert from 'node:assert/strict'
import test from 'node:test'
import { routeShellMarkup } from './route-shells.js'
import { shellContentProblems } from './seo-shell-content.mjs'

test('the recruiter shell shows the latest role and completed internship period', () => {
    const shell = routeShellMarkup('/recruiter')
    const role = shell.match(/<dt>Latest role<\/dt><dd>([^<]+)<span[^>]*>([^<]+)<\/span><\/dd>/)
    assert.ok(role, 'the Latest role fact must include a role and period')
    assert.equal(role[1], 'FullStack Developer Intern, Ashoksoft Technologies')
    assert.equal(role[2], 'August – November 2026, completed')
    assert.doesNotMatch(shell, /<dt>Current role<\/dt>/)
})

test('shell content checks catch missing and invalid text without flagging programming terms', () => {
    assert.deepEqual(shellContentProblems('<main><h1>Notes</h1><p class="pg-lede">JavaScript distinguishes null from undefined.</p><pre><code>undefined</code></pre></main>'), [])
    assert.match(shellContentProblems('<main><h1>Notes</h1><p class="pg-lede"></p><dd>undefined<span>null</span></dd></main>').join('\n'), /empty.*pg-lede[\s\S]*placeholder/i)
    assert.match(shellContentProblems('').join('\n'), /missing/i)
})
