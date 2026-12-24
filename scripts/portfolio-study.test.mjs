// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The case study of this website (D-241) must match what the code does.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DEFAULT_PROVIDER_ORDER } from '../lib/chat/config.js'
import { chapters, chat, parts, studyPieces, tested } from '../src/data/portfolioStudy.ts'

const words = (text) => text.trim().split(/\s+/).length
const key = ([from, to]) => `${from}-${to}`

test('a drawing is small, whole, and the same on a phone', () => {
    for (const { id, diagram } of chapters) {
        const names = Object.keys(diagram.nodes)
        assert.ok(names.length <= 8, `${id}: ${names.length} boxes`)
        assert.ok(diagram.nodes[diagram.key], id)
        assert.ok(diagram.text.length > 80, id)
        for (const edges of [diagram.edges, diagram.narrow.edges]) for (const [from, to] of edges) assert.ok(diagram.nodes[from] && diagram.nodes[to], `${id}: ${from}-${to}`)
        assert.deepEqual(diagram.narrow.edges.map(key).sort(), diagram.edges.map(key).sort(), id)
        assert.deepEqual(Object.keys(diagram.narrow.places).sort(), names.sort(), id)
        for (const dashed of diagram.dashed ?? []) assert.ok(diagram.edges.map(key).includes(dashed), `${id}: ${dashed}`)
        // Every box is on some arrow.
        for (const name of names) assert.ok(diagram.edges.flatMap(([from, to]) => [from, to]).includes(name), `${id}: ${name}`)
    }
})

test('the notes under a drawing stay short', () => {
    for (const { id, points } of chapters) {
        assert.ok(points.length <= 3, id)
        for (const point of points) assert.ok(words(point) < 15, `${id}: ${point}`)
    }
})

test('the numbers are real counts', () => {
    for (const { count, label } of tested.numbers) assert.ok(Number.isInteger(count) && count > 0, `${label}: run npm run study:counts`)
})

test('every item in "Why I built it" has a place to go', () => {
    assert.equal(parts.length, 5)
    for (const { href, title } of parts) assert.match(href, /^(\/|#)/, title)
})

test('the first AI provider is the one the page names', () => {
    assert.deepEqual([...DEFAULT_PROVIDER_ORDER], ['groq', 'gemini'])
    assert.match(JSON.stringify(chat.diagram.nodes), /Groq[\s\S]*Gemini/)
})

test('the public text gives away no limit, key, setting or private address', () => {
    const text = JSON.stringify([studyPieces(), chapters])
    assert.doesNotMatch(text, /\b\d+\s*(?:\/|per|a)\s*(?:minute|hour|day)|[A-Z]{3,}_[A-Z]|\/api\/|\/backend|onrender|webhook|x-[a-z]+-/)
})

test('other pages do not load the diagrams', () => {
    const page = readFileSync(new URL('../src/pages/ProjectDetail.tsx', import.meta.url), 'utf8')
    assert.doesNotMatch(page, /from '.*(?:projects\/study|data\/portfolioStudy)'/)
})
