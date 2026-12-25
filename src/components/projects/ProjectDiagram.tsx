// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useId, useRef, useState } from 'react'
import type { FocusEvent, MouseEvent, PointerEvent } from 'react'
import { edgePoints, layout, timeline } from '../../lib/diagram'
import type { Diagram } from '../../data/projectDiagrams'

const REDUCED = '(prefers-reduced-motion: reduce)'

/**
 * The system drawing of one project. A dot travels along its lines, one path at
 * a time, and each box it reaches brightens for a moment. The movement is a set
 * of browser animations with one length, so no script runs while it plays.
 */
function Drawing({ title, diagram, narrow = false, moving }: { title: string; diagram: Diagram; narrow?: boolean; moving: boolean }) {
    const arrow = useId()
    const svg = useRef<SVGSVGElement>(null)
    const [active, setActive] = useState<string | null>(null)
    const { nodes, key, dashed, labels = {} } = diagram
    const { edges, width, height, nodeW, nodeH, at } = layout(diagram, narrow)
    const touches = (id: string) => edges.some(([from, to]) => (from === active && to === id) || (to === active && from === id))
    const running = moving && active === null

    const animations = useRef<Animation[]>([])
    const runs = useRef(running)
    runs.current = running

    useEffect(() => {
        const el = svg.current
        const reduced = window.matchMedia(REDUCED)
        const stop = () => {
            animations.current.forEach((animation) => animation.cancel())
            animations.current = []
        }
        const start = () => {
            stop()
            if (!el || reduced.matches || !el.animate) return
            const { duration, dot, boxes } = timeline(diagram, narrow)
            const play = (target: Element | null, frames: Keyframe[]) => {
                const animation = target?.animate(frames, { duration, iterations: Infinity })
                if (!animation) return
                if (!runs.current) animation.pause()
                animations.current.push(animation)
            }
            play(el.querySelector('.pd-dot'), dot)
            for (const [id, frames] of Object.entries(boxes)) play(el.querySelector(`[data-box="${id}"] .pd-node__lit`), frames)
        }
        start()
        reduced.addEventListener('change', start)
        return () => {
            reduced.removeEventListener('change', start)
            stop()
        }
    }, [diagram, narrow])

    useEffect(() => {
        animations.current.forEach((animation) => (running ? animation.play() : animation.pause()))
    }, [running])

    useEffect(() => {
        if (active === null) return
        const release = (event: globalThis.PointerEvent) => { if (!svg.current?.contains(event.target as Node)) setActive(null) }
        document.addEventListener('pointerdown', release)
        return () => document.removeEventListener('pointerdown', release)
    }, [active])

    const reach = (id: string) => {
        const names = (list: string[]) => list.map((other) => nodes[other][2]).join(', ')
        const from = names(edges.filter(([, to]) => to === id).map(([other]) => other))
        const to = names(edges.filter(([other]) => other === id).map(([, other]) => other))
        return `${nodes[id][2]}, ${nodes[id][3]}.${from ? ` From ${from}.` : ''}${to ? ` To ${to}.` : ''}`
    }
    return (
        <svg
            ref={svg}
            className={narrow ? 'pd-diagram pd-diagram--narrow' : 'pd-diagram'}
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label={`How ${title} fits together`}
            data-held={active === null ? undefined : ''}
        >
            <defs>
                <marker id={arrow} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0 0.5 5 3 0 5.5" />
                </marker>
            </defs>
            {edges.map((edge) => {
                const name = `${edge[0]}-${edge[1]}`
                const points = edgePoints(diagram, edge, narrow)
                const isOn = edge[0] === active || edge[1] === active
                const [start, end] = points
                return (
                    <g key={name} className={isOn ? 'pd-edge pd-edge--on' : 'pd-edge'} aria-hidden="true">
                        <path
                            className={dashed?.includes(name) ? 'pd-edge__line pd-edge__line--dashed' : 'pd-edge__line'}
                            d={`M${points.map(([x, y]) => `${x} ${y}`).join('L')}`}
                            markerEnd={`url(#${arrow})`}
                        />
                        {labels[name] ? <text x={(start[0] + end[0]) / 2 + 7} y={(start[1] + end[1]) / 2 + 3}>{labels[name]}</text> : null}
                    </g>
                )
            })}
            <g className="pd-dot" aria-hidden="true"><circle r="6" /><circle r="3" /></g>
            {Object.entries(nodes).map(([id, [, , name, role]]) => {
                const { x, y } = at(id)
                const isOn = id === active || touches(id)
                const box = { x, y, width: nodeW, height: nodeH, rx: 7.6 }
                return (
                    <g
                        key={id}
                        data-box={id}
                        className={`pd-node${id === key ? ' pd-node--key' : ''}${isOn ? ' pd-node--on' : ''}`}
                        role="img"
                        aria-label={reach(id)}
                        tabIndex={0}
                        onPointerEnter={(event: PointerEvent) => { if (event.pointerType !== 'touch') setActive(id) }}
                        onPointerLeave={(event: PointerEvent) => { if (event.pointerType !== 'touch') setActive(null) }}
                        // A finger may only be scrolling: a tap holds a box, the next one lets go.
                        onClick={(event: MouseEvent) => {
                            if ((event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch') setActive(active === id ? null : id)
                        }}
                        onFocus={(event: FocusEvent) => { if (event.currentTarget.matches(':focus-visible')) setActive(id) }}
                        onBlur={() => setActive(null)}
                    >
                        <rect {...box} className="pd-node__box" />
                        <rect {...box} className="pd-node__lit" />
                        <text x={x + nodeW / 2} y={y + 20}>{name}</text>
                        <text x={x + nodeW / 2} y={y + 35} className="pd-node__role">{role}</text>
                    </g>
                )
            })}
        </svg>
    )
}

/** The drawing in its frame: across on wide screens, downwards on phones. It rests while off screen. */
export default function ProjectDiagram({ title, diagram, caption }: { title: string; diagram: Diagram; caption?: string }) {
    const frame = useRef<HTMLDivElement>(null)
    const [moving, setMoving] = useState(false)

    useEffect(() => {
        const el = frame.current
        if (!el) return
        const seen = new IntersectionObserver(([entry]) => setMoving(entry.isIntersecting), { threshold: 0.15 })
        seen.observe(el)
        return () => seen.disconnect()
    }, [])

    return (
        <figure className="pd-figure pd-figure--diagram">
            <div ref={frame} className="pd-figure__frame">
                <Drawing title={title} diagram={diagram} moving={moving} />
                <Drawing title={title} diagram={diagram} moving={moving} narrow />
                {diagram.text ? <p className="sr-only">{diagram.text}</p> : null}
            </div>
            <figcaption>{caption ?? diagram.caption ?? `How ${title} fits together`}</figcaption>
        </figure>
    )
}
