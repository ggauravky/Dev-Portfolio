// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The geometry and the timing of a project drawing (components/projects/ProjectDiagram).
// Everything comes from the data, so nothing is measured on the page.
import type { Diagram, DiagramEdge } from '../data/projectDiagrams'

type Point = readonly [x: number, y: number]
type Box = { x: number; y: number; width: number }
export type Label = { text: string; x: number; y: number; anchor: 'start' | 'middle' | 'end' }
export type DrawnEdge = { from: string; to: string; points: Point[]; label?: Label }
export type DrawnDiagram = { width: number; height: number; boxHeight: number; boxes: Record<string, Box>; edges: DrawnEdge[] }

export const BOX_H = 46
/** Across, for tablets and up. Three columns leave room for a label between boxes. */
const WIDE = { width: 600, pad: 14, row: 84, box: 136, smallBox: 126, stub: 14, letter: 6 }
/** Downwards, for phones: one box under the other, a branch set in under its own box. */
const TALL = { width: 300, pad: 8, label: 18, row: 78, inset: 28, stem: 14, lane: 11 }

function wide({ nodes, edges }: Diagram): DrawnDiagram {
    const all = Object.values(nodes)
    const lastColumn = Math.max(...all.map(([column]) => column))
    const width = lastColumn > 2 ? WIDE.smallBox : WIDE.box
    const step = lastColumn ? (WIDE.width - 2 - width) / lastColumn : 0
    const boxes = Object.fromEntries(Object.entries(nodes).map(([id, [column, row]]) => [id, { x: 1 + column * step, y: WIDE.pad + row * WIDE.row, width }]))

    const draw = ([from, to, text, how]: DiagramEdge): DrawnEdge => {
        const a = boxes[from]
        const b = boxes[to]
        const onward = b.x > a.x ? 1 : -1
        const startX = onward > 0 ? a.x + width : a.x
        const endX = onward > 0 ? b.x - 3 : b.x + width + 3
        const down = b.y > a.y
        const startY = down ? a.y + BOX_H : a.y
        const endY = down ? b.y - 3 : b.y + BOX_H + 3
        const [middleX, targetX] = [a.x + width / 2, b.x + width / 2]
        const [middleY, targetY] = [a.y + BOX_H / 2, b.y + BOX_H / 2]
        const over = (x1: number, x2: number, y: number): Label | undefined => (text ? { text, x: (x1 + x2) / 2, y: y - 6, anchor: 'middle' } : undefined)

        if (how === 'v') {
            // Beside the line, on the side that has room.
            const fits = middleX + 7 + (text?.length ?? 0) * WIDE.letter < WIDE.width
            return { from, to, points: [[middleX, startY], [middleX, endY]], label: text ? { text, x: middleX + (fits ? 7 : -7), y: (startY + endY) / 2 + 3, anchor: fits ? 'start' : 'end' } : undefined }
        }
        if (how === 'hv') return { from, to, points: [[startX, middleY], [targetX, middleY], [targetX, endY]], label: over(startX, targetX, middleY) }
        if (how === 'vh') return { from, to, points: [[middleX, startY], [middleX, targetY], [endX, targetY]], label: over(middleX, endX, targetY) }
        if (a.y === b.y) {
            // The words keep clear of a neighbour that turns beside this arrow.
            const turns = (list: readonly DiagramEdge[]) => list.some(([start, end, , route]) => !route && boxes[start].y !== boxes[end].y)
            const x1 = startX + (turns(edges.filter((edge) => edge[0] === from)) ? onward * WIDE.stub : 0)
            const x2 = endX - (turns(edges.filter((edge) => edge[1] === to)) ? onward * WIDE.stub : 0)
            return { from, to, points: [[startX, middleY], [endX, middleY]], label: over(x1, x2, middleY) }
        }
        // Arrows that share a start turn near it, and arrows that share an end turn near that, so each keeps a stretch of its own.
        const joins = edges.filter((edge) => edge[1] === to).length > edges.filter((edge) => edge[0] === from).length
        const turn = joins ? endX - onward * WIDE.stub : startX + onward * WIDE.stub
        return {
            from, to,
            points: [[startX, middleY], [turn, middleY], [turn, targetY], [endX, targetY]],
            label: joins ? over(startX, turn, middleY) : over(turn, endX, targetY),
        }
    }
    return { width: WIDE.width, height: WIDE.pad * 2 + Math.max(...all.map(([, row]) => row)) * WIDE.row + BOX_H, boxHeight: BOX_H, boxes, edges: edges.map(draw) }
}

function tall({ stack, edges }: Diagram): DrawnDiagram {
    const order = stack.flatMap((item) => (typeof item === 'string' ? [{ id: item, level: 0 }] : item.map((id) => ({ id, level: 1 }))))
    const place = new Map(order.map(({ id, level }, i) => [id, { i, level }]))
    /** Straight down the left side, unless a box is in the way. */
    const isStem = (from: string, to: string) => {
        const a = place.get(from)!
        const b = place.get(to)!
        return b.i > a.i && b.level >= a.level && order.slice(a.i + 1, b.i).every(({ level }) => level > a.level)
            || b.i === a.i + 1
    }
    // The others go round the right side. Two of them share a lane only when they end at the same box or never meet.
    const lanes: { top: number; bottom: number; to: string }[][] = []
    const laneOf = new Map<DiagramEdge, number>()
    for (const edge of edges) {
        const [from, to] = edge
        if (isStem(from, to)) continue
        const [top, bottom] = [place.get(from)!.i, place.get(to)!.i].sort((a, b) => a - b)
        const free = lanes.findIndex((lane) => lane.every((other) => other.to === to || other.bottom < top || other.top > bottom))
        const lane = free === -1 ? lanes.push([]) - 1 : free
        lanes[lane].push({ top, bottom, to })
        laneOf.set(edge, lane)
    }
    // Room for words over the first box, when an arrow comes back to it.
    const top = TALL.pad + (edges.some((edge) => edge[1] === order[0].id && edge[2]) ? TALL.label : 0)
    const right = TALL.width - 1 - (lanes.length ? lanes.length * TALL.lane + 3 : 0)
    const boxes = Object.fromEntries(order.map(({ id, level }, i) => {
        const x = 1 + level * TALL.inset
        return [id, { x, y: top + i * TALL.row, width: right - x }]
    }))
    const draw = (edge: DiagramEdge): DrawnEdge => {
        const [from, to, text] = edge
        const [a, b] = [boxes[from], boxes[to]]
        const lane = laneOf.get(edge)
        if (lane !== undefined) {
            const x = right + 3 + (lane + 1) * TALL.lane - 2
            // A box can send and receive on this side: out below the middle, in above it.
            const [out, back] = [a.y + BOX_H / 2 + 9, b.y + BOX_H / 2 - 9]
            // Words stand over the box an arrow ends at, or under its start when several end there.
            const several = [...laneOf.keys()].filter((other) => other[1] === to).length > 1
            const label: Label | undefined = text ? { text, x: right, y: several ? a.y + BOX_H + 14 : b.y - 8, anchor: 'end' } : undefined
            return { from, to, points: [[right, out], [x, out], [x, back], [right + 3, back]], label }
        }
        const x = a.x + TALL.stem
        const top = a.y + BOX_H
        const inset = b.x > a.x
        const points: Point[] = inset
            ? [[x, top], [x, b.y + BOX_H / 2], [b.x - 3, b.y + BOX_H / 2]]
            : [[x, top], [x, b.y - 3]]
        return { from, to, points, label: text ? { text, x: inset ? b.x : x + 8, y: b.y - (inset ? 8 : 12), anchor: 'start' } : undefined }
    }
    const drawn = edges.map(draw)
    const bottom = top + (order.length - 1) * TALL.row + BOX_H
    return { width: TALL.width, height: Math.max(bottom, ...drawn.map(({ label }) => label?.y ?? 0)) + TALL.pad, boxHeight: BOX_H, boxes, edges: drawn }
}

/** Where everything goes, in the units of the drawing's own view box. */
export const drawing = (diagram: Diagram, narrow: boolean): DrawnDiagram => (narrow ? tall : wide)(diagram)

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
    const { edges } = drawing(diagram, narrow)
    const moves: { time: number; at: Point; opacity: number }[] = []
    const visits: Record<string, number[]> = {}
    const visit = (id: string, time: number) => { (visits[id] ??= []).push(time) }
    let now = 200

    for (const path of flowOf(diagram)) {
        visit(path[0], now)
        now += REST
        for (let i = 1; i < path.length; i += 1) {
            const [from, to] = [path[i - 1], path[i]]
            const forward = edges.find((edge) => edge.from === from && edge.to === to)
            const back = forward ? undefined : edges.find((edge) => edge.from === to && edge.to === from)
            const edge = forward ?? back
            if (!edge) throw new Error(`diagram: no arrow between ${from} and ${to}`)
            const points = back ? [...edge.points].reverse() : edge.points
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
