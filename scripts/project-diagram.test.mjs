// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The project drawings: both layouts hold the same arrows, and the dot follows them.
import test from 'node:test'
import assert from 'node:assert/strict'
import { projectDiagrams } from '../src/data/projectDiagrams.ts'
import { booking, chat, system } from '../src/data/portfolioStudy.ts'
import { edgePoints, flowOf, layout, timeline } from '../src/lib/diagram.ts'

const all = { ...projectDiagrams, system: system.diagram, chat: chat.diagram, booking: booking.diagram }
const name = ([from, to]) => `${from}-${to}`

for (const [id, diagram] of Object.entries(all)) {
    test(`${id}: the phone drawing has the same boxes and arrows, none on top of another`, () => {
        assert.deepEqual(diagram.narrow.edges.map(name).sort(), diagram.edges.map(name).sort())
        assert.deepEqual(Object.keys(diagram.narrow.places).sort(), Object.keys(diagram.nodes).sort())
        assert.equal(new Set(Object.values(diagram.narrow.places).map(String)).size, Object.keys(diagram.nodes).length)
    })

    test(`${id}: no arrow runs through a box`, () => {
        for (const narrow of [false, true]) {
            const { edges, at, nodeW, nodeH } = layout(diagram, narrow)
            for (const edge of edges) {
                const points = edgePoints(diagram, edge, narrow)
                for (const box of Object.keys(diagram.nodes)) {
                    const { x, y } = at(box)
                    for (let i = 1; i < points.length; i += 1) for (let step = 1; step < 40; step += 1) {
                        const [px, py] = [0, 1].map((axis) => points[i - 1][axis] + (points[i][axis] - points[i - 1][axis]) * step / 40)
                        assert.ok(!(px > x + 1 && px < x + nodeW - 1 && py > y + 1 && py < y + nodeH - 1), `${narrow ? 'phone' : 'wide'}: ${name(edge)} crosses ${box}`)
                    }
                }
            }
        }
    })

    test(`${id}: the dot shows every arrow, and its keyframes are in order`, () => {
        const shown = new Set(flowOf(diagram).flatMap((path) => path.slice(1).map((to, i) => `${path[i]}-${to}`)))
        const missing = diagram.edges.map(name).filter((edge) => !shown.has(edge))
        // Voice input is another way to type, not a path of its own.
        assert.deepEqual(missing, id === 'kanoon-mate' ? ['app-speech'] : [])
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
    assert.deepEqual(projectDiagrams['kanoon-mate'].flow.map((path) => path[2]), ['pdf', 'ocr', 'help'])
    assert.equal(projectDiagrams.taptrail.key, 'route')
    assert.equal(projectDiagrams.taptrail.flow[0].at(-1), 'destination')
    assert.equal(projectDiagrams.taptrail.flow.at(-1).at(-1), 'stats')
})
