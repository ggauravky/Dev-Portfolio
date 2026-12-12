// D-181: the app mounts once replacing the static shell can't be seen, and
// never waits on decoration. Run: node --test scripts/shell-gate.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { finiteAnimations, shellReady } from '../src/lib/shellGate.js'

const anim = ({ iterations = 1, playState = 'running', finished = Promise.resolve() } = {}) => ({
    playState,
    finished,
    effect: { getTiming: () => ({ iterations }) },
})
const never = () => new Promise(() => {})
const shellWith = (animations) => ({ getAnimations: () => animations })
// A timer we fire by hand, so no test depends on wall-clock time.
const manualTimer = () => {
    const fns = []
    return { setTimer: (fn) => { fns.push(fn) }, fire: () => fns.forEach((fn) => fn()) }
}

test('infinite animations are never waited on', async () => {
    const t = manualTimer()
    const result = await shellReady({ shell: shellWith([anim({ iterations: Infinity, finished: never() })]), setTimer: t.setTimer })
    assert.equal(result, 'settled')
})

test('finite intro animations are waited on', async () => {
    let finish
    const t = manualTimer()
    let done = false
    const p = shellReady({ shell: shellWith([anim({ finished: new Promise((r) => { finish = r }) })]), setTimer: t.setTimer })
        .then((r) => { done = true; return r })
    await Promise.resolve()
    assert.equal(done, false)
    finish()
    assert.equal(await p, 'settled')
})

test('a cancelled animation counts as done', async () => {
    const t = manualTimer()
    const cancelled = Promise.reject(new DOMException('aborted', 'AbortError'))
    assert.equal(await shellReady({ shell: shellWith([anim({ finished: cancelled })]), setTimer: t.setTimer }), 'settled')
})

test('finished and idle animations are skipped', () => {
    assert.equal(finiteAnimations([anim({ playState: 'finished' }), anim({ playState: 'idle' }), anim()]).length, 1)
    assert.equal(finiteAnimations([{ effect: null }, null]).length, 0)
})

test('the cap wins over a stuck animation or a slow font', async () => {
    const t = manualTimer()
    const p = shellReady({ shell: shellWith([anim({ finished: never() })]), fonts: ['x'], loadFont: never, setTimer: t.setTimer })
    t.fire()
    assert.equal(await p, 'cap')
})

test('a failing font load does not block', async () => {
    const t = manualTimer()
    const p = shellReady({ shell: shellWith([]), fonts: ['x'], loadFont: () => { throw new Error('no') }, setTimer: t.setTimer })
    assert.equal(await p, 'settled')
})

test('no shell, a hidden tab or reduced motion never waits on animation', async () => {
    assert.equal(await shellReady({}), 'immediate')
    assert.equal(await shellReady({ shell: shellWith([anim({ finished: never() })]), hidden: () => true }), 'immediate')
    const t = manualTimer()
    assert.equal(await shellReady({ shell: shellWith([anim({ finished: never() })]), reducedMotion: () => true, setTimer: t.setTimer }), 'settled')
})
