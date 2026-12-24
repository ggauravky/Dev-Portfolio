// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useId, useRef } from 'react'
import { useMoreRight } from '../../lib/moreRight'
import type { Diagram, DiagramEdge } from '../../data/projectDiagrams'

const NODE_H = 46
const PAD = 14
// `gutter` is the room for arrows that go around the outside.
const WIDE = { width: 600, nodeW: 126, row: 74, gutter: 1 }
const NARROW = { width: 252, nodeW: 102, row: 70, gutter: 14 }

/** The system drawing of one project. Dashed lines move; the rest are still. */
function Drawing({ title, diagram, narrow = false }: { title: string; diagram: Diagram; narrow?: boolean }) {
    const arrow = useId()
    const { nodes, key, dashed, text } = diagram
    const phone = narrow ? diagram.narrow : undefined
    const edges = phone?.edges ?? diagram.edges
    const { width, nodeW, row, gutter } = phone ? NARROW : WIDE
    const place = (id: string) => phone?.places[id] ?? nodes[id]
    const places = Object.keys(nodes).map(place)
    const lastColumn = Math.max(...places.map(([column]) => column))
    const lastRow = Math.max(...places.map((at) => at[1]))
    const step = (width - 2 * gutter - nodeW) / lastColumn
    const height = PAD * 2 + lastRow * row + NODE_H

    const at = (id: string) => {
        const [column, line] = place(id)
        return { x: gutter + column * step, y: PAD + line * row }
    }
    const route = ([from, to, how]: DiagramEdge) => {
        const a = at(from)
        const b = at(to)
        const onward = b.x > a.x
        const down = b.y > a.y
        const startX = onward ? a.x + nodeW : a.x
        const middleY = a.y + NODE_H / 2
        const targetY = b.y + NODE_H / 2
        const endY = down ? b.y - 3 : b.y + NODE_H + 3
        if (how === 'v') return `M${a.x + nodeW / 2} ${down ? a.y + NODE_H : a.y}V${endY}`
        if (how === 'hv') return `M${startX} ${middleY}H${b.x + nodeW / 2}V${endY}`
        if (how === 'vh') return `M${a.x + nodeW / 2} ${a.y + NODE_H}V${targetY}H${onward ? b.x - 3 : b.x + nodeW + 3}`
        if (how === 'left') return `M${a.x} ${middleY}H2V${targetY}H${b.x - 3}`
        if (how === 'right') return `M${a.x + nodeW} ${middleY}H${width - 2}V${targetY}H${b.x + nodeW + 3}`
        const endX = onward ? b.x - 3 : b.x + nodeW + 3
        const turn = (startX + endX) / 2
        return a.y === b.y ? `M${startX} ${middleY}H${endX}` : `M${startX} ${middleY}H${turn}V${targetY}H${endX}`
    }
    const isDashed = ([from, to]: DiagramEdge) => (dashed ? dashed.includes(`${from}-${to}`) : from === key || to === key)

    // With a text version beside it, the drawing itself is decoration.
    const label = text ? undefined : `How ${title} fits together. ${edges.map(([from, to]) => `${nodes[from][2]} to ${nodes[to][2]}`).join('; ')}.`
    return (
        <svg className={phone ? 'pd-diagram pd-diagram--narrow' : 'pd-diagram'} viewBox={`0 0 ${width} ${height}`} role={text ? undefined : 'img'} aria-label={label} aria-hidden={text ? true : undefined}>
            <defs>
                <marker id={arrow} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0 0.5 5 3 0 5.5" />
                </marker>
            </defs>
            {edges.map((edge) => (
                <path
                    key={`${edge[0]}-${edge[1]}`}
                    className={isDashed(edge) ? 'pd-edge pd-edge--live' : 'pd-edge'}
                    d={route(edge)}
                    markerEnd={`url(#${arrow})`}
                />
            ))}
            {Object.entries(nodes).map(([id, [, , name, role]]) => {
                const { x, y } = at(id)
                return (
                    <g key={id} className={id === key ? 'pd-node pd-node--key' : 'pd-node'}>
                        <rect x={x} y={y} width={nodeW} height={NODE_H} rx="7.6" />
                        <text x={x + nodeW / 2} y={y + 20}>{name}</text>
                        <text x={x + nodeW / 2} y={y + 35} className="pd-node__role">{role}</text>
                    </g>
                )
            })}
        </svg>
    )
}

/**
 * The drawing in its frame. Its lines stop while it is off screen, and the right
 * edge fades while a narrow screen hides part of it.
 */
export default function ProjectDiagram(props: { title: string; diagram: Diagram; caption?: string }) {
    const { title, diagram, caption = `How ${title} fits together` } = props
    const { narrow, text } = diagram
    const frame = useRef<HTMLDivElement>(null)
    useMoreRight(frame)

    useEffect(() => {
        const el = frame.current
        if (!el) return
        const seen = new IntersectionObserver(([entry]) => el.toggleAttribute('data-paused', !entry.isIntersecting))
        seen.observe(el)
        return () => seen.disconnect()
    }, [])

    return (
        <figure className={narrow ? 'pd-figure pd-figure--diagram pd-figure--fits' : 'pd-figure pd-figure--diagram'}>
            <div ref={frame} className="pd-figure__scroll" tabIndex={narrow ? undefined : 0} role={narrow ? undefined : 'group'} aria-label={narrow ? undefined : 'System diagram'}>
                <Drawing title={title} diagram={diagram} />
                {narrow ? <Drawing title={title} diagram={diagram} narrow /> : null}
                {text ? <p className="sr-only">{text}</p> : null}
            </div>
            <figcaption>{caption}</figcaption>
        </figure>
    )
}
