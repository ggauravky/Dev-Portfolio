// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The case study of this website (D-241) must match what the code does.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DEFAULT_PROVIDER_ORDER } from '../lib/chat/config.js'
import { loadIndex } from '../lib/chat/handler.js'
import { analyse } from '../lib/chat/router.js'
import { chat, studyPieces, system, walks } from '../src/data/portfolioStudy.ts'

const stepIds = chat.steps.map(({ id }) => id)

test('every sample question follows real steps, in order, to an answer', () => {
    for (const { id, path } of walks) {
        const places = path.map(([step]) => stepIds.indexOf(step))
        assert.ok(!places.includes(-1), id)
        assert.deepEqual(places, [...places].sort((a, b) => a - b), id)
        assert.equal(path.at(-1)[0], 'answer', id)
    }
})

test('the assistant really takes the path the page shows', () => {
    const index = loadIndex()
    const op = { data: 'structured', model: 'answer', refused: 'reply' }
    for (const { id, question } of walks) {
        assert.equal(analyse({ question, turns: [], index, now: Date.now(), page: null }).op, op[id], question)
    }
})

test('the first AI provider is the one the page names', () => {
    assert.deepEqual([...DEFAULT_PROVIDER_ORDER], ['groq', 'gemini'])
})

test('every part of the system drawing exists', () => {
    for (const { through, ends } of system.paths) for (const id of [...through, ...ends]) assert.ok(system.nodes[id], id)
})

test('the public text gives away no limit, key, setting or private address', () => {
    const text = JSON.stringify([studyPieces(), walks])
    assert.doesNotMatch(text, /\b\d+\s*(?:\/|per|a)\s*(?:minute|hour|day)|[A-Z]{3,}_[A-Z]|\/api\/|\/backend|onrender|webhook|x-[a-z]+-/)
})

test('other pages do not load the diagrams', () => {
    const page = readFileSync(new URL('../src/pages/ProjectDetail.tsx', import.meta.url), 'utf8')
    assert.doesNotMatch(page, /from '.*(?:projects\/study|data\/portfolioStudy)'/)
})
