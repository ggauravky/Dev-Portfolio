// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The project drawings: both layouts are drawn from the same data, nothing
// lies on top of anything else, and the dot follows the arrows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { projectDiagrams } from '../src/data/projectDiagrams.ts'
import { booking, chat, system } from '../src/data/portfolioStudy.ts'
import { projectsData } from '../src/data/projectsData.js'
import { drawing, flowOf, timeline } from '../src/lib/diagram.ts'

const study = { system: system.diagram, chat: chat.diagram, booking: booking.diagram }
const all = { ...projectDiagrams, ...study }
const name = ({ from, to }) => `${from}-${to}`
const edgesOf = (diagram) => diagram.edges.map(([from, to]) => `${from}-${to}`)

// JetBrains Mono: every letter is 0.6 of the size. Sizes: pages/ProjectDetail.css.
const LETTER = { wide: { name: 7.2, small: 6 }, phone: { name: 7.8, small: 6.6 } }
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

test('every project has a drawing, and this site has its own three', () => {
    assert.deepEqual(projectsData.map(({ slug }) => slug).filter((slug) => !projectDiagrams[slug]), ['dev-portfolio'])
    // The accent is only for a part of another kind.
    assert.ok(Object.values(projectDiagrams).filter(({ key }) => key).length <= 6)
})

for (const [id, diagram] of Object.entries(all)) {
    test(`${id}: every box is on the phone drawing once, and every arrow joins two boxes`, () => {
        const names = Object.keys(diagram.nodes)
        assert.deepEqual(diagram.stack.flat().sort(), [...names].sort())
        for (const [from, to] of diagram.edges) assert.ok(diagram.nodes[from] && diagram.nodes[to], `${from}-${to}`)
        for (const box of names) assert.ok(diagram.edges.some(([from, to]) => from === box || to === box), box)
        if (diagram.key) assert.ok(diagram.nodes[diagram.key])
        if (!study[id]) for (const [from, to, label] of diagram.edges) assert.ok(label, `${from}-${to} has no words`)
    })

    for (const size of ['wide', 'phone']) test(`${id}, ${size}: no arrow or word is on top of anything, and every text fits`, () => {
        const { edges, boxes, boxHeight, width, height } = drawing(diagram, size === 'phone')
        const letter = LETTER[size]
        for (const [box, { x, y, width: w }] of Object.entries(boxes)) {
            const [, , title, role] = diagram.nodes[box]
            assert.ok(title.length * letter.name <= w - 6, `"${title}" is too long`)
            assert.ok(role.length * letter.small <= w - 6, `"${role}" is too long`)
            assert.ok(x >= 0 && y >= 0 && x + w <= width && y + boxHeight <= height, `${box} is outside`)
        }
        const words = edges.filter(({ label }) => label).map((edge) => {
            const { text, x, y, anchor } = edge.label
            const long = text.length * letter.small
            const left = anchor === 'start' ? x : anchor === 'end' ? x - long : x - long / 2
            return { edge: name(edge), text, left, right: left + long, top: y - 8, bottom: y + 2 }
        })
        for (const [i, word] of words.entries()) {
            assert.ok(word.left >= 0 && word.right <= width && word.top >= 0, `"${word.text}" is outside`)
            for (const [box, { x, y, width: w }] of Object.entries(boxes)) assert.ok(!overlap(word, { left: x, right: x + w, top: y, bottom: y + boxHeight }), `"${word.text}" is on ${box}`)
            for (const other of words.slice(i + 1)) assert.ok(!overlap(word, other), `"${word.text}" is on "${other.text}"`)
        }
        for (const edge of edges) for (let i = 1; i < edge.points.length; i += 1) for (let step = 1; step < 40; step += 1) {
            const [px, py] = [0, 1].map((axis) => edge.points[i - 1][axis] + (edge.points[i][axis] - edge.points[i - 1][axis]) * step / 40)
            for (const [box, { x, y, width: w }] of Object.entries(boxes)) assert.ok(!(px > x + 1 && px < x + w - 1 && py > y + 1 && py < y + boxHeight - 1), `${name(edge)} crosses ${box}`)
            for (const word of words) assert.ok(word.edge === name(edge) || !(px > word.left && px < word.right && py > word.top && py < word.bottom), `${name(edge)} crosses "${word.text}"`)
        }
    })

    test(`${id}: the dot shows every arrow, and its keyframes are in order`, () => {
        const shown = new Set(flowOf(diagram).flatMap((path) => path.slice(1).map((to, i) => `${path[i]}-${to}`)))
        const missing = edgesOf(diagram).filter((edge) => !shown.has(edge))
        assert.deepEqual(missing, [])
        for (const narrow of [false, true]) {
            const { duration, dot, boxes } = timeline(diagram, narrow)
            assert.ok(duration > 3000 && duration < 45000, String(duration))
            for (const frames of [dot, ...Object.values(boxes)]) {
                frames.forEach(({ offset }, i) => assert.ok(offset >= (frames[i - 1]?.offset ?? 0) && offset <= 1, `${id} frame ${i}`))
            }
        }
    })
}

test('the two drawings with a set order', () => {
    assert.deepEqual(projectDiagrams['kanoon-mate'].flow.map((path) => path[1]), ['api', 'pdf', 'ocr', 'model', 'speech'])
    assert.equal(projectDiagrams.taptrail.key, 'route')
    assert.equal(projectDiagrams.taptrail.flow[0].at(-1), 'destination')
    assert.equal(projectDiagrams.taptrail.flow.at(-1).at(-1), 'stats')
})
