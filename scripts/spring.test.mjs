// createSpring2D stability: `npm run test:spring`. The cursor's stiff spring
// (900/56/0.6) used to blow up to ±1e32 px when rAF ran slowly (dt clamped at
// 0.032 s). It must settle at 60 fps and at throttled frame rates alike.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SPRING, createSpring2D } from '../src/lib/motion.js'

const CURSOR = { stiffness: 900, damping: 56, mass: 0.6 }

/** A manual rAF: each tick advances the clock by `dtMs` and runs the queued callback. */
function mockRaf(dtMs) {
    let now = 1000
    let queued = null
    let id = 0
    globalThis.requestAnimationFrame = (cb) => {
        queued = cb
        return ++id
    }
    globalThis.cancelAnimationFrame = () => {
        queued = null
    }
    return {
        get pending() {
            return queued !== null
        },
        tick() {
            const cb = queued
            queued = null
            now += dtMs
            cb?.(now)
        },
    }
}

function run(params, dtMs, target = [400, -250], maxFrames = 2000) {
    const raf = mockRaf(dtMs)
    let pos = [0, 0]
    let peak = 0
    const spring = createSpring2D((x, y) => {
        pos = [x, y]
        peak = Math.max(peak, Math.abs(x), Math.abs(y))
    }, params)
    spring.set(...target)
    let frames = 0
    while (raf.pending && frames < maxFrames) {
        raf.tick()
        frames++
    }
    return { pos, peak, frames, settled: !raf.pending }
}

for (const [name, dtMs] of [['60 fps', 1000 / 60], ['30 fps (dt = 0.032)', 32], ['throttled tab (1 s frames, dt clamped)', 1000]]) {
    test(`cursor spring converges at ${name}`, () => {
        const r = run(CURSOR, dtMs)
        assert.ok(r.settled, `loop should stop itself (ran ${r.frames} frames)`)
        assert.deepEqual(r.pos, [400, -250])
        assert.ok(r.peak < 1000, `no blow-up (peak ${r.peak})`)
    })
}

test('every preset converges at 60 fps and at dt = 0.032', () => {
    for (const [name, preset] of Object.entries(SPRING)) {
        for (const dtMs of [1000 / 60, 32]) {
            const r = run(preset, dtMs, [24, -12])
            assert.ok(r.settled, `${name} @ ${dtMs} ms should settle`)
            assert.deepEqual(r.pos, [24, -12])
        }
    }
})

test('60 fps keeps one integration step per frame (feel unchanged)', () => {
    // Reference: the original single-step integrator at dt = 1/60.
    const { stiffness: k, damping: c, mass: m } = CURSOR
    let x = 0
    let v = 0
    const dt = 1 / 60
    const expected = []
    for (let i = 0; i < 5; i++) {
        v += ((-k * (x - 100) - c * v) / m) * dt
        x += v * dt
        expected.push(x)
    }
    const raf = mockRaf(1000 / 60)
    const seen = []
    const spring = createSpring2D((sx) => seen.push(sx), CURSOR)
    spring.set(100, 0)
    for (let i = 0; i < 5; i++) raf.tick() // first frame has dt = 0 → 1/60 fallback
    for (let i = 0; i < 5; i++) assert.ok(Math.abs(seen[i] - expected[i]) < 1e-9, `frame ${i}: ${seen[i]} vs ${expected[i]}`)
})

test('a much stiffer spring set via configure() still converges at dt = 0.032', () => {
    const raf = mockRaf(32)
    let pos = null
    const spring = createSpring2D((x, y) => (pos = [x, y]), SPRING.soft)
    spring.configure({ stiffness: 4000, damping: 90, mass: 0.4 })
    spring.set(300, 300)
    let frames = 0
    while (raf.pending && frames++ < 2000) raf.tick()
    assert.ok(!raf.pending, 'loop should stop itself')
    assert.deepEqual(pos, [300, 300])
})

test('non-finite targets are ignored instead of looping forever', () => {
    const raf = mockRaf(16)
    let pos = null
    const spring = createSpring2D((x, y) => (pos = [x, y]), CURSOR)
    spring.jump(10, 20)
    spring.set(NaN, 5)
    spring.set(Infinity, -Infinity)
    spring.jump(NaN, NaN)
    assert.ok(!raf.pending, 'no loop started')
    assert.deepEqual(pos, [10, 20])
})

test('a clock that steps backwards does not break the spring', () => {
    const raf = mockRaf(-5)
    let pos = null
    const spring = createSpring2D((x, y) => (pos = [x, y]), CURSOR)
    spring.set(50, 50)
    for (let i = 0; i < 3; i++) raf.tick()
    assert.ok(pos.every(Number.isFinite))
})

test('jump, stop and configure keep working', () => {
    const raf = mockRaf(16)
    let pos = null
    const spring = createSpring2D((x, y) => (pos = [x, y]), CURSOR)
    spring.jump(5, 6)
    assert.deepEqual(pos, [5, 6])
    spring.set(50, 50)
    assert.ok(raf.pending)
    spring.stop()
    assert.ok(!raf.pending)
    spring.configure(SPRING.soft)
    spring.set(10, 10)
    while (raf.pending) raf.tick()
    assert.deepEqual(pos, [10, 10])
})
