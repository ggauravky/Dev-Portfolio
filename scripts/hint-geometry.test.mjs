// D-181: the About hint's arrow never crosses the heading or the paragraph,
// at any width, font size or wrap. Run: node --test scripts/hint-geometry.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { HINT, hintGeometry } from '../src/lib/hintGeometry.js'

// Sample the cubic and test every point (plus the arrowhead) against boxes.
const bez = (p0, p1, p2, p3, t) => {
    const u = 1 - t
    return {
        x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    }
}
const inside = (p, b) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom

// A deterministic pseudo-random sweep (no flaky seeds).
let seed = 7
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

function layout() {
    const width = 260 + rnd() * 700 // 320px phones to wide desktops (wrapper)
    const headH = 36 + rnd() * 40
    const headW = 120 + rnd() * 160
    const heading = { left: 0, right: headW, top: -headH - 24 - rnd() * 16, bottom: -24 - rnd() * 16 }
    const lineTop = 0
    const lineH = 22 + rnd() * 10
    // Words across the first line and a second line.
    const words = []
    let x = 0
    for (let line = 0; line < 2; line++) {
        x = rnd() * 20
        while (x < width - 40) {
            const w = 30 + rnd() * 110
            if (rnd() < 0.45) words.push({ left: x, right: Math.min(x + w, width), top: lineTop + line * (lineH + 8), bottom: lineTop + line * (lineH + 8) + lineH })
            x += w + 6
        }
    }
    const label = { width: 96 + rnd() * 50, height: 21 }
    return { width, heading, words, label }
}

test('the arrow and its head never enter the heading or any word', () => {
    let drawn = 0
    for (let i = 0; i < 4000; i++) {
        const m = layout()
        const g = hintGeometry(m)
        if (!g) continue
        drawn++
        const { tail, c1, c2, tip, head } = g.points
        const pts = []
        for (let t = 0; t <= 1; t += 0.02) pts.push(bez(tail, c1, c2, tip, t))
        pts.push(...head)
        for (const p of pts) {
            assert.ok(!inside(p, m.heading), `crosses heading in layout ${i}`)
            for (const w of m.words) assert.ok(!inside(p, w), `crosses a word in layout ${i}`)
            assert.ok(p.x <= m.width + 0.5, `overflows the wrapper in layout ${i}`)
        }
        // The label sits right of the heading and inside the wrapper.
        assert.ok(g.label.x >= m.heading.right + 8 - 0.5)
        assert.ok(g.label.x + m.label.width <= m.width + 0.5)
        // It points at a real word on the first line, from above.
        const lineTop = Math.min(...m.words.map((w) => w.top))
        assert.ok(m.words.some((w) => w.top < lineTop + 4 && tip.x >= w.left && tip.x <= w.right), 'tip over a first-line word')
        assert.ok(tip.y < lineTop && tip.y - tail.y >= HINT.MIN_DROP)
    }
    assert.ok(drawn > 1500, `composed in most layouts (${drawn}/4000)`)
})

test('the old failure case: only word under the heading means no arrow', () => {
    const g = hintGeometry({
        width: 600,
        heading: { left: 0, right: 200, top: -80, bottom: -24 },
        words: [{ left: 20, right: 120, top: 0, bottom: 24 }],
        label: { width: 120, height: 21 },
    })
    assert.equal(g, null)
})

test('a word partly right of the heading is aimed at its right part', () => {
    const g = hintGeometry({
        width: 700,
        heading: { left: 0, right: 200, top: -80, bottom: -24 },
        words: [{ left: 150, right: 300, top: 0, bottom: 24 }],
        label: { width: 120, height: 21 },
    })
    assert.ok(g && g.points.tip.x >= 212)
})

test('too narrow for the label beside the heading: no hint', () => {
    assert.equal(hintGeometry({ width: 260, heading: { left: 0, right: 200, top: -80, bottom: -24 }, words: [{ left: 210, right: 250, top: 0, bottom: 24 }], label: { width: 120, height: 21 } }), null)
})
