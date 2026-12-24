// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The menu thread's path, worked out once (D-246).
import { clamp } from './thread'
import type { Point, Tip } from './thread'

type Curve = [Point, Point, Point]

const PIECES = 36

/**
 * A path whose points are worked out once, with arithmetic. Asking the browser
 * for them (getPointAtLength) on every frame is what made the first opening slow.
 */
export function sampleRoute(start: Point, curves: Curve[]) {
    const points: Point[] = [start]
    const lengths = [0]
    const ends: number[] = []
    let from = start
    let d = `M${start.x} ${start.y}`
    for (const [a, b, to] of curves) {
        d += `C${a.x} ${a.y} ${b.x} ${b.y} ${to.x} ${to.y}`
        for (let i = 1; i <= PIECES; i += 1) {
            const t = i / PIECES
            const u = 1 - t
            const at = (axis: 'x' | 'y') => u ** 3 * from[axis] + 3 * u * u * t * a[axis] + 3 * u * t * t * b[axis] + t ** 3 * to[axis]
            const point = { x: at('x'), y: at('y') }
            const last = points[points.length - 1]
            lengths.push(lengths[lengths.length - 1] + Math.hypot(point.x - last.x, point.y - last.y))
            points.push(point)
        }
        ends.push(lengths[lengths.length - 1])
        from = to
    }
    return {
        d,
        length: lengths[lengths.length - 1],
        /** How far along the path each curve ends. */
        ends,
        at(distance: number): Tip {
            let low = 1
            let high = lengths.length - 1
            while (low < high) {
                const middle = (low + high) >> 1
                if (lengths[middle] < distance) low = middle + 1
                else high = middle
            }
            const a = points[low - 1]
            const b = points[low]
            const k = clamp((distance - lengths[low - 1]) / (lengths[low] - lengths[low - 1] || 1))
            return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI }
        },
    }
}

const STITCH = 7
const GAP = 5
const STITCHES = `${STITCH} ${GAP} `.repeat(400)

/** The dash pattern of a thread sewn `distance` long: whole stitches, then part of one. */
export function sewnTo(distance: number) {
    const whole = Math.floor(Math.max(0, distance) / (STITCH + GAP))
    const rest = Math.min(STITCH, Math.max(0, distance) - whole * (STITCH + GAP))
    return `${STITCHES.slice(0, whole * `${STITCH} ${GAP} `.length)}${rest.toFixed(1)} 99999`
}
