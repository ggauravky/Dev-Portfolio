// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// When may React replace a static shell (D-044/D-057, D-181)?
// Downloading never waits for this: main.jsx fetches the app right after the
// first paint. Only the *mount* waits, and only for things that would make the
// swap visible: the shell's own arrival animations (React would restart them
// mid-flight) and its web fonts (React's copy would paint a font swap).
//
// Rules, each covered by scripts/shell-gate.test.mjs:
// - infinite animations (a breathing dot) are decoration: never waited on;
// - cancelled or interrupted animations count as done (finished rejects);
// - no animations, or reduced motion, resolves at once;
// - a hidden tab resolves at once (no frames to protect);
// - everything is capped, so a slow font or a stuck animation can't hold the
//   app back past `cap` ms.

export const SHELL_CAP_MS = 1200

/** Animations worth waiting for: finite, not already finished or idle. */
export function finiteAnimations(animations = []) {
    return animations.filter((a) => {
        const timing = a?.effect?.getTiming?.()
        if (!timing) return false
        if (!Number.isFinite(timing.iterations ?? 1)) return false
        return a.playState !== 'finished' && a.playState !== 'idle'
    })
}

/**
 * Resolves when the shell may be replaced.
 * @param {object} env injectable for tests
 */
export function shellReady({
    shell,
    fonts = [],
    loadFont = () => Promise.resolve(),
    hidden = () => false,
    reducedMotion = () => false,
    cap = SHELL_CAP_MS,
    setTimer = setTimeout,
} = {}) {
    if (!shell || hidden()) return Promise.resolve('immediate')
    const animations = reducedMotion() || typeof shell.getAnimations !== 'function'
        ? []
        : finiteAnimations(shell.getAnimations({ subtree: true }))
    const settled = Promise.all([
        ...animations.map((a) => a.finished.catch(() => {})),
        ...fonts.map((f) => Promise.resolve().then(() => loadFont(f)).catch(() => {})),
    ]).then(() => 'settled')
    const timeout = new Promise((resolve) => { setTimer(() => resolve('cap'), cap) })
    return Promise.race([settled, timeout])
}

// main.jsx sets the gate before it imports boot.jsx; boot.jsx mounts after it.
// One module instance is shared by both (main imports it statically).
let mountGate = Promise.resolve('none')
export const setMountGate = (promise) => { mountGate = promise }
export const getMountGate = () => mountGate
