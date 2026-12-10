// node --test scripts/number-tween.test.mjs
// The rolling count (D-168): lands on the target, interrupts from the value on
// screen, never overshoots, and is instant under reduced motion.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createNumberTween } from '../src/lib/numberTween.js'

function harness() {
    let t = 0
    let queue = []
    let id = 0
    return {
        raf: (cb) => { queue.push({ id: ++id, cb }); return id },
        caf: (x) => { queue = queue.filter((f) => f.id !== x) },
        now: () => t,
        advance(ms, frame = 16) {
            for (let e = 0; e < ms; e += frame) {
                t += frame
                const run = queue
                queue = []
                run.forEach((f) => f.cb())
            }
        },
        pending: () => queue.length,
    }
}

test('rolls to the target and stops its loop', () => {
    const h = harness()
    const seen = []
    const tw = createNumberTween((n) => seen.push(n), { from: 0, duration: 560, ...h })
    tw.to(42)
    h.advance(800)
    assert.equal(tw.value, 42)
    assert.equal(seen.at(-1), 42)
    assert.equal(h.pending(), 0)
    assert.ok(seen.every((n, i) => i === 0 || n >= seen[i - 1]), 'monotonic, no overshoot')
    assert.ok(seen.every(Number.isInteger))
})

test('decelerates: most of the travel happens early', () => {
    const h = harness()
    const tw = createNumberTween(() => {}, { from: 0, duration: 560, ...h })
    tw.to(100)
    h.advance(160)
    assert.ok(tw.value >= 80, `expected ≥80 after 160ms, got ${tw.value}`)
})

test('interrupting restarts from the value on screen', () => {
    const h = harness()
    const seen = []
    const tw = createNumberTween((n) => seen.push(n), { from: 0, duration: 560, ...h })
    tw.to(100)
    h.advance(64)
    const mid = tw.value
    assert.ok(mid > 0 && mid < 100)
    tw.to(10)
    h.advance(16)
    assert.ok(tw.value <= mid, 'moves from where it is, towards the new target')
    h.advance(800)
    assert.equal(tw.value, 10)
    assert.equal(h.pending(), 0)
})

test('reduced motion: instant, no frames', () => {
    const h = harness()
    const seen = []
    const tw = createNumberTween((n) => seen.push(n), { from: 3, instant: true, ...h })
    tw.to(7)
    assert.deepEqual(seen, [7])
    assert.equal(h.pending(), 0)
})

test('same value does nothing', () => {
    const h = harness()
    const seen = []
    const tw = createNumberTween((n) => seen.push(n), { from: 5, ...h })
    tw.to(5)
    assert.deepEqual(seen, [])
    assert.equal(h.pending(), 0)
})
