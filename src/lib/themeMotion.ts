// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Timing and paths of the theme change (themeSky.ts draws it). `k` is the share
// of the time that has passed, 0 to 1. scripts/theme.test.mjs checks that the
// edge covers the page and that the new sun or moon never runs ahead of it.

export const TAU = Math.PI * 2

export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (a: number, b: number, v: number) => {
    const k = clamp((v - a) / (b - a))
    return k * k * (3 - 2 * k)
}
/** How far the edge has come, 0 to 1, for the share `k` of the time. */
export const edgeProgress = (k: number) => smooth(0, 1, clamp((k - 0.03) / 0.86))

/** The rising light: quick off the horizon, slow into the button. */
export const riseProgress = (k: number) => {
    const s = 1 - (1 - clamp((k - 0.22) / 0.73)) ** 1.35
    return s * s * (3 - 2 * s)
}

/** The scene comes and goes softly; nothing pops in or out. */
export const presence = (k: number) => smooth(0.03, 0.26, k) * (1 - smooth(0.68, 0.95, k))

/**
 * Where the edge crosses height `y`. The bottom leads. Night is day in a mirror.
 * At 0 it is off one side of the screen for every y, and at 1 off the other.
 */
export function edgeX(y: number, progress: number, day: boolean, width: number, height: number): number {
    const lean = Math.min(height * 0.35, width * 0.6)
    const wave = Math.min(22, width * 0.035)
    const v = y / height
    const x = -70 + progress * (width + lean + 140) - lean * (1 - v)
        + (Math.sin(v * TAU * 1.15 + progress * 6) + 0.3 * Math.sin(v * TAU * 2.7 - progress * 9)) * wave
    return day ? x : width - x
}

export type Point = [number, number]
export const curve = (a: Point, b: Point, c: Point, v: number): Point => [
    (1 - v) ** 2 * a[0] + 2 * (1 - v) * v * b[0] + v * v * c[0],
    (1 - v) ** 2 * a[1] + 2 * (1 - v) * v * b[1] + v * v * c[1],
]

/** Up from below the screen, over, and down into the button. */
export function risePath(day: boolean, width: number, height: number, home: Point, size: number): (v: number) => Point {
    const x = (share: number) => (day ? share : 1 - share) * width
    const start: Point = [x(0.1), height + size * 3]
    const turn: Point = [x(0.2), home[1] - Math.min(110, height * 0.13)]
    return (v) => curve(start, turn, home, v)
}
