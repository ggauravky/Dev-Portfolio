// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Where the About section's handwritten hint and its arrow go (D-181).
// All boxes are in the wrapper's own coordinates (top-left = 0,0).
//
// The old arrow always aimed at the first selectable word, which sits under
// the heading, so the curve had to cross the heading to reach it. Here:
//  - the label sits right of the heading's ink, inside the wrapper, its bottom
//    at least ROOM px above the paragraph's first line;
//  - the tip aims at a selectable word on that first line, at a point right of
//    the heading's ink;
//  - the curve is a cubic Bezier whose four points all lie in the box between
//    the label and that point. A Bezier never leaves the convex hull of its
//    points, so it cannot touch the heading (left of the box) or the text
//    (below it). The arrowhead points back up into the same box.
// Returns null when no such composition fits: the caller hides the hint.

export const HINT = {
    GAP_X: 20, // label clear of the heading's ink
    ROOM: 30, // vertical room the arrow needs between label and text
    CLEAR: 5, // tip stops this far above the word
    HEAD: 7, // arrowhead length
    MIN_DROP: 14, // shortest sensible arrow
}

const round = (n) => Math.round(n * 10) / 10

/**
 * @param {object} m
 * @param {number} m.width wrapper width
 * @param {{left:number,right:number,top:number,bottom:number}} m.heading heading ink
 * @param {Array<{left:number,right:number,top:number,bottom:number}>} m.words selectable word boxes
 * @param {{width:number,height:number}} m.label label size
 */
export function hintGeometry({ width, heading, words, label }) {
    if (!heading || !words?.length || !label?.width) return null
    const lineTop = Math.min(...words.map((w) => w.top))
    const firstLine = words.filter((w) => w.top < lineTop + 4)

    // Label: right of the heading, inside the wrapper.
    const x = Math.min(heading.right + HINT.GAP_X, width - label.width)
    if (x < heading.right + 8) return null
    const bottom = Math.min(heading.bottom - 4, lineTop - HINT.ROOM)
    const y = bottom - label.height

    // Arrow starts under the label's first third.
    const tail = { x: x + Math.min(label.width * 0.3, 40), y: bottom + 4 }
    // Aim: the first-line word whose usable part (right of the heading) is
    // closest to the tail, slightly to its left so the stroke has a sweep.
    const minX = heading.right + 12
    let best = null
    for (const w of firstLine) {
        const from = Math.max(w.left + 4, minX)
        const to = w.right - 4
        if (to <= from) continue
        const want = tail.x - 24
        const tx = Math.min(Math.max(want, from), to)
        const d = Math.abs(tx - want)
        if (!best || d < best.d) best = { d, x: tx, top: w.top }
    }
    if (!best) return null
    const tip = { x: best.x, y: best.top - HINT.CLEAR }
    if (tip.y - tail.y < HINT.MIN_DROP) return null

    // Organic hook: leave the label heading down, land on the word from above.
    const left = Math.min(tail.x, tip.x)
    const right = Math.max(tail.x, tip.x)
    const c1 = { x: tail.x + (right - tail.x) * 0.5 - (right - left) * 0.1, y: tail.y + (tip.y - tail.y) * 0.55 }
    const c2 = { x: tip.x + (tail.x - tip.x) * 0.15, y: tip.y - (tip.y - tail.y) * 0.45 }
    // Clamp controls into the hull box (they already are; this guards rounding).
    for (const c of [c1, c2]) {
        c.x = Math.min(Math.max(c.x, left), right)
        c.y = Math.min(Math.max(c.y, tail.y), tip.y)
    }
    const a = Math.atan2(tip.y - c2.y, tip.x - c2.x)
    const head = [a - 0.5, a + 0.5].map((t) => ({ x: round(tip.x - HINT.HEAD * Math.cos(t)), y: round(tip.y - HINT.HEAD * Math.sin(t)) }))

    return {
        label: { x: Math.round(x), y: Math.round(y) },
        path: `M ${round(tail.x)} ${round(tail.y)} C ${round(c1.x)} ${round(c1.y)}, ${round(c2.x)} ${round(c2.y)}, ${round(tip.x)} ${round(tip.y)}`,
        head: `M ${head[0].x} ${head[0].y} L ${round(tip.x)} ${round(tip.y)} L ${head[1].x} ${head[1].y}`,
        points: { tail, c1, c2, tip, head },
    }
}
