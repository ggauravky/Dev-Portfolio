// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The geometry and the timing of a project drawing (components/projects/ProjectDiagram).
// Everything comes from the data, so nothing is measured on the page.
import type { Diagram, DiagramEdge } from '../data/projectDiagrams'

type Point = readonly [x: number, y: number]

const NODE_H = 46
const PAD = 14
// `gutter` is the room for arrows that go around the outside.
const WIDE = { width: 600, nodeW: 126, row: 74, gutter: 1 }
const NARROW = { width: 264, nodeW: 110, row: 70, gutter: 14 }

export function layout(diagram: Diagram, narrow: boolean) {
    const size = narrow ? NARROW : WIDE
    const { places, edges }: { places: Readonly<Record<string, readonly [number, number, ...unknown[]]>>; edges: readonly DiagramEdge[] } = narrow
        ? diagram.narrow : { places: diagram.nodes, edges: diagram.edges }
    const all = Object.values(places)
    const lastColumn = Math.max(...all.map(([column]) => column))
    const step = (size.width - 2 * size.gutter - size.nodeW) / lastColumn
    return {
        edges,
        width: size.width,
        height: PAD * 2 + Math.max(...all.map(([, row]) => row)) * size.row + NODE_H,
        nodeW: size.nodeW,
        nodeH: NODE_H,
        at: (id: string) => ({ x: size.gutter + places[id][0] * step, y: PAD + places[id][1] * size.row }),
    }
}

/** The corners of an arrow, from the edge of one box to just before the next. */
export function edgePoints(diagram: Diagram, [from, to, how]: DiagramEdge, narrow: boolean): Point[] {
    const { at, nodeW, width } = layout(diagram, narrow)
    const a = at(from)
    const b = at(to)
    const onward = b.x > a.x
    const down = b.y > a.y
    const startX = onward ? a.x + nodeW : a.x
    const endX = onward ? b.x - 3 : b.x + nodeW + 3
    const middleY = a.y + NODE_H / 2
    const targetY = b.y + NODE_H / 2
    const startY = down ? a.y + NODE_H : a.y
    const endY = down ? b.y - 3 : b.y + NODE_H + 3
    const middleX = a.x + nodeW / 2
    const targetX = b.x + nodeW / 2
    if (how === 'v') return [[middleX, startY], [middleX, endY]]
    if (how === 'hv') return [[startX, middleY], [targetX, middleY], [targetX, endY]]
    if (how === 'vh') return [[middleX, startY], [middleX, targetY], [endX, targetY]]
    if (how === 'vhv') {
        const turn = (startY + endY) / 2
        return [[middleX, startY], [middleX, turn], [targetX, turn], [targetX, endY]]
    }
    if (how === 'left') return [[a.x, middleY], [2, middleY], [2, targetY], [b.x - 3, targetY]]
    if (how === 'right') return [[a.x + nodeW, middleY], [width - 2, middleY], [width - 2, targetY], [b.x + nodeW + 3, targetY]]
    if (a.y === b.y) return [[startX, middleY], [endX, middleY]]
    const turn = (startX + endX) / 2
    return [[startX, middleY], [turn, middleY], [turn, targetY], [endX, targetY]]
}

/**
 * The paths the dot takes, each a list of boxes in order. Without a `flow` in the
 * data: every way from a first box to a last one that shows a new arrow.
 */
export function flowOf({ nodes, edges, flow }: Diagram): readonly (readonly string[])[] {
    if (flow) return flow
    const ids = Object.keys(nodes)
    const firsts = ids.filter((id) => !edges.some(([, to]) => to === id))
    const shown = new Set<string>()
    const paths: string[][] = []
    const walk = (path: string[]) => {
        const id = path[path.length - 1]
        const next = path.indexOf(id) < path.length - 1 ? [] : edges.filter(([from]) => from === id)
        if (next.length) return next.forEach(([, to]) => walk([...path, to]))
        const steps = path.slice(1).map((to, i) => `${path[i]}-${to}`)
        if (steps.every((step) => shown.has(step))) return
        steps.forEach((step) => shown.add(step))
        paths.push(path)
    }
    for (const first of firsts.length ? firsts : ids.slice(0, 1)) walk([first])
    return paths
}

// In ms. A box is lit from the moment the dot touches it, and the dot rests inside it.
const REST = 300
const BETWEEN_PATHS = 700
const AT_THE_END = 1500
const LIT = { rise: 140, hold: 160, fall: 620 }
const travel = (length: number) => Math.min(1050, 380 + length * 3.2)

const distance = ([x, y]: Point, [u, v]: Point) => Math.abs(u - x) + Math.abs(v - y)
/** Slow, fast, slow, and the time at which a share of the way is done. */
const eased = (time: number) => (1 - Math.cos(Math.PI * time)) / 2
const timeAt = (share: number) => Math.acos(1 - 2 * share) / Math.PI

function along(points: Point[], share: number): Point {
    let left = share * points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0)
    for (let i = 1; i < points.length; i += 1) {
        const [from, to] = [points[i - 1], points[i]]
        const length = distance(from, to)
        if (left <= length || i === points.length - 1) {
            const part = length ? Math.min(1, left / length) : 1
            return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]
        }
        left -= length
    }
    return points[0]
}

/** One round as browser keyframes: the dot, and the border of each box. */
export function timeline(diagram: Diagram, narrow: boolean) {
    const { edges } = layout(diagram, narrow)
    const moves: { time: number; at: Point; opacity: number }[] = []
    const visits: Record<string, number[]> = {}
    const visit = (id: string, time: number) => { (visits[id] ??= []).push(time) }
    let now = 200

    for (const path of flowOf(diagram)) {
        visit(path[0], now)
        now += REST
        for (let i = 1; i < path.length; i += 1) {
            const [from, to] = [path[i - 1], path[i]]
            const forward = edges.find((edge) => edge[0] === from && edge[1] === to)
            const back = forward ? undefined : edges.find((edge) => edge[0] === to && edge[1] === from)
            const edge = forward ?? back
            if (!edge) throw new Error(`diagram: no arrow between ${from} and ${to}`)
            const points = edgePoints(diagram, edge, narrow)
            if (back) points.reverse()
            const length = points.slice(1).reduce((sum, point, n) => sum + distance(points[n], point), 0)
            const time = travel(length)
            // Even steps, plus every corner, so the dot never leaves its line.
            let done = 0
            const corners = points.slice(1, -1).map((point, n) => timeAt((done += distance(points[n], point)) / length))
            const stops = [...new Set([...Array.from({ length: 9 }, (_, n) => n / 8), ...corners])].sort((a, b) => a - b)
            moves.push({ time: now - 1, at: points[0], opacity: 0 })
            for (const stop of stops) moves.push({ time: now + stop * time, at: along(points, eased(stop)), opacity: stop === 0 ? 0 : 1 })
            now += time
            moves.push({ time: now + 90, at: points[points.length - 1], opacity: 0 })
            visit(to, now)
            now += REST
        }
        now += BETWEEN_PATHS
    }
    const duration = now + AT_THE_END

    const dot: Keyframe[] = [
        { offset: 0, opacity: 0, transform: `translate(${moves[0].at[0]}px, ${moves[0].at[1]}px)` },
        ...moves.map(({ time, at: [x, y], opacity }) => ({ offset: time / duration, opacity, transform: `translate(${x}px, ${y}px)` })),
        { offset: 1, opacity: 0 },
    ]
    const boxes = Object.fromEntries(Object.entries(visits).map(([id, times]): [string, Keyframe[]] => {
        const frames: Keyframe[] = [{ offset: 0, opacity: 0 }]
        times.forEach((time, i) => {
            const until = Math.min(times[i + 1] ?? duration, time + LIT.rise + LIT.hold + LIT.fall)
            frames.push(
                { offset: time / duration, opacity: 0 },
                { offset: (time + LIT.rise) / duration, opacity: 1 },
                { offset: (time + LIT.rise + LIT.hold) / duration, opacity: 1 },
                { offset: until / duration, opacity: 0 },
            )
        })
        return [id, [...frames, { offset: 1, opacity: 0 }]]
    }))
    return { duration, dot, boxes }
}
