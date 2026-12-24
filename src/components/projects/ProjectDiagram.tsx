// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useId, useRef } from 'react'
import { useMoreRight } from '../../lib/moreRight'
import type { Diagram, DiagramEdge } from '../../data/projectDiagrams'

const WIDTH = 600
const NODE_W = 126
const NODE_H = 46
const ROW = 74
const PAD = 14

/** The system drawing of one project. Lines at its key part move; the rest are still. */
function Drawing({ title, diagram }: { title: string; diagram: Diagram }) {
    const arrow = useId()
    const { nodes, edges, key } = diagram
    const places = Object.values(nodes)
    const lastColumn = Math.max(...places.map(([column]) => column))
    const lastRow = Math.max(...places.map(([, row]) => row))
    const step = (WIDTH - 2 - NODE_W) / lastColumn
    const height = PAD * 2 + lastRow * ROW + NODE_H

    const at = (id: string) => {
        const [column, row] = nodes[id]
        return { x: 1 + column * step, y: PAD + row * ROW }
    }
    const route = ([from, to, how]: DiagramEdge) => {
        const a = at(from)
        const b = at(to)
        const onward = b.x > a.x
        const down = b.y > a.y
        const startX = onward ? a.x + NODE_W : a.x
        const middleY = a.y + NODE_H / 2
        const endY = down ? b.y - 3 : b.y + NODE_H + 3
        if (how === 'v') return `M${a.x + NODE_W / 2} ${down ? a.y + NODE_H : a.y}V${endY}`
        if (how === 'hv') return `M${startX} ${middleY}H${b.x + NODE_W / 2}V${endY}`
        const endX = onward ? b.x - 3 : b.x + NODE_W + 3
        const turn = (startX + endX) / 2
        return a.y === b.y ? `M${startX} ${middleY}H${endX}` : `M${startX} ${middleY}H${turn}V${b.y + NODE_H / 2}H${endX}`
    }

    const label = `How ${title} fits together. ${edges.map(([from, to]) => `${nodes[from][2]} to ${nodes[to][2]}`).join('; ')}.`
    return (
        <svg className="pd-diagram" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={label}>
            <defs>
                <marker id={arrow} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0 0.5 5 3 0 5.5" />
                </marker>
            </defs>
            {edges.map((edge) => (
                <path
                    key={`${edge[0]}-${edge[1]}`}
                    className={edge[0] === key || edge[1] === key ? 'pd-edge pd-edge--live' : 'pd-edge'}
                    d={route(edge)}
                    markerEnd={`url(#${arrow})`}
                />
            ))}
            {Object.entries(nodes).map(([id, [, , name, role]]) => {
                const { x, y } = at(id)
                return (
                    <g key={id} className={id === key ? 'pd-node pd-node--key' : 'pd-node'}>
                        <rect x={x} y={y} width={NODE_W} height={NODE_H} rx="7.6" />
                        <text x={x + NODE_W / 2} y={y + 20}>{name}</text>
                        <text x={x + NODE_W / 2} y={y + 35} className="pd-node__role">{role}</text>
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
export default function ProjectDiagram(props: { title: string; diagram: Diagram }) {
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
        <figure className="pd-figure pd-figure--diagram">
            <div ref={frame} className="pd-figure__scroll" tabIndex={0} role="group" aria-label="System diagram">
                <Drawing {...props} />
            </div>
            <figcaption>How {props.title} fits together</figcaption>
        </figure>
    )
}
